// Onboarding answers live only in React state until Save, so a refresh lost them (S7-UX-07, AB#161).
// The draft is kept per tab and per user, and cleared once the profile is saved.
export interface Draft {
  values: { businessName: string; businessType: string; categoryId: string; registrationStatus: string }
  description: string
  logoPreset?: string
}

const FIELDS = ['businessName', 'businessType', 'categoryId', 'registrationStatus'] as const

export const draftKey = (userId: string) => `asikago:onboarding-draft:${userId}`

export function parseDraft(raw: string | null): Draft | null {
  try {
    const draft = JSON.parse(raw ?? '')
    if (typeof draft?.description !== 'string' || !FIELDS.every((f) => typeof draft.values?.[f] === 'string')) return null
    const values = Object.fromEntries(FIELDS.map((f) => [f, draft.values[f]])) as Draft['values']
    const logoPreset = typeof draft.logoPreset === 'string' && draft.logoPreset ? draft.logoPreset : undefined
    return logoPreset ? { values, description: draft.description, logoPreset } : { values, description: draft.description }
  } catch {
    return null
  }
}
