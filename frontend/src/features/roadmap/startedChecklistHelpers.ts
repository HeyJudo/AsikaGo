import type { RoadmapResponse } from '@/lib/queries'

type RoadmapStep = RoadmapResponse['steps'][number]

export const STARTED_CHECKLIST_DISMISSED_PREFIX = 'asikago:started-checklist-dismissed:'

export type HaveGroup = 'registration' | 'city' | 'bir'

export type HaveOption = {
  key: string
  group: HaveGroup
  label: string
  hint: string
  stepNumbers: number[]
  // Documents a user must already hold to have this one. Only a regular Pasig business permit has any.
  requires: string[]
}

export const HAVE_GROUP_LABELS: Record<HaveGroup, string> = {
  registration: 'Business registration',
  city: 'Pasig City',
  bir: 'BIR',
}

const DTI = '44444444-4444-4444-4444-00000000001a'
const SEC = '44444444-4444-4444-4444-00000000001b'
const BARANGAY = '44444444-4444-4444-4444-000000000002'
const COC = '44444444-4444-4444-4444-000000000003'

// Steps 5 to 9 happen inside one City Hall process that ends with the permit (Pasig BPLD Citizen's Charter 2025).
const PERMIT_STEP_IDS = new Set([5, 6, 7, 8, 9].map((n) => `44444444-4444-4444-4444-00000000000${n}`))

// What each document is called and how to recognise it (S7-UX-12, D38). BIR stands alone: BIR Form 1901
// (October 2025) does not ask for a business permit or barangay clearance. A regular business permit needs
// DTI/SEC, the barangay clearance and the CoC; DTI is not needed for a barangay clearance (sari-sari Special Permit).
const DOCUMENTS: Record<string, { group: HaveGroup; label: string; hint: string }> = {
  [DTI]: {
    group: 'registration',
    label: 'DTI business name certificate',
    hint: 'From DTI, titled "Certificate of Business Name Registration", with a BN number.',
  },
  [SEC]: {
    group: 'registration',
    label: 'SEC certificate of registration',
    hint: 'From SEC, a Certificate of Incorporation, or of Recording for partnerships.',
  },
  [BARANGAY]: {
    group: 'city',
    label: 'Barangay business clearance',
    hint: 'From your barangay hall, signed by the barangay captain.',
  },
  [COC]: {
    group: 'city',
    label: 'Certificate of Conformance',
    hint: 'From Pasig CPDO Zoning. Says your business is allowed at your address.',
  },
  '44444444-4444-4444-4444-000000000004': {
    group: 'city',
    label: 'Fire Safety Inspection Certificate for Occupancy',
    hint: 'From BFP, marked "For Occupancy". Only for newly built or renovated places.',
  },
  '44444444-4444-4444-4444-00000000010a': {
    group: 'bir',
    label: 'BIR Certificate of Registration',
    hint: 'BIR Form 2303, with your TIN and RDO code. A TIN alone doesn\'t count.',
  },
  '44444444-4444-4444-4444-00000000010b': {
    group: 'bir',
    label: 'BIR Certificate of Registration',
    hint: 'BIR Form 2303, with your TIN and RDO code. A TIN alone doesn\'t count.',
  },
}

const GROUP_ORDER: HaveGroup[] = ['registration', 'city', 'bir']

export function buildHaveOptions(
  steps: readonly Pick<RoadmapStep, 'number' | 'stepId' | 'name'>[],
  year: number,
): HaveOption[] {
  const options: HaveOption[] = []
  let permit: HaveOption | null = null
  for (const step of steps) {
    const id = step.stepId.toLowerCase()
    const num = Number(step.number)
    if (PERMIT_STEP_IDS.has(id)) {
      if (!permit) {
        permit = {
          key: 'permit',
          group: 'city',
          label: `Pasig business permit for ${year}`,
          hint: "From City Hall, with a business plate and sticker. The sari-sari Special Permit doesn't count.",
          stepNumbers: [],
          requires: [],
        }
        options.push(permit)
      }
      permit.stepNumbers.push(num)
      continue
    }
    const doc = DOCUMENTS[id]
    options.push({
      key: id,
      group: doc?.group ?? 'city',
      label: doc?.label ?? step.name,
      hint: doc?.hint ?? '',
      stepNumbers: [num],
      requires: [],
    })
  }
  if (permit) {
    permit.requires = options.filter((o) => [DTI, SEC, BARANGAY, COC].includes(o.key)).map((o) => o.key)
  }
  return options.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
}

// `implied` holds documents ticked for the user because a business permit needs them, so unticking the
// permit can take back exactly those and nothing the user ticked.
export type HaveState = { selected: ReadonlySet<string>; implied: ReadonlySet<string> }

export const EMPTY_HAVE: HaveState = { selected: new Set(), implied: new Set() }

export function toggleHave(state: HaveState, options: readonly HaveOption[], key: string): HaveState {
  const selected = new Set(state.selected)
  const implied = new Set(state.implied)
  const option = options.find((o) => o.key === key)
  if (selected.has(key)) {
    selected.delete(key)
    implied.delete(key)
    for (const req of option?.requires ?? []) {
      if (implied.delete(req)) selected.delete(req)
    }
  } else {
    selected.add(key)
    for (const req of option?.requires ?? []) {
      if (!selected.has(req)) {
        selected.add(req)
        implied.add(req)
      }
    }
  }
  return { selected, implied }
}

export function haveStepNumbers(options: readonly HaveOption[], selected: ReadonlySet<string>): number[] {
  return options
    .filter((o) => selected.has(o.key))
    .flatMap((o) => o.stepNumbers)
    .sort((a, b) => a - b)
}

export function firstMissingStep<T extends Pick<RoadmapStep, 'number' | 'status'>>(
  steps: readonly T[],
  doneNumbers: readonly number[],
): T | null {
  const done = new Set(doneNumbers)
  return steps.find((s) => s.status !== 'Completed' && !done.has(Number(s.number))) ?? null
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
