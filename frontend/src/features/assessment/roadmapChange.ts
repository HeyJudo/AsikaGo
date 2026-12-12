import type { AssessmentOptions, BusinessProfile } from '@/lib/queries'

export interface RoadmapChangeNotice {
  title: string
  summary: string
  points: readonly string[]
}

export function describeRoadmapChange(
  profile: Pick<BusinessProfile, 'businessType' | 'categoryId' | 'categoryName'> | null | undefined,
  next: { businessType: string; categoryId: string },
  categories: AssessmentOptions['categories'],
): RoadmapChangeNotice | null {
  if (!profile) return null

  const typeChanged = profile.businessType !== next.businessType
  const categoryChanged = profile.categoryId !== next.categoryId
  if (!typeChanged && !categoryChanged) return null

  const nextCategoryName = categories.find((c) => c.id === next.categoryId)?.name ?? 'your new category'

  let summary: string
  if (typeChanged && categoryChanged) {
    summary = `Changing your business type and category will update your roadmap for a ${next.businessType} (${nextCategoryName}) business.`
  } else if (typeChanged) {
    summary = `Changing your business type from ${profile.businessType} to ${next.businessType} will update your roadmap.`
  } else {
    summary = `Changing your category from ${profile.categoryName} to ${nextCategoryName} will update your roadmap.`
  }

  return {
    title: 'Update your roadmap?',
    summary,
    points: [
      'Steps in both roadmaps keep their done status.',
      'Document checks on removed steps are hidden.',
      'Any new steps start as not started.',
    ],
  }
}
