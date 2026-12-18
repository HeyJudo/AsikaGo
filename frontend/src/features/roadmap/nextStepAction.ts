import type { RoadmapResponse } from '@/lib/queries'

export type RoadmapStepSummary = Pick<
  RoadmapResponse['steps'][number],
  'number' | 'stepId' | 'name'
>

export const FALLBACK_STEP_ACTION_LABEL = 'Open step guide'

export const STEP_ACTION_LABELS: Readonly<Record<string, string>> = {
  '44444444-4444-4444-4444-00000000001a': 'Register your business name',
  '44444444-4444-4444-4444-00000000001b': 'Register your company with SEC',
  '44444444-4444-4444-4444-000000000002': 'Get your barangay clearance',
  '44444444-4444-4444-4444-000000000003': 'Check Certificate of Conformance',
  '44444444-4444-4444-4444-000000000004': 'Check fire safety for occupancy',
  '44444444-4444-4444-4444-000000000005': 'Apply for your business permit',
  '44444444-4444-4444-4444-000000000006': 'Get your Tax Order of Payment',
  '44444444-4444-4444-4444-000000000007': 'Pay your local taxes and fees',
  '44444444-4444-4444-4444-000000000008': 'Get health, environment, and fire permits',
  '44444444-4444-4444-4444-000000000009': 'Claim your business permit',
  '44444444-4444-4444-4444-00000000010a': 'Register your business with BIR',
  '44444444-4444-4444-4444-00000000010b': 'Register your company with BIR',
}

export function parseStepNumber(value: number | string | null | undefined): number | null {
  if (value == null) return null
  const raw = typeof value === 'string' ? value.trim() : value
  if (raw === '') return null
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export function stepActionLabel(
  step: Pick<RoadmapStepSummary, 'stepId' | 'name'> | null | undefined,
): string {
  const id = step?.stepId?.trim().toLowerCase()
  if (id && Object.hasOwn(STEP_ACTION_LABELS, id)) {
    return STEP_ACTION_LABELS[id]
  }
  const name = step?.name?.trim()
  return name ? name : FALLBACK_STEP_ACTION_LABEL
}

export interface NextStepActionModel {
  stepNumber: number
  stepLabel: string
  actionLabel: string
  to: string
}

export function resolveNextStepAction(
  steps: readonly RoadmapStepSummary[],
  nextStepNumber: number | string | null | undefined,
): NextStepActionModel | null {
  const stepNumber = parseStepNumber(nextStepNumber)
  if (stepNumber == null) return null

  const nextStep = steps.find((step) => parseStepNumber(step.number) === stepNumber)
  return {
    stepNumber,
    stepLabel: `Step ${stepNumber}`,
    actionLabel: stepActionLabel(nextStep),
    to: `/roadmap/steps/${stepNumber}`,
  }
}
