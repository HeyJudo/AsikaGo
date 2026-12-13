import type { RoadmapResponse } from '@/lib/queries'

type RoadmapStep = RoadmapResponse['steps'][number]

export const STARTED_CHECKLIST_DISMISSED_PREFIX = 'asikago:started-checklist-dismissed:'

// Plain-English result names for each Pasig knowledge-base step (S7-UX-12, D38).
// Unknown step ids fall back to step.name so future seed additions still render cleanly.
export const STEP_RESULT_LABELS: Record<string, string> = {
  '44444444-4444-4444-4444-00000000001a': 'DTI business name certificate',
  '44444444-4444-4444-4444-00000000001b': 'SEC certificate of registration',
  '44444444-4444-4444-4444-000000000002': 'Barangay business clearance',
  '44444444-4444-4444-4444-000000000003': 'Certificate of Conformance',
  '44444444-4444-4444-4444-000000000004': 'Fire Safety Inspection Certificate for Occupancy',
  '44444444-4444-4444-4444-000000000005': 'Validated business application form',
  '44444444-4444-4444-4444-000000000006': 'Tax Order of Payment',
  '44444444-4444-4444-4444-000000000007': 'Official Receipt for city taxes and fees',
  '44444444-4444-4444-4444-000000000008': 'Health, Environment, and Fire permits',
  '44444444-4444-4444-4444-000000000009': 'Business permit and sticker',
  '44444444-4444-4444-4444-00000000010a': 'BIR Certificate of Registration',
  '44444444-4444-4444-4444-00000000010b': 'BIR Certificate of Registration',
}

export function stepResultLabel(step: Pick<RoadmapStep, 'stepId' | 'name'>): string {
  return STEP_RESULT_LABELS[step.stepId.toLowerCase()] ?? step.name
}

export function startedChecklistDismissedKey(roadmapId: string): string {
  return `${STARTED_CHECKLIST_DISMISSED_PREFIX}${roadmapId}`
}

function defaultStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null
  } catch {
    return null
  }
}

export function isStartedChecklistDismissed(
  roadmapId: string,
  storage: Pick<Storage, 'getItem'> | null | undefined = defaultStorage(),
): boolean {
  if (!roadmapId || !storage) return false
  try {
    return storage.getItem(startedChecklistDismissedKey(roadmapId)) === '1'
  } catch {
    return false
  }
}

export function dismissStartedChecklist(
  roadmapId: string,
  storage: Pick<Storage, 'setItem'> | null | undefined = defaultStorage(),
): void {
  if (!roadmapId || !storage) return
  try {
    storage.setItem(startedChecklistDismissedKey(roadmapId), '1')
  } catch {
    // Ignore storage errors (private browsing or quota limits); React state still hides it this session.
  }
}

export function shouldShowStartedChecklist(
  roadmap: Pick<RoadmapResponse, 'registrationStatus' | 'completedSteps' | 'steps'>,
  dismissed: boolean,
): boolean {
  if (dismissed || roadmap.registrationStatus !== 'Started' || roadmap.steps.length === 0) {
    return false
  }
  return Number(roadmap.completedSteps) === 0 && roadmap.steps.every((step) => step.status !== 'Completed')
}

// Same sums as RoadmapEndpoints.BuildRoadmapResponse (D17, D18): marks only the chosen steps Completed,
// leaves document counts untouched, and points nextStepNumber to the first step not Completed.
export function applyCompletedSteps(
  roadmap: RoadmapResponse,
  stepNumbers: readonly number[],
): RoadmapResponse {
  if (stepNumbers.length === 0) return roadmap
  const doneSet = new Set(stepNumbers.map(Number))
  const steps = roadmap.steps.map((step) =>
    doneSet.has(Number(step.number)) ? { ...step, status: 'Completed' as const } : step,
  )
  const completedSteps = steps.filter((step) => step.status === 'Completed').length
  return {
    ...roadmap,
    steps,
    completedSteps,
    progressPercent: steps.length ? Math.floor((completedSteps * 100) / steps.length) : 0,
    nextStepNumber: steps.find((step) => step.status !== 'Completed')?.number ?? null,
  }
}
