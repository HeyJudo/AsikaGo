import type { components } from '../../lib/api-types'

export type Suggestions = components['schemas']['ExtractResponse']
export type SuggestedField = keyof Suggestions

export const EMPTY_SUGGESTIONS: Suggestions = { businessType: null, categoryId: null }

// Only options the form can display may become answers, even if the response is malformed.
export function readSuggestions(
  result: unknown,
  options: { businessTypes: string[]; categories: { id: string }[] },
): Suggestions {
  if (!result || typeof result !== 'object') return EMPTY_SUGGESTIONS
  return {
    businessType: 'businessType' in result && typeof result.businessType === 'string' && options.businessTypes.includes(result.businessType)
      ? result.businessType : null,
    categoryId: 'categoryId' in result && typeof result.categoryId === 'string' && options.categories.some((c) => c.id === result.categoryId)
      ? result.categoryId : null,
  }
}

export function applySuggestions<T extends Record<SuggestedField, string>>(
  values: T,
  suggestions: Suggestions,
  manual: Partial<Record<SuggestedField, boolean>>,
): T {
  return {
    ...values,
    businessType: manual.businessType ? values.businessType : suggestions.businessType ?? '',
    categoryId: manual.categoryId ? values.categoryId : suggestions.categoryId ?? '',
  }
}

// The suggested banner must describe what is actually selected, not just what the AI returned.
export function suggestionNotice(value: string, suggestion: string | null, attempted: boolean): 'suggested' | 'fallback' | null {
  if (suggestion) return value === suggestion ? 'suggested' : null
  return attempted && !value ? 'fallback' : null
}

// Stay on Describe when extraction succeeded with neither field identified; errors still fall back quietly (D39).
export function extractionNextAction(
  result: Suggestions,
  outcome: 'succeeded' | 'failed',
): 'stay' | 'continue' {
  if (outcome === 'succeeded' && !result.businessType && !result.categoryId) return 'stay'
  return 'continue'
}
