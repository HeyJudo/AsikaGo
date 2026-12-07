import type { Requirement } from '@/lib/queries'

export function formatCheckedDate(iso: string): string {
  const dateStr = iso.includes('T') ? iso : `${iso}T00:00:00`
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function isSomeBusinessesDoc(req: Pick<Requirement, 'name'>): boolean {
  return req.name.startsWith('If your business')
}

export function partitionDocuments<T extends Pick<Requirement, 'name'>>(
  requirements: readonly T[],
): { standard: T[]; someBusinesses: T[] } {
  const standard: T[] = []
  const someBusinesses: T[] = []
  for (const req of requirements) {
    if (isSomeBusinessesDoc(req)) {
      someBusinesses.push(req)
    } else {
      standard.push(req)
    }
  }
  return { standard, someBusinesses }
}

export function getSharedSource(
  requirements: readonly Pick<Requirement, 'source'>[],
): Requirement['source'] {
  if (requirements.length === 0) return null
  const first = requirements[0].source
  if (!first) return null
  const allMatch = requirements.every(
    (req) =>
      req.source !== null &&
      req.source.name === first.name &&
      req.source.url === first.url &&
      req.source.dateVerified === first.dateVerified,
  )
  return allMatch ? first : null
}

export interface StepDocumentCounts {
  ready: number
  total: number
  missing: number
  uncheckedSomeBusinesses: number
}

// D28: total leaves out unchecked "Only for some businesses" docs; checked ones count in both ready and total.
export function computeStepDocumentCounts(
  requirements: readonly Pick<Requirement, 'name' | 'isPrepared'>[],
): StepDocumentCounts {
  let standardTotal = 0
  let standardReady = 0
  let checkedSomeBusinesses = 0
  let uncheckedSomeBusinesses = 0

  for (const req of requirements) {
    if (isSomeBusinessesDoc(req)) {
      if (req.isPrepared) checkedSomeBusinesses += 1
      else uncheckedSomeBusinesses += 1
    } else {
      standardTotal += 1
      if (req.isPrepared) standardReady += 1
    }
  }

  const total = standardTotal + checkedSomeBusinesses
  const ready = standardReady + checkedSomeBusinesses
  const missing = standardTotal - standardReady

  return { ready, total, missing, uncheckedSomeBusinesses }
}

export interface DocumentsSummaryCounts {
  ready: number
  total: number
  percent: number
  uncheckedSomeBusinesses: number
}

export function computeDocumentsSummary(
  steps: readonly { requirements: readonly Pick<Requirement, 'name' | 'isPrepared'>[] }[],
): DocumentsSummaryCounts {
  let ready = 0
  let total = 0
  let uncheckedSomeBusinesses = 0

  for (const step of steps) {
    const counts = computeStepDocumentCounts(step.requirements)
    ready += counts.ready
    total += counts.total
    uncheckedSomeBusinesses += counts.uncheckedSomeBusinesses
  }

  const percent = total === 0 ? 0 : Math.floor((ready / total) * 100)

  return { ready, total, percent, uncheckedSomeBusinesses }
}

export type DocumentBucket = 'missing' | 'ready'

export function groupDocumentSteps<T extends { status: string }>(steps: readonly T[]): {
  nextStep: T | null
  comingUpSteps: T[]
  doneSteps: T[]
} {
  const doneSteps: T[] = []
  const remainingSteps: T[] = []

  for (const step of steps) {
    if (step.status === 'Completed') {
      doneSteps.push(step)
    } else {
      remainingSteps.push(step)
    }
  }

  return {
    nextStep: remainingSteps[0] ?? null,
    comingUpSteps: remainingSteps.slice(1),
    doneSteps,
  }
}

export function splitStepStandardDocs<T extends Pick<Requirement, 'id' | 'isPrepared'>>(
  standard: readonly T[],
  localPinnedBuckets: Readonly<Record<string, DocumentBucket>>,
): { directDocs: T[]; foldedReadyDocs: T[] } {
  const missing: T[] = []
  const ready: T[] = []

  for (const req of standard) {
    const bucket = localPinnedBuckets[req.id] ?? (req.isPrepared ? 'ready' : 'missing')
    if (bucket === 'missing') {
      missing.push(req)
    } else {
      ready.push(req)
    }
  }

  // A step with nothing missing shows the ready docs directly, no Ready fold.
  return missing.length > 0
    ? { directDocs: missing, foldedReadyDocs: ready }
    : { directDocs: ready, foldedReadyDocs: [] }
}
