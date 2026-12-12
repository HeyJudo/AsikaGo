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

export type Pose = Map<string, number>

export function samplePose(anim: Anim, frame: number): Pose {
  const f = anim.loop ? frame % anim.frames : Math.min(frame, anim.frames)
  const pose: Pose = new Map()
  for (const track of anim.tracks) pose.set(`${track.node}.${track.prop}`, sampleKeys(track.keys, f))
  return pose
}

export function mixPose(from: Pose, to: Pose, t: number): Pose {
  const out: Pose = new Map(from)
  for (const [key, value] of to) {
    const start = from.get(key) ?? value
    out.set(key, start + (value - start) * t)
  }
  return out
}

export type Board = 'full' | 'face'
export type PikoState = 'idle' | 'askIn' | 'askHold' | 'think' | 'cheer' | 'bigCheer' | 'still'
export type PikoInputs = { mood: 0 | 1 | 2; reducedMotion: boolean }
type Move = { to: PikoState; mixMs: number } | null

export const ANIM_FOR: Record<Board, Partial<Record<PikoState, string>>> = {
  full: { idle: 'Idle', askIn: 'Ask in', askHold: 'Ask hold', think: 'Think', cheer: 'Cheer', bigCheer: 'Big cheer', still: 'Still' },
  face: { idle: 'Face idle', think: 'Face think', still: 'Face still' },
}
export const BLINK_FOR: Record<Board, string> = { full: 'Blink', face: 'Face blink' }

// Transition table copied from the state machines in scene.rml (Piko: lines 443-498, Piko face: 3547-3572).
export function nextState(board: Board, from: PikoState, { mood, reducedMotion }: PikoInputs, ended: boolean): Move {
  if (from === 'still') return reducedMotion ? null : { to: 'idle', mixMs: 200 }
  if (reducedMotion) return { to: 'still', mixMs: 0 }
  if (board === 'face') {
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

export function cueState(board: Board, from: PikoState, cue: 'cheer' | 'bigCheer', reducedMotion: boolean): Move {
  if (board === 'face' || reducedMotion || from === 'still' || from === 'bigCheer') return null
  if (cue === 'cheer' && from === 'cheer') return null
  return { to: cue, mixMs: 80 }
}
