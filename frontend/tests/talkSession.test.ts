import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createTalkSession, type TalkState } from '../src/features/assistant/talkSession.ts'

function deferred<T>() {
  return Promise.withResolvers<T>()
}

function fixture(t: TestContext, options: Partial<Parameters<typeof createTalkSession>[0]> = {}, waitForMic = false) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval', 'setTimeout'], now: 1_000 })
  const doc = Object.assign(new EventTarget(), { hidden: false })
  const win = new EventTarget()
  const track = { stop: t.mock.fn() }
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
  const permission = deferred<typeof stream>()
  const sent: { type: string; item?: { call_id: string; output: string } }[] = []
  const channel = { readyState: 'open', close: t.mock.fn(), onopen: () => {}, onmessage: (() => {}) as (event: { data: string }) => void,
    send: (data: string) => sent.push(JSON.parse(data)) }
  const peerClosed = t.mock.fn()
  const remote = t.mock.fn()
  const stats = new Map<string, { kind: string; type: string; audioLevel: number }>()
  class Peer {
    iceGatheringState = 'complete'
    localDescription = { sdp: 'offer' }
    close = peerClosed
    addTrack() {}
    createDataChannel() { return channel }
    async getStats() { return stats }
    async createOffer() { return this.localDescription }
    async setLocalDescription() {}
    setRemoteDescription = remote
  }
  const browser = { document: doc, window: win, RTCPeerConnection: Peer,
    Audio: class { pause() {} }, navigator: { mediaDevices: { getUserMedia: () => waitForMic ? permission.promise : Promise.resolve(stream) } } }
  const restore: (() => void)[] = []
  for (const [key, value] of Object.entries(browser)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    restore.push(() => original ? Object.defineProperty(globalThis, key, original) : Reflect.deleteProperty(globalThis, key))
  }
  const req = { id: 'lease', name: 'Lease', isPrepared: false }
  const connect = t.mock.fn(async () => ({ sdp: 'answer', maxDurationSeconds: 180 }))
  const prepare = t.mock.fn(async () => {})
  const refreshEligibility = t.mock.fn()
  let state: TalkState
  const talk = createTalkSession({ connect, document: async id => id === req.id ? req : undefined, prepare, refreshChecklist: t.mock.fn(), refreshEligibility, ...options },
    next => { state = next })
  t.after(() => { talk.stop(); restore.forEach(reset => reset()) })
  const event = (value: unknown) => channel.onmessage({ data: JSON.stringify(value) })
  async function call(call_id = 'call_1', requirementId = 'lease') {
    event({ type: 'response.event', event: { type: 'response.output_item.done', item: {
      type: 'function_call', name: 'check_document', call_id, arguments: JSON.stringify({ requirementId }),
    } } })
    await Promise.resolve()
  }
  return { stats, talk, state: () => state, call, event, doc, sent, channel, req, prepare, refreshEligibility, permission, stream,
    connect, track, peerClosed, remote, live: async () => { await talk.start(); channel.onopen() } }
}

test('connects once, listens during playback, resets the silence warning and releases media at 15s', async t => {
  const f = fixture(t)
  await f.live()
  assert.equal(f.connect.mock.callCount(), 1)
  assert.deepEqual(f.remote.mock.calls[0].arguments, [{ type: 'answer', sdp: 'answer' }])
  f.event({ type: 'session.output_transcript.delta', delta: 'Hello' })
  assert.equal(f.state().phase, 'speaking')
  f.event({ type: 'session.input_transcript.delta', delta: 'Wait' })
  assert.equal(f.state().phase, 'listening')
  t.mock.timers.tick(10_000)
  assert.equal(f.state().phase, 'quiet')
  assert.equal(f.state().left, 170)
  f.event({ type: 'session.input_transcript.delta', delta: 'Yes' })
  assert.equal(f.state().phase, 'listening')
  t.mock.timers.tick(15_000)
  assert.match(f.state().ended, /15 seconds/)
  assert.equal(f.track.stop.mock.callCount(), 1)
  assert.equal(f.peerClosed.mock.callCount(), 1)
  assert.equal(f.channel.close.mock.callCount(), 1)
})

test('an error event from the model keeps Talk running, a tool result error included', async t => {
  const f = fixture(t)
  await f.live()
  await f.call()
  await f.talk.confirm(true)
  f.event({ type: 'error', error: { code: 'conversation_already_has_active_response', call_id: 'call_1' } })
  f.event({ type: 'error', error: { message: 'bad event' } })
  assert.equal(f.state().phase, 'listening')
  assert.equal(f.state().ended, '')
  assert.deepEqual(f.state().checked, ['Lease'])
  assert.equal(f.track.stop.mock.callCount(), 0)
  t.mock.timers.tick(15_000)
  assert.match(f.state().ended, /15 seconds/)
})

for (const end of ['session.closed event', 'data channel close']) {
  test(`a ${end} still ends Talk and releases the mic`, async t => {
    const f = fixture(t)
    await f.live()
    if (end === 'data channel close') (f.channel as unknown as { onclose: () => void }).onclose()
    else f.event({ type: 'session.closed' })
    assert.match(f.state().ended, /connection dropped/)
    assert.equal(f.track.stop.mock.callCount(), 1)
  })
}

test('late microphone permission after cancellation never spends a start attempt', async t => {
  const f = fixture(t, {}, true)
  const starting = f.talk.start()
  f.talk.stop()
  f.permission.resolve(f.stream)
  await starting
  assert.equal(f.track.stop.mock.callCount(), 1)
  assert.equal(f.connect.mock.callCount(), 0)
})

test('hiding the page releases the microphone and cancels a pending document choice', async t => {
  const f = fixture(t)
  await f.live()
  await f.call()
  f.doc.hidden = true
  f.doc.dispatchEvent(new Event('visibilitychange'))
  await f.talk.confirm(true)
  assert.match(f.state().ended, /left the app/)
  assert.equal(f.track.stop.mock.callCount(), 1)
  assert.equal(f.prepare.mock.callCount(), 0)
})

test('declines or confirms each call once, validates roadmap membership and skips prepared documents', async t => {
  const f = fixture(t)
  await f.live()
  await f.call('a', 'outside')
  assert.equal(f.state().prompt, null)
  await f.call('b')
  await f.talk.confirm(false)
  await f.call('c')
  await f.call('c')
  assert.equal(f.state().prompt?.name, 'Lease')
  assert.equal(f.prepare.mock.callCount(), 0)
  await Promise.all([f.talk.confirm(true), f.talk.confirm(true)])
  await f.call('c')
  f.req.isPrepared = true
  await f.call('d')
  assert.equal(f.state().prompt, null)
  assert.deepEqual(f.state().checked, ['Lease'])
  assert.equal(f.prepare.mock.callCount(), 1)
  assert.deepEqual(f.sent.filter(e => e.item).map(e => [e.item!.call_id, JSON.parse(e.item!.output).status]),
    [['a', 'failed'], ['b', 'declined'], ['c', 'confirmed'], ['d', 'already_prepared']])
  assert.deepEqual(f.sent.map(e => e.type), Array(4).fill(['response.item.create', 'response.create']).flat())
})

test('reading confirmation pauses silence but cannot extend the cap or authorize an expired prompt', async t => {
  const f = fixture(t)
  await f.live()
  await f.call()
  t.mock.timers.tick(179_000)
  assert.equal(f.state().phase, 'listening')
  assert.equal(f.state().left, 1)
  t.mock.timers.tick(1000)
  await f.talk.confirm(true)
  assert.match(f.state().ended, /3 minutes/)
  assert.equal(f.prepare.mock.callCount(), 0)
})

test('a confirmed save finishes after the session cap without sending a late tool result', async t => {
  const saving = deferred<void>()
  const f = fixture(t, { prepare: () => saving.promise })
  await f.live()
  await f.call()
  t.mock.timers.tick(179_000)
  const pending = f.talk.confirm(true)
  t.mock.timers.tick(1000)
  assert.equal(f.track.stop.mock.callCount(), 1)
  assert.equal(f.state().saving, true)
  saving.resolve()
  await pending
  assert.deepEqual(f.state().checked, ['Lease'])
  assert.equal(f.sent.length, 0)
})

for (const outcome of ['prepared', 'missing', 'unknown']) {
  test(`a lost save response checks the roadmap and reports ${outcome} without inflating the count`, async t => {
    let reads = 0
    const refreshChecklist = t.mock.fn(() => assert.equal(reads, 2))
    const f = fixture(t, {
      refreshChecklist,
      prepare: async () => { throw Error('lost response') },
      document: async () => {
        reads++
        if (reads > 1 && outcome === 'unknown') throw Error('offline')
        return { id: 'lease', name: 'Lease', isPrepared: reads > 1 && outcome === 'prepared' }
      },
    })
    await f.live()
    await f.call()
    await f.talk.confirm(true)
    assert.equal(reads, 2)
    assert.equal(refreshChecklist.mock.callCount(), 1)
    assert.deepEqual(f.state().checked, [])
    assert.match(f.state().notice, outcome === 'prepared' ? /is marked/ : outcome === 'missing' ? /Couldn’t mark/ : /verify/)
  })
}

for (const status of [404, 429, 503]) {
  test(`HTTP ${status} restores text mode after one attempt and releases the mic`, async t => {
    const connect = t.mock.fn(async () => { throw Object.assign(Error(), { status }) })
    const f = fixture(t, { connect })
    await f.talk.start()
    assert.equal(f.state().phase, 'ended')
    assert.equal(f.state().ended, '')
    assert.match(f.state().notice, status === 404 ? /roadmap or step/ : status === 429 ? /limit/ : /connect/)
    assert.equal(connect.mock.callCount(), 1)
    assert.equal(f.refreshEligibility.mock.callCount(), status === 404 ? 1 : 0)
    assert.equal(f.track.stop.mock.callCount(), 1)
  })
}

test('mic denial has its own fallback without creating a provider session', async t => {
  const f = fixture(t, {}, true)
  const starting = f.talk.start()
  f.permission.reject(new DOMException('denied', 'NotAllowedError'))
  await starting
  assert.match(f.state().notice, /mic is blocked/)
  assert.equal(f.connect.mock.callCount(), 0)
})

test('a connection timeout discards a late SDP answer without starting a second session', async t => {
  const response = deferred<{ sdp: string; maxDurationSeconds: number }>()
  const connect = t.mock.fn(() => response.promise)
  const f = fixture(t, { connect })
  const starting = f.talk.start()
  await new Promise<void>(resolve => setImmediate(resolve))
  assert.equal(connect.mock.callCount(), 1)
  t.mock.timers.tick(20_000)
  response.resolve({ sdp: 'late', maxDurationSeconds: 180 })
  await starting
  assert.equal(f.remote.mock.callCount(), 0)
  assert.equal(f.track.stop.mock.callCount(), 1)
  assert.match(f.state().notice, /connect/)
})

test('confirmed writes can also finish after the normal silence timeout', async t => {
  const saving = deferred<void>()
  const f = fixture(t, { prepare: () => saving.promise })
  await f.live()
  await f.call()
  const pending = f.talk.confirm(true)
  t.mock.timers.tick(15_000)
  assert.match(f.state().ended, /15 seconds/)
  saving.resolve()
  await pending
  assert.equal(f.state().checked.length, 1)
})

test('a checklist acknowledgement during silence keeps the original warning and close times', async t => {
  const saving = deferred<void>()
  const f = fixture(t, { prepare: () => saving.promise })
  await f.live()
  await f.call()
  const pending = f.talk.confirm(true)
  t.mock.timers.tick(9_000)
  saving.resolve()
  await pending
  t.mock.timers.tick(1_000)
  assert.equal(f.state().phase, 'quiet')
  t.mock.timers.tick(5_000)
  assert.match(f.state().ended, /15 seconds/)
  assert.deepEqual(f.state().checked, ['Lease'])
})

for (const sustained of [false, true]) {
  test(`only consecutive loud mic samples reset silence (sustained: ${sustained})`, async t => {
    const f = fixture(t)
    await f.live()
    for (let ms = 250; ms <= 15_000; ms += 250) {
      const loud = ms === 9000 || (sustained && ms === 9250)
      f.stats.set('mic', { kind: 'audio', type: 'media-source', audioLevel: loud ? 0.1 : 0 })
      t.mock.timers.tick(250)
      await Promise.resolve()
      if (ms === 10_000) assert.equal(f.state().phase, sustained ? 'listening' : 'quiet')
    }
    assert.equal(f.state().phase, sustained ? 'listening' : 'ended')
  })
}

const genericLimit = 'Talk has reached its limit. You can type your question instead.'
for (const [body, expected] of [
  ['{"type":"voice-daily-limit"}', 'You’ve used your 3 Talk starts today. You can still type your question.'],
  ['{"type":"other","detail":"3 talk sessions each day"}', genericLimit],
  ['Too many requests', genericLimit],
]) {
  test(`HTTP 429 selects the message by problem type for ${body}`, async t => {
    const f = fixture(t, { connect: async () => { throw Object.assign(Error(), { status: 429, body }) } })
    await f.talk.start()
    assert.equal(f.state().notice, expected)
  })
}
