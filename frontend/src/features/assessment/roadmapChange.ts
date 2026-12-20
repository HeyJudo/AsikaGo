import type { AssessmentOptions, BusinessProfile } from '@/lib/queries'
import { assessmentStrings, type AssessmentStrings } from './assessmentStrings'

export interface RoadmapChangeNotice {
  title: string
  summary: string
  points: readonly string[]
}

export function describeRoadmapChange(
  profile: Pick<BusinessProfile, 'businessType' | 'categoryId' | 'categoryName'> | null | undefined,
  next: { businessType: string; categoryId: string },
  categories: AssessmentOptions['categories'],
  s: AssessmentStrings = assessmentStrings.en,
): RoadmapChangeNotice | null {
  if (!profile) return null

  const typeChanged = profile.businessType !== next.businessType
  const categoryChanged = profile.categoryId !== next.categoryId
  if (!typeChanged && !categoryChanged) return null

  const nextCategoryName = categories.find((c) => c.id === next.categoryId)?.name ?? s.roadmapChangeFallbackCategory

  let summary: string
  if (typeChanged && categoryChanged) {
    summary = s.roadmapChangeBoth(next.businessType, nextCategoryName)
  } else if (typeChanged) {
    summary = s.roadmapChangeType(profile.businessType, next.businessType)
  } else {
    summary = s.roadmapChangeCategory(profile.categoryName, nextCategoryName)
  }

  return {
    title: s.roadmapChangeTitle,
    summary,
    points: s.roadmapChangePoints,
  }
}
