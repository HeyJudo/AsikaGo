import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendTranscript, formatClock, NO_SPEECH, recordDescription } from '../src/features/assessment/descriptionAudio.ts'

test('dictation preserves the entire draft and separates spoken additions', () => {
  for (const [draft, expected] of [['', 'Ako lang.'], ['Retail.', 'Retail. Ako lang.'], ['Retail.\n', 'Retail.\nAko lang.']]) {
    assert.equal(appendTranscript(draft, ' Ako lang. ').text, expected)
  }
  assert.deepEqual(appendTranscript('Retail.', ' \n '), { text: 'Retail.', notice: NO_SPEECH, added: false })
})

test('the description limit clips only the transcript and keeps surrogate pairs whole', () => {
  const draft = 'a'.repeat(996)
  assert.equal(appendTranscript(draft, 'ako lang').text, draft + ' ako')
  assert.match(appendTranscript(draft, 'ako lang').notice, /Only part/)
  assert.equal(appendTranscript(draft, 'ab😀').text, draft + ' ab')
  for (const length of [999, 1000]) {
    const full = 'x'.repeat(length)
    assert.equal(appendTranscript(full, 'hi').text, full)
    assert.equal(appendTranscript(full, 'hi').added, false)
  }
})

test('the clock reads m:ss up to the 1:00 cap', () => {
  assert.deepEqual([0, 9, 59, 60].map(formatClock), ['0:00', '0:09', '0:59', '1:00'])
})

test('permission granted after cancellation releases the mic without creating a recorder', async (t) => {
  const permission = Promise.withResolvers<MediaStream>()
  const track = { stop: t.mock.fn() }
  t.mock.getter(globalThis, 'navigator', () => ({ mediaDevices: { getUserMedia: () => permission.promise } }))
  const controller = new AbortController()
  const start = t.mock.fn()
  const pending = recordDescription('audio/webm', controller.signal, start, () => {})
  controller.abort()
  permission.resolve({ getTracks: () => [track] } as unknown as MediaStream)
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(track.stop.mock.callCount(), 1)
  assert.equal(start.mock.callCount(), 0)
})

for (const mimeType of ['audio/webm', 'audio/mp4']) {
  test(`the cutoff at 59.5 s releases the mic and produces one ${mimeType} file`, async (t) => {
    const track = { stop: t.mock.fn() }
    const stream = { getTracks: () => [track] }
    t.mock.getter(globalThis, 'navigator', () => ({ mediaDevices: { getUserMedia: async () => stream } }))
    class Recorder {
      mimeType = mimeType
      state = 'inactive'
      ondataavailable!: (event: { data: Blob }) => void
      onstop!: () => void
      start() { this.state = 'recording' }
      stop() {
        assert.equal(this.state, 'recording')
        this.state = 'inactive'
        this.ondataavailable({ data: new Blob(['audio']) })
        this.onstop()
      }
    }
    Object.defineProperty(globalThis, 'MediaRecorder', { value: Recorder, configurable: true })
    t.after(() => Reflect.deleteProperty(globalThis, 'MediaRecorder'))
    t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] })
    const started = Promise.withResolvers<void>()
    const result = recordDescription(mimeType, new AbortController().signal, () => started.resolve(), () => {})
    await started.promise
    t.mock.timers.tick(59_499)
    assert.equal(track.stop.mock.callCount(), 0)
    t.mock.timers.tick(1)
    const form = await result
    assert.deepEqual([...form.keys()], ['file'])
    const file = form.get('file') as File
    assert.equal(file.type, mimeType)
    assert.equal(await file.text(), 'audio')
    assert.equal(track.stop.mock.callCount(), 1)
  })
}
