import { roadmapStrings } from './roadmapStrings'
import type { RoadmapResponse } from '@/lib/queries'

export type RoadmapStepSummary = Pick<
  RoadmapResponse['steps'][number],
  'number' | 'stepId' | 'name'
> & { status?: string }

export function parseStepNumber(value: number | string | null | undefined): number | null {
  if (value == null) return null
  const raw = typeof value === 'string' ? value.trim() : value
  if (raw === '') return null
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function stepActionLabel(
  step: Pick<RoadmapStepSummary, 'stepId' | 'name'> | null | undefined,
  strings = roadmapStrings.en,
): string {
  const labels: Record<string, string> = strings.labels
  const id = step?.stepId?.trim().toLowerCase()
  if (id && Object.hasOwn(labels, id)) {
    return labels[id]
  }
  const name = step?.name?.trim()
  return name ? name : strings.fallback
}

export interface NextStepActionModel {
  stepNumber: number
  stepLabel: string
  title: string
  actionLabel: string
  to: string
}

export function resolveNextStepAction(
  steps: readonly RoadmapStepSummary[],
  nextStepNumber: number | string | null | undefined,
  strings = roadmapStrings.en,
): NextStepActionModel | null {
  const stepNumber = parseStepNumber(nextStepNumber)
  if (stepNumber == null) return null

  const nextStep = steps.find((step) => parseStepNumber(step.number) === stepNumber)
  return {
    stepNumber,
    stepLabel: `${strings.step} ${stepNumber}`,
    title: stepActionLabel(nextStep, strings),
    actionLabel: nextStep?.status === 'InProgress' ? strings.resume(stepNumber) : strings.start(stepNumber),
    to: `/roadmap/steps/${stepNumber}`,
  }
}
