export const DESCRIPTION_LIMIT = 1000
export const RECORD_SECONDS = 60
export const NO_SPEECH = 'We didn’t hear anything. Try speaking again or type instead.'

export function appendTranscript(draft: string, transcript: string, reviewMessage = 'Check what we wrote down. You can fix it before you continue.') {
  const words = transcript.trim()
  if (!words) return { text: draft, notice: NO_SPEECH, added: false }
  const space = draft && !/\s$/.test(draft) ? ' ' : ''
  const available = Math.max(0, DESCRIPTION_LIMIT - draft.length - space.length)
  // The textarea counts UTF-16 units. Keep a character whole at the boundary.
  const part = words.slice(0, available).replace(/[\uD800-\uDBFF]$/, '')
  return {
    text: part ? draft + space + part : draft,
    notice: !part ? 'There isn’t room for more. Shorten the text and try again.'
      : part !== words ? 'Only part of what you said fit within 1,000 characters.'
        : reviewMessage,
    added: !!part,
  }
}

export function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function recordingType() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined
  return ['audio/webm', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type))
}

export async function recordDescription(
  mimeType: string, signal: AbortSignal,
  onStart: (stop: () => void) => void, onSeconds: (seconds: number) => void,
): Promise<FormData> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  try {
    signal.throwIfAborted()
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64_000 })
    const chunks: Blob[] = []
    const stop = () => { if (recorder.state === 'recording') recorder.stop() }
    signal.addEventListener('abort', stop, { once: true })
    let deadline: ReturnType<typeof setTimeout> | undefined
    let tick: ReturnType<typeof setInterval> | undefined
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.ondataavailable = event => chunks.push(event.data)
        recorder.onstop = () => resolve()
        recorder.onerror = () => reject(new Error('Recording failed'))
        recorder.start()
        const start = Date.now()
        // Stop 0.5 s early: D29 rejects audio over 60 s + 100 ms (ffprobe), so a full minute can fail.
        deadline = setTimeout(stop, RECORD_SECONDS * 1000 - 500)
        tick = setInterval(() => onSeconds(Math.min(RECORD_SECONDS, Math.floor((Date.now() - start) / 1000))), 1000)
        onStart(stop)
      })
      signal.throwIfAborted()
      const audio = new Blob(chunks, { type: recorder.mimeType })
      if (!audio.size) throw new Error(NO_SPEECH)
      if (audio.size > 2 * 1024 * 1024) throw new Error('Recording exceeds the upload limit')
      const form = new FormData()
      form.append('file', audio, mimeType === 'audio/mp4' ? 'description.mp4' : 'description.webm')
      return form
    } finally {
      clearTimeout(deadline)
      clearInterval(tick)
      signal.removeEventListener('abort', stop)
    }
  } finally {
    stream.getTracks().forEach(track => track.stop())
  }
}
