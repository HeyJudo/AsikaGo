import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PIKO, type Key } from '../src/components/piko/piko-data.ts'
import { cueState, mixPose, nextState, sampleKeys, samplePose } from '../src/components/piko/pikoMotion.ts'

const idle = PIKO.full.anims['Idle']
const headY = idle.tracks.find((t) => t.node === 'Head' && t.prop === 'y')!.keys
const calm = { mood: 0 as const, reducedMotion: false }

test('the midpoint of a symmetric ease is half way', () => {
  assert.equal(sampleKeys(headY, 33), -203.5)
})

test('a non-symmetric ease follows its bezier, not a straight line', () => {
  // y at x = 0.5 for cubic-bezier(0.16, 0.8, 0.4, 1), solved by bisection outside this code: 0.914048
  const keys: Key[] = [{ frame: 0, value: 0, ease: [0.16, 0.8, 0.4, 1] }, { frame: 10, value: 1, ease: 'hold' }]
  assert.ok(Math.abs(sampleKeys(keys, 5) - 0.914048) < 1e-4)
})

test('hold keeps the earlier value until the next key', () => {
  const keys: Key[] = [{ frame: 0, value: 0, ease: 'hold' }, { frame: 96, value: 5, ease: 'hold' }]
  assert.equal(sampleKeys(keys, 95.9), 0)
  assert.equal(sampleKeys(keys, 96), 5)
})

test('outside the keys the value clamps', () => {
  assert.equal(sampleKeys(headY, -5), -200)
  assert.equal(sampleKeys(headY, 300), -200)
})

test('looping animations wrap and one-shots hold their last frame', () => {
  assert.deepEqual(samplePose(idle, 240 + 33), samplePose(idle, 33))
  const cheer = PIKO.full.anims['Cheer']
  assert.deepEqual(samplePose(cheer, 80), samplePose(cheer, 66))
  assert.equal(samplePose(idle, 33).get('Head.y'), -203.5)
})

test('mood changes use the scene.rml transitions', () => {
  assert.deepEqual(nextState('full', 'idle', { mood: 1, reducedMotion: false }, false), { to: 'askIn', mixMs: 220 })
  assert.deepEqual(nextState('full', 'idle', { mood: 2, reducedMotion: false }, false), { to: 'think', mixMs: 220 })
  assert.deepEqual(nextState('full', 'askIn', { mood: 1, reducedMotion: false }, true), { to: 'askHold', mixMs: 120 })
  assert.equal(nextState('full', 'askIn', { mood: 1, reducedMotion: false }, false), null)
  assert.deepEqual(nextState('full', 'askHold', { mood: 2, reducedMotion: false }, false), { to: 'think', mixMs: 220 })
  assert.deepEqual(nextState('full', 'think', calm, false), { to: 'idle', mixMs: 220 })
  assert.equal(nextState('full', 'idle', calm, false), null)
})

test('cheers finish before mood applies, then return to idle', () => {
  assert.equal(nextState('full', 'cheer', { mood: 2, reducedMotion: false }, false), null)
  assert.deepEqual(nextState('full', 'cheer', { mood: 2, reducedMotion: false }, true), { to: 'idle', mixMs: 180 })
  assert.deepEqual(nextState('full', 'bigCheer', calm, true), { to: 'idle', mixMs: 220 })
})

test('reduced motion cuts to the still pose and back', () => {
  assert.deepEqual(nextState('full', 'think', { mood: 2, reducedMotion: true }, false), { to: 'still', mixMs: 0 })
  assert.deepEqual(nextState('full', 'cheer', { mood: 0, reducedMotion: true }, false), { to: 'still', mixMs: 0 })
  assert.equal(nextState('full', 'still', { mood: 0, reducedMotion: true }, false), null)
  assert.deepEqual(nextState('full', 'still', calm, false), { to: 'idle', mixMs: 200 })
  assert.deepEqual(nextState('face', 'idle', { mood: 0, reducedMotion: true }, false), { to: 'still', mixMs: 0 })
})

test('the face only thinks or idles', () => {
  assert.deepEqual(nextState('face', 'idle', { mood: 2, reducedMotion: false }, false), { to: 'think', mixMs: 220 })
  assert.equal(nextState('face', 'idle', { mood: 1, reducedMotion: false }, false), null)
  assert.equal(nextState('face', 'think', { mood: 1, reducedMotion: false }, false), null)
  assert.deepEqual(nextState('face', 'think', calm, false), { to: 'idle', mixMs: 220 })
})

test('cheer cues', () => {
  assert.deepEqual(cueState('full', 'idle', 'cheer', false), { to: 'cheer', mixMs: 80 })
  assert.deepEqual(cueState('full', 'cheer', 'bigCheer', false), { to: 'bigCheer', mixMs: 80 })
  assert.equal(cueState('full', 'cheer', 'cheer', false), null)
  assert.equal(cueState('full', 'bigCheer', 'cheer', false), null)
  assert.equal(cueState('full', 'idle', 'bigCheer', true), null)
  assert.equal(cueState('face', 'idle', 'cheer', false), null)
})

test('mixing is linear between poses', () => {
  const mixed = mixPose(new Map([['Head.y', -200]]), new Map([['Head.y', -210]]), 0.5)
  assert.equal(mixed.get('Head.y'), -205)
})
