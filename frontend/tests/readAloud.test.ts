import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createReadAloud, type Playback } from '../src/features/assistant/readAloud.ts'

function fixture(languages = ['en-US']) {
  const spoken: SpeechSynthesisUtterance[] = []
  const listeners = new Set<() => void>()
  let cancels = 0
  let state: Playback = { reading: null, failed: null }
  const synth = {
    getVoices: () => languages.map(lang => ({ lang })),
    addEventListener: (name: string, fn: () => void) => {
      assert.equal(name, 'voiceschanged')
      listeners.add(fn)
    },
    removeEventListener: (name: string, fn: () => void) => {
      assert.equal(name, 'voiceschanged')
      listeners.delete(fn)
    },
    speak: (speech: SpeechSynthesisUtterance) => spoken.push(speech),
    cancel: () => { cancels++ },
  } as unknown as SpeechSynthesis
  const player = createReadAloud(synth, value => { state = value },
    text => ({ text, voice: null }) as SpeechSynthesisUtterance)
  return {
    ...player, spoken, listeners,
    get state() { return state },
    get cancels() { return cancels },
    load() {
      languages.push('fil-PH')
      listeners.forEach(fn => fn())
    },
  }
}

test('a new answer cancels the old one and ignores both stale callbacks', () => {
  const p = fixture()
  p.toggle(0, 'First')
  assert.equal(p.spoken[0].voice, null)
  p.toggle(1, 'Second')
  assert.equal(p.cancels, 1)
  assert.equal(p.spoken[1].text, 'Second')
  p.spoken[0].onend!({} as SpeechSynthesisEvent)
  p.spoken[0].onerror!({} as SpeechSynthesisErrorEvent)
  assert.deepEqual(p.state, { reading: 1, failed: null })
  p.spoken[1].onend!({} as SpeechSynthesisEvent)
  assert.deepEqual(p.state, { reading: null, failed: null })
})

test('failed speech can be retried on the same answer', () => {
  const p = fixture()
  p.toggle(0, 'Try')
  p.spoken[0].onerror!({} as SpeechSynthesisErrorEvent)
  assert.deepEqual(p.state, { reading: null, failed: 0 })
  p.toggle(0, 'Try')
  assert.equal(p.spoken.length, 2)
  assert.deepEqual(p.state, { reading: 0, failed: null })
})

test('the chat close handler can stop active or pending playback', () => {
  const p = fixture()
  p.toggle(0, 'Answer')
  p.stop()
  assert.equal(p.cancels, 1)
  assert.deepEqual(p.state, { reading: null, failed: null })
  const waiting = fixture([])
  waiting.toggle(0, 'Pending')
  waiting.stop()
  waiting.load()
  assert.equal(waiting.spoken.length, 0)
})

test('late voiceschanged selects Filipino for the first answer and cleanup removes the listener', () => {
  const p = fixture([])
  p.toggle(0, 'Salamat')
  assert.equal(p.spoken.length, 0)
  p.load()
  assert.equal(p.spoken[0].voice?.lang, 'fil-PH')
  p.dispose()
  assert.equal(p.listeners.size, 0)
})

test('an empty list without voiceschanged falls back to the browser default', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const p = fixture([])
  p.toggle(0, 'Answer')
  t.mock.timers.tick(300)
  assert.equal(p.spoken[0].voice, null)
  p.load()
  assert.equal(p.spoken.length, 1)
})
