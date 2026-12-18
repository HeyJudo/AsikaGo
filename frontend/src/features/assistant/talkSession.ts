import type { components } from '../../lib/api-types'

type VoiceAnswer = components['schemas']['VoiceSessionResponse']
type TalkDocument = Pick<components['schemas']['RequirementResponse'], 'id' | 'name' | 'isPrepared'>
type TalkServices = {
  connect: (offer: string, signal: AbortSignal) => Promise<VoiceAnswer>
  document: (id: string) => Promise<TalkDocument | undefined>
  prepare: (id: string) => Promise<void>
  refreshChecklist: () => void
  refreshEligibility: () => void
}

export type TalkState = {
  phase: 'connecting' | 'listening' | 'speaking' | 'quiet' | 'ended'
  left: number
  prompt: TalkDocument | null
  saving: boolean
  checked: string[]
  notice: string
  ended: string
}

// ponytail: Steady noise above this threshold still counts as speech. Tune in AB#147 live QA.
const audioThreshold = 0.025

function isDailyLimit(body: string) {
  try { return JSON.parse(body)?.type === 'voice-daily-limit' } catch { return false }
}

const lost = 'Talk couldn’t connect. You can type your question instead.'
const cap = 'Talk mode ended at 3 minutes.'

export function createTalkSession(api: TalkServices, changed: (state: TalkState) => void) {
  let state: TalkState = { phase: 'connecting', left: 180, prompt: null, saving: false, checked: [], notice: '', ended: '' }
  const controller = new AbortController()
  const signal = controller.signal
  const handled = new Set<string>()
  const checkedIds = new Set<string>()
  let currentCall: string | null = null
  let peer: RTCPeerConnection | undefined
  let channel: RTCDataChannel | undefined
  let mic: MediaStream | undefined
  let audio: HTMLAudioElement | undefined
  let interval: ReturnType<typeof setInterval> | undefined
  let connectTimeout: ReturnType<typeof setTimeout> | undefined
  let deadline = Infinity
  let lastSpeech = 0
  let lastOutput = -Infinity
  let sampling = false
  let previousInput = false

  function update(patch: Partial<TalkState>) {
    state = { ...state, ...patch }
    changed(state)
  }

  function stop(reason = 'You ended talk mode.', notice = state.notice) {
    if (signal.aborted) return
    controller.abort()
    clearInterval(interval)
    clearTimeout(connectTimeout)
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', leave)
    channel?.close()
    peer?.close()
    mic?.getTracks().forEach(track => track.stop())
    if (audio) { audio.pause(); audio.srcObject = null }
    update({ phase: 'ended', prompt: null, ended: reason, notice })
  }

  function leave() { stop('Talk ended when you left the app.') }
  function visibility() { if (document.hidden) leave() }
  function failed() {
    if (state.phase === 'connecting') stop('', lost)
    else stop('The voice connection dropped. You can keep typing.')
  }

  function live() {
    if (signal.aborted || state.phase !== 'connecting') return
    clearTimeout(connectTimeout)
    lastSpeech = Date.now()
    update({ phase: 'listening' })
  }

  function activity(output: boolean) {
    lastSpeech = Date.now()
    lastOutput = output ? lastSpeech : -Infinity
    const phase = output ? 'speaking' : 'listening'
    if (state.phase !== phase) update({ phase })
  }

  // Audio levels cover gaps between transcript events, including the user's interruption.
  async function sampleAudio() {
    if (!peer || sampling) return
    sampling = true
    try {
      const stats = await peer.getStats()
      if (signal.aborted) return
      let input = false
      let output = false
      stats.forEach(stat => {
        if (stat.kind !== 'audio' || !(stat.audioLevel > audioThreshold)) return
        if (stat.type === 'media-source') input = true
        if (stat.type === 'inbound-rtp') output = true
      })
      const speaking = input && previousInput
      previousInput = input
      if (speaking || output) activity(!speaking)
    } catch { previousInput = false }
    finally { sampling = false }
  }

  function tick() {
    const now = Date.now()
    const left = Math.max(0, Math.ceil((deadline - now) / 1000))
    if (!left) return stop(cap)
    if (left !== state.left) update({ left })
    if (state.phase === 'connecting') return
    void sampleAudio()
    if (state.prompt) lastSpeech = now
    const silence = now - lastSpeech
    if (silence >= 15_000) return stop('Talk mode ended after 15 seconds of quiet.')
    const phase = silence >= 10_000 ? 'quiet' : now - lastOutput < 750 ? 'speaking' : 'listening'
    if (state.phase !== phase) update({ phase })
  }

  function result(call: string, status: string, message: string) {
    if (signal.aborted) return
    try {
      if (channel?.readyState !== 'open') return failed()
      channel.send(JSON.stringify({ type: 'response.item.create', item: {
        type: 'function_call_output', call_id: call, output: JSON.stringify({ status, message }),
      } }))
      channel.send(JSON.stringify({ type: 'response.create' }))
    } catch { failed() }
  }

  async function tool(item: { name?: unknown; call_id?: unknown; arguments?: unknown }) {
    const call = item.call_id
    if (typeof call !== 'string' || !call || handled.has(call)) return
    handled.add(call)
    if (currentCall) return result(call, 'failed', 'Finish the current document first.')
    currentCall = call
    try {
      const args = typeof item.arguments === 'string' && JSON.parse(item.arguments)
      if (item.name !== 'check_document' || typeof args?.requirementId !== 'string') throw Error()
      const doc = await api.document(args.requirementId)
      if (signal.aborted) return
      if (!doc) throw Error()
      if (!doc.isPrepared) {
        lastSpeech = Date.now()
        update({ prompt: doc, notice: '' })
        return
      }
      const message = `${doc.name} is already marked as prepared.`
      update({ notice: message })
      result(call, 'already_prepared', message)
    } catch {
      const message = 'Couldn’t find that document on your roadmap.'
      if (!signal.aborted) update({ notice: message })
      result(call, 'failed', message)
    }
    currentCall = null
  }

  async function confirm(accepted: boolean) {
    const doc = state.prompt
    const call = currentCall
    if (signal.aborted || !doc || !call) return
    if (Date.now() >= deadline) return stop(cap)
    lastSpeech = Date.now()
    update({ prompt: null, saving: accepted })
    if (!accepted) {
      currentCall = null
      return result(call, 'declined', 'The user canceled the document check.')
    }
    let message: string
    let status: string
    try {
      // A confirmed write belongs to the checklist and survives audio teardown.
      await api.prepare(doc.id)
      status = 'confirmed'
      message = `Checked off: ${doc.name}`
      if (!checkedIds.has(doc.id)) {
        checkedIds.add(doc.id)
        update({ checked: [...state.checked, doc.name] })
      }
    } catch {
      status = 'failed'
      message = 'Couldn’t verify the update. Check your Documents list.'
      try {
        const fresh = await api.document(doc.id)
        if (fresh?.isPrepared) {
          status = 'already_prepared'
          message = `${doc.name} is marked as prepared.`
        } else if (fresh) message = `Couldn’t mark ${doc.name} as prepared.`
      } catch { /* The write and verification may both have lost their connection. */ }
    }
    api.refreshChecklist()
    currentCall = null
    update({ saving: false, notice: message })
    result(call, status, message)
  }

  function receive(raw: unknown) {
    if (signal.aborted || typeof raw !== 'string') return
    let event
    try { event = JSON.parse(raw) } catch { return }
    switch (event?.type) {
      case 'session.started': live(); break
      case 'session.input_transcript.delta':
      case 'session.output_transcript.delta':
        if (event.delta) activity(event.type === 'session.output_transcript.delta')
        break
      case 'response.event':
        if (event.event?.type === 'response.output_item.done' && event.event.item?.type === 'function_call'
          && (event.event.item.status === undefined || event.event.item.status === 'completed')) void tool(event.event.item)
        break
      case 'session.closed': failed(); break
      // `error` events are not fatal: Live keeps the session open and reports the rejected event
      // (for example a tool result sent while a response is active). Real ends arrive as
      // `session.closed`, a channel close or a peer state change. Silence closes a stalled call.
    }
  }

  async function start() {
    changed(state)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', leave)
    if (document.hidden) return leave()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (signal.aborted) { stream.getTracks().forEach(track => track.stop()); return }
      mic = stream
      const started = Date.now()
      deadline = started + 180_000
      interval = setInterval(tick, 250)
      connectTimeout = setTimeout(failed, 20_000)
      peer = new RTCPeerConnection()
      audio = new Audio()
      peer.ontrack = ({ streams, track }) => {
        if (!audio || signal.aborted) return
        audio.srcObject = streams[0] ?? new MediaStream([track])
        void audio.play().catch(failed)
      }
      peer.onconnectionstatechange = () => {
        if (peer && ['disconnected', 'failed', 'closed'].includes(peer.connectionState)) failed()
      }
      for (const track of stream.getAudioTracks()) {
        peer.addTrack(track, stream)
        track.onended = failed
      }
      channel = peer.createDataChannel('oai-events')
      channel.onopen = live
      channel.onclose = channel.onerror = failed
      channel.onmessage = event => receive(event.data)
      await peer.setLocalDescription(await peer.createOffer())
      // The backend exchanges SDP once. There is no second request for later ICE candidates.
      if (!signal.aborted && peer.iceGatheringState !== 'complete') {
        const gathering = peer
        await new Promise<void>(resolve => {
          signal.addEventListener('abort', () => resolve(), { once: true })
          gathering.onicegatheringstatechange = () => {
            if (gathering.iceGatheringState === 'complete') resolve()
          }
        })
        gathering.onicegatheringstatechange = null
      }
      if (signal.aborted) return
      const answer = await api.connect(peer.localDescription!.sdp, signal)
      if (signal.aborted) return
      const duration = Number(answer.maxDurationSeconds)
      if (!answer.sdp || !Number.isInteger(duration) || duration <= 0) throw Error()
      deadline = started + Math.min(180, duration) * 1000
      if (Date.now() >= deadline) return stop(cap)
      await peer.setRemoteDescription({ type: 'answer', sdp: answer.sdp })
    } catch (error) {
      if (signal.aborted) return
      const status = error && typeof error === 'object' && 'status' in error ? error.status : 0
      if (status === 403 || status === 404) api.refreshEligibility()
      const denied = error instanceof Error && ['NotAllowedError', 'SecurityError'].includes(error.name)
      const dailyLimit = status === 429 && error && typeof error === 'object' && 'body' in error &&
        typeof error.body === 'string' && isDailyLimit(error.body)
      const message = denied ? 'Your mic is blocked. You can type your question instead.'
        : dailyLimit ? 'You’ve used your 3 Talk starts today. You can still type your question.'
        : status === 429 ? 'Talk has reached its limit. You can type your question instead.'
        : status === 404 ? 'Talk is unavailable for this roadmap or step. You can keep typing.' : lost
      stop('', message)
    }
  }

  return { start, stop, confirm }
}
