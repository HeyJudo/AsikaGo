import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PIKO, type Key } from '../src/components/piko/piko-data.ts'
import { animName, cueState, FACE_REACTIONS, IDLE_FOR, mixPose, nextState, sampleKeys, samplePose } from '../src/components/piko/pikoMotion.ts'

const idle = PIKO.full.anims['Idle']
const headY = idle.tracks.find((t) => t.node === 'Head' && t.prop === 'y')!.keys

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
  assert.deepEqual(nextState('full', 'idle', 1, false), { to: 'askIn', mixMs: 220 })
  assert.deepEqual(nextState('full', 'idle', 2, false), { to: 'think', mixMs: 220 })
  assert.deepEqual(nextState('full', 'askIn', 1, true), { to: 'askHold', mixMs: 120 })
  assert.equal(nextState('full', 'askIn', 1, false), null)
  assert.deepEqual(nextState('full', 'askHold', 2, false), { to: 'think', mixMs: 220 })
  assert.deepEqual(nextState('full', 'think', 0, false), { to: 'idle', mixMs: 220 })
  assert.equal(nextState('full', 'idle', 0, false), null)
})

test('cheers finish before mood applies, then return to idle', () => {
  assert.equal(nextState('full', 'cheer', 2, false), null)
  assert.deepEqual(nextState('full', 'cheer', 2, true), { to: 'idle', mixMs: 180 })
  assert.deepEqual(nextState('full', 'bigCheer', 0, true), { to: 'idle', mixMs: 220 })
})

test('the face only thinks or idles', () => {
  assert.deepEqual(nextState('face', 'idle', 2, false), { to: 'think', mixMs: 220 })
  assert.equal(nextState('face', 'idle', 1, false), null)
  assert.equal(nextState('face', 'think', 1, false), null)
  assert.deepEqual(nextState('face', 'think', 0, false), { to: 'idle', mixMs: 220 })
})

test('cheer cues', () => {
  assert.deepEqual(cueState('full', 'idle', 'cheer'), { to: 'cheer', mixMs: 80 })
  assert.deepEqual(cueState('full', 'cheer', 'bigCheer'), { to: 'bigCheer', mixMs: 80 })
  assert.equal(cueState('full', 'cheer', 'cheer'), null)
  assert.equal(cueState('full', 'bigCheer', 'cheer'), null)
  assert.equal(cueState('face', 'idle', 'cheer'), null)
})

test('only the face greets, from idle, then returns to idle when Face hello ends', () => {
  assert.deepEqual(cueState('face', 'idle', 'greet'), { to: 'greet', mixMs: 120 })
  assert.equal(cueState('face', 'think', 'greet'), null)
  assert.equal(cueState('full', 'idle', 'greet'), null)
  assert.equal(nextState('face', 'greet', 2, false), null)
  assert.deepEqual(nextState('face', 'greet', 0, true), { to: 'idle', mixMs: 200 })
})

test('Face hello ends on the Face idle start pose, so the mix back has nothing to jump', () => {
  const end = samplePose(PIKO.face.anims['Face hello'], Infinity)
  const idleStart = samplePose(PIKO.face.anims['Face idle'], 0)
  for (const [key, value] of end) if (idleStart.has(key)) assert.equal(value, idleStart.get(key), key)
})

test('mixing is linear between poses', () => {
  const mixed = mixPose(new Map([['Head.y', -200]]), new Map([['Head.y', -210]]), 0.5)
  assert.equal(mixed.get('Head.y'), -205)
})

test('the face reacts to each roadmap stage from idle only, and returns to idle when the reaction ends', () => {
  for (const r of FACE_REACTIONS) {
    assert.deepEqual(cueState('face', 'idle', r), { to: r, mixMs: 120 }, r)
    assert.equal(cueState('face', 'think', r), null, r)
    assert.equal(cueState('face', 'greet', r), null, r)
    assert.equal(cueState('full', 'idle', r), null, r)
    assert.equal(nextState('face', r, 2, false), null, r)
    assert.deepEqual(nextState('face', r, 0, true), { to: 'idle', mixMs: 200 }, r)
  }
})

test('every reaction and idle variant starts and ends on the Face idle start pose, so no mix jumps', () => {
  const rest = samplePose(PIKO.face.anims['Face idle'], 0)
  for (const name of [...FACE_REACTIONS.map((r) => animName('face', r, 0)), ...IDLE_FOR.face]) {
    const anim = PIKO.face.anims[name]
    for (const frame of [0, anim.frames]) {
      const pose = samplePose(anim, frame)
      assert.equal(pose.size, rest.size, `${name} keys every rest property`)
      for (const [key, value] of rest) assert.equal(pose.get(key), value, `${name} ${key} @${frame}`)
    }
  }
})

test('the five reactions are different motions', () => {
  const peak = (name: string) => {
    const anim = PIKO.face.anims[name]
    const headY = anim.tracks.find((t) => t.node === 'Head' && t.prop === 'y')!.keys
    const tilt = anim.tracks.find((t) => t.node === 'Head' && t.prop === 'rotation')!.keys
    const happy = anim.tracks.find((t) => t.node === 'HappyLeft' && t.prop === 'opacity')!.keys
    return JSON.stringify([anim.frames, headY.map((k) => k.value), tilt.map((k) => k.value), happy.length])
  }
  const shapes = new Set(FACE_REACTIONS.map((r) => peak(animName('face', r, 0))))
  assert.equal(shapes.size, 5)
  // Near the finish hops twice: the head rises above rest exactly twice.
  const hop = PIKO.face.anims['Face hop'].tracks.find((t) => t.node === 'Head' && t.prop === 'y')!.keys
  assert.equal(hop.filter((k) => k.value < -220).length, 2)
  // Complete is the biggest and longest.
  const longest = Math.max(...FACE_REACTIONS.map((r) => PIKO.face.anims[animName('face', r, 0)].frames))
  assert.equal(PIKO.face.anims['Face celebrate'].frames, longest)
})

test('idle variants pick the face idle animation, and the full body keeps its one idle', () => {
  assert.deepEqual([0, 1, 2].map((i) => animName('face', 'idle', i as 0 | 1 | 2)), ['Face idle', 'Face idle glance', 'Face idle ear'])
  assert.equal(animName('full', 'idle', 2), 'Idle')
  assert.equal(animName('face', 'think', 2), 'Face think')
  for (const name of IDLE_FOR.face) assert.equal(PIKO.face.anims[name].loop, true, name)
})

test('face eye and mouth swaps stay crisp (0 or 1) and never cross-fade mid-reaction or mid-mix', () => {
  for (const name of ['Face curious', 'Face encourage', 'Face hop', 'Face celebrate']) {
    const anim = PIKO.face.anims[name]
    for (let f = 0; f <= anim.frames; f += 3) {
      const pose = samplePose(anim, f)
      for (const node of ['EyeLeft', 'EyeRight', 'HappyLeft', 'HappyRight', 'MouthOpen', 'MouthSmall']) {
        const o = pose.get(`${node}.opacity`)
        assert.ok(o === 0 || o === 1, `${name} ${node}.opacity @${f} was ${o}`)
      }
    }
  }
  const mixed = mixPose(new Map([['EyeLeft.opacity', 1], ['HappyLeft.opacity', 0]]), new Map([['EyeLeft.opacity', 0], ['HappyLeft.opacity', 1]]), 0.3)
  assert.equal(mixed.get('EyeLeft.opacity'), 1)
  assert.equal(mixed.get('HappyLeft.opacity'), 0)
  const mixedLate = mixPose(new Map([['EyeLeft.opacity', 1], ['HappyLeft.opacity', 0]]), new Map([['EyeLeft.opacity', 0], ['HappyLeft.opacity', 1]]), 0.7)
  assert.equal(mixedLate.get('EyeLeft.opacity'), 0)
  assert.equal(mixedLate.get('HappyLeft.opacity'), 1)
})

test('repeated face reaction taps switch smoothly to the next reaction', () => {
  assert.deepEqual(cueState('face', 'curious', 'encourage'), { to: 'encourage', mixMs: 120 })
  assert.equal(cueState('face', 'curious', 'curious'), null)
})
