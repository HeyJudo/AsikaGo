import { useEffect, useMemo } from 'react'
import type { FaceReaction, IdleVariant } from './pikoMotion.ts'

// What Piko says and does on My Business, from the roadmap the page already loaded.
// Lines describe the owner's own checklist. None of them says a permit or registration is approved.

export type Stage = 'notStarted' | 'early' | 'mid' | 'near' | 'complete'
export type Progress = { done: number; total: number; allDone: boolean; step?: string }
type Line = { say: (p: Required<Progress> & { left: number }) => string; needsStep?: boolean }

export const REACTION_FOR: Record<Stage, FaceReaction> = {
  notStarted: 'curious', early: 'encourage', mid: 'nod', near: 'hop', complete: 'celebrate',
}

export function stageOf({ done, total, allDone }: Progress): Stage {
  if (allDone) return 'complete'
  if (done <= 0) return 'notStarted'
  const left = total - done
  if (left <= 1 || done / total >= 0.75) return 'near'
  return done * 3 <= total ? 'early' : 'mid'
}

const steps = (n: number) => `${n} ${n === 1 ? 'step' : 'steps'}`
const line = (say: Line['say']): Line => ({ say })
const withStep = (say: Line['say']): Line => ({ say, needsStep: true })

export const LINES: Record<Stage, Line[]> = {
  notStarted: [
    withStep((p) => `Let's start with ${p.step}. Isa-isa lang.`),
    line((p) => `${steps(p.total)} to go. We'll take them one at a time.`),
    withStep((p) => `First stop: ${p.step}. Tap below to see what to bring.`),
    line(() => `Kaya 'to! Start the first step when you're ready.`),
    line((p) => `Your roadmap is ready: ${steps(p.total)}, one at a time.`),
    withStep((p) => `Not sure where to begin? ${p.step} comes first.`),
  ],
  early: [
    line((p) => `${p.done} down, ${p.left} to go. Nice start!`),
    withStep((p) => `Good start! ${p.step} is next.`),
    line((p) => `Tuloy lang! ${steps(p.done)} done already.`),
    withStep((p) => `You're moving. Next up: ${p.step}.`),
    line((p) => `${p.done} of ${p.total} done. Keep it steady.`),
    line(() => `Ayos! One step at a time gets you there.`),
  ],
  mid: [
    line((p) => `${p.done} of ${p.total} done. You're well on your way.`),
    withStep((p) => `Next up: ${p.step}. You've got this.`),
    line((p) => `Steady progress. ${steps(p.left)} left.`),
    withStep((p) => `Sipag! ${p.step} is next.`),
    line((p) => `${steps(p.done)} done. Keep the momentum.`),
    withStep((p) => `Check what to bring for ${p.step} before you go.`),
  ],
  near: [
    line((p) => `Almost there! Only ${steps(p.left)} left.`),
    withStep((p) => `Malapit na! ${p.step} is next.`),
    line((p) => `${p.done} of ${p.total} done. The finish is close.`),
    withStep((p) => `One more push: ${p.step}.`),
    line((p) => `Konti na lang! ${steps(p.left)} to go.`),
    withStep((p) => `So close. Keep going with ${p.step}.`),
  ],
  complete: [
    line((p) => `All ${steps(p.total)} done! Congrats, boss!`),
    line(() => `You marked every step done. Galing!`),
    line(() => `Roadmap complete! Keep your papers safe for renewal.`),
    line(() => `Every step is checked off. Well done!`),
    line(() => `Tapos na lahat! Keep copies of your papers.`),
    line((p) => `${p.total} of ${p.total} done. Great work getting here.`),
  ],
}

export const LOADING_LINE = 'Checking your progress…'
export const ERROR_LINE = "I can't see your progress right now."
export const EMPTY_LINE = 'Your business profile is saved.'

// Picks a line index for the stage, never the one shown last time. Lines that need a step name
// are skipped when the next step is unknown.
export function pickLine(stage: Stage, hasStep: boolean, last: number | undefined, random = Math.random): number {
  const usable = LINES[stage].flatMap((l, i) => (hasStep || !l.needsStep ? [i] : []))
  const fresh = usable.length > 1 ? usable.filter((i) => i !== last) : usable
  return fresh[Math.floor(random() * fresh.length)]
}

// ponytail: one localStorage entry per browser, not per account. A shared phone just shuffles lines across owners.
const KEY = 'asikago.piko'
type Memory = Partial<Record<Stage, number>> & { idle?: IdleVariant }
function recall(): Memory {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Memory } catch { return {} }
}
function remember(memory: Memory) {
  try { localStorage.setItem(KEY, JSON.stringify(memory)) } catch { /* storage off: lines may repeat */ }
}

export type Companion = { text: string; reaction?: FaceReaction; idle: IdleVariant }

// Without progress (loading, failed load, no steps) Piko says the fallback and does not react.
export function useCompanion(progress: Progress | undefined, fallback: string): Companion {
  const stage = progress ? stageOf(progress) : undefined
  const hasStep = !!progress?.step
  // The idle variant rotates each visit; the line is picked once per stage per visit.
  const idle = useMemo(() => (((recall().idle ?? -1) + 1) % 3) as IdleVariant, [])
  const index = useMemo(() => (stage ? pickLine(stage, hasStep, recall()[stage]) : undefined), [stage, hasStep])

  useEffect(() => {
    remember({ ...recall(), idle, ...(stage && index !== undefined ? { [stage]: index } : {}) })
  }, [idle, stage, index])

  if (stage && progress && index !== undefined) {
    const text = LINES[stage][index].say({ ...progress, step: progress.step ?? '', left: progress.total - progress.done })
    return { text, reaction: REACTION_FOR[stage], idle }
  }
  return { text: fallback, idle }
}
