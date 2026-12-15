import { cubicBezier } from 'motion/react'
import type { Anim, Ease, Key } from './piko-data.ts'

// Samples the Rive keyframes the way the Rive runtime does: continuous time at 60 fps,
// each segment eased by its first key's cubic bezier, 'hold' jumps at the next key.

const curves = new WeakMap<Ease & object, (t: number) => number>()
function curve(ease: Exclude<Ease, 'hold'>) {
  let fn = curves.get(ease)
  if (!fn) curves.set(ease, (fn = cubicBezier(...ease)))
  return fn
}

export function sampleKeys(keys: Key[], frame: number): number {
  if (frame <= keys[0].frame) return keys[0].value
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]
    if (frame < b.frame) {
      const a = keys[i - 1]
      if (a.ease === 'hold') return a.value
      return a.value + (b.value - a.value) * curve(a.ease)((frame - a.frame) / (b.frame - a.frame))
    }
  }
  return keys[keys.length - 1].value
}

// Facial part swaps (open eyes ↔ happy arcs, open mouth ↔ small mouth) are binary visibility toggles.
// Always step them cleanly instead of cross-fading to half-opacity double eyes/mouths.
const FACE_SWAPS = new Set(['EyeLeft', 'EyeRight', 'HappyLeft', 'HappyRight', 'MouthOpen', 'MouthSmall'])

function sampleStep(keys: Key[], frame: number): number {
  let value = keys[0].value
  for (let i = 1; i < keys.length; i++) {
    if (frame < keys[i].frame) break
    value = keys[i].value
  }
  return value
}

export type Pose = Map<string, number>

export function samplePose(anim: Anim, frame: number): Pose {
  const f = anim.loop ? frame % anim.frames : Math.min(frame, anim.frames)
  const pose: Pose = new Map()
  for (const track of anim.tracks) {
    const val = track.prop === 'opacity' && FACE_SWAPS.has(track.node)
      ? sampleStep(track.keys, f)
      : sampleKeys(track.keys, f)
    pose.set(`${track.node}.${track.prop}`, val)
  }
  return pose
}

export function mixPose(from: Pose, to: Pose, t: number): Pose {
  const out: Pose = new Map(from)
  for (const [key, value] of to) {
    const start = from.get(key) ?? value
    if (key.endsWith('.opacity') && FACE_SWAPS.has(key.slice(0, -8))) {
      out.set(key, t < 0.5 ? start : value)
    } else {
      out.set(key, start + (value - start) * t)
    }
  }
  return out
}

export type Board = 'full' | 'face'
// The face's progress reactions, one per stage of the registration roadmap.
export const FACE_REACTIONS = ['curious', 'encourage', 'nod', 'hop', 'celebrate'] as const
export type FaceReaction = (typeof FACE_REACTIONS)[number]
export type PikoState = 'idle' | 'askIn' | 'askHold' | 'think' | 'cheer' | 'bigCheer' | 'greet' | FaceReaction | 'still'
export type Cue = 'cheer' | 'bigCheer' | 'greet' | FaceReaction
export type IdleVariant = 0 | 1 | 2
type Move = { to: PikoState; mixMs: number } | null

export const ANIM_FOR: Record<Board, Partial<Record<PikoState, string>>> = {
  full: { idle: 'Idle', askIn: 'Ask in', askHold: 'Ask hold', think: 'Think', cheer: 'Cheer', bigCheer: 'Big cheer', still: 'Still' },
  face: {
    idle: 'Face idle', think: 'Face think', greet: 'Face hello', still: 'Face still',
    curious: 'Face curious', encourage: 'Face encourage', nod: 'Face nod', hop: 'Face hop', celebrate: 'Face celebrate',
  },
}
// scene.rml's `idle` number picks which idle state the face rests in. The full body has one idle.
export const IDLE_FOR: Record<Board, readonly string[]> = { full: ['Idle'], face: ['Face idle', 'Face idle glance', 'Face idle ear'] }
export const animName = (board: Board, state: PikoState, idle: IdleVariant) =>
  state === 'idle' ? IDLE_FOR[board][idle] ?? IDLE_FOR[board][0] : ANIM_FOR[board][state]!
export const BLINK_FOR: Record<Board, string> = { full: 'Blink', face: 'Face blink' }

// Transition table copied from the state machines in scene.rml (Piko: lines 443-498, Piko face: 3547-3639).
// The three face idle states are one 'idle' here: Rive routes every return to the one the `idle` number names.
// ponytail: scene.rml's reducedMotion -> still moves are left out; Piko draws the Still frame and runs no loop instead.
export function nextState(board: Board, from: PikoState, mood: 0 | 1 | 2, ended: boolean): Move {
  if (board === 'face') {
    if (from === 'greet' || isReaction(from)) return ended ? { to: 'idle', mixMs: 200 } : null
    if (from === 'idle' && mood === 2) return { to: 'think', mixMs: 220 }
    if (from === 'think' && mood === 0) return { to: 'idle', mixMs: 220 }
    return null
  }
  if (from === 'cheer') return ended ? { to: 'idle', mixMs: 180 } : null
  if (from === 'bigCheer') return ended ? { to: 'idle', mixMs: 220 } : null
  if (mood === 0 && from !== 'idle') return { to: 'idle', mixMs: 220 }
  if (mood === 2 && from !== 'think') return { to: 'think', mixMs: 220 }
  if (mood === 1 && (from === 'idle' || from === 'think')) return { to: 'askIn', mixMs: 220 }
  if (from === 'askIn' && ended) return { to: 'askHold', mixMs: 120 }
  return null
}

export function cueState(board: Board, from: PikoState, cue: Cue): Move {
  // Only the face greets (from idle) and reacts (from idle, or smoothly switching to another reaction on repeated taps).
  if (board === 'face') {
    if (cue === 'greet') return from === 'idle' ? { to: cue, mixMs: 120 } : null
    if (isReaction(cue) && (from === 'idle' || (isReaction(from) && from !== cue))) return { to: cue, mixMs: 120 }
    return null
  }
  if (cue === 'greet' || isReaction(cue) || from === 'bigCheer') return null
  if (cue === 'cheer' && from === 'cheer') return null
  return { to: cue, mixMs: 80 }
}

function isReaction(s: string): s is FaceReaction {
  return (FACE_REACTIONS as readonly string[]).includes(s)
}
