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
