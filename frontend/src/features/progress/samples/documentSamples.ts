export type SampleKind = 'id' | 'dti' | 'cedula' | 'clearance' | 'address'

export type SampleView = 'illustration' | 'checklist'

const KIND_BY_NAME: Record<string, SampleKind> = {
  'One valid government ID': 'id',
  'Valid government ID': 'id',
  'DTI Certificate of Business Name Registration': 'dti',
  'DTI or SEC certificate': 'dti',
  'Copy of your DTI or SEC registration': 'dti',
  'Barangay Business Clearance': 'clearance',
  'Barangay clearance': 'clearance',
  'Proof of business location': 'address',
  'Proof of business address': 'address',
  'Contract of lease or land title': 'address',
  'Lease agreement': 'address',
}

const CEDULA_PREFIX = 'Application form, Tax Order of Payment, and cedula'

export function sampleKindFor(requirementName: string): SampleKind | null {
  if (requirementName.startsWith(CEDULA_PREFIX)) return 'cedula'
  return KIND_BY_NAME[requirementName] ?? null
}

export function sampleViewFor(kind: SampleKind): SampleView {
  return kind === 'clearance' || kind === 'address' ? 'checklist' : 'illustration'
}
