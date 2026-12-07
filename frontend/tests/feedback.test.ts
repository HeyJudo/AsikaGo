import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buzz } from '../src/lib/feedback.ts'

test('calls vibrate with 15', () => {
  const calls: Array<number | Iterable<number>> = []
  buzz({
    vibrate: (ms) => {
      calls.push(ms)
      return true
    },
  })
  assert.deepEqual(calls, [15])
})

test('does nothing without vibrate', () => {
  assert.doesNotThrow(() => buzz({} as Pick<Navigator, 'vibrate'>))
  assert.doesNotThrow(() => buzz(undefined))
})

test('swallows errors when vibrate throws', () => {
  assert.doesNotThrow(() =>
    buzz({
      vibrate: () => {
        throw new Error('Blocked without user gesture')
      },
    }),
  )
})
