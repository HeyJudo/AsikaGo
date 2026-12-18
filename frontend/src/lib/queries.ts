import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/app/AuthProvider'
import { computeDocumentsSummary } from '@/features/progress/documentHelpers'
import { applyCompletedSteps } from '@/features/roadmap/startedChecklistHelpers'
import { ApiError, apiFetch } from '@/lib/api'
import type { components } from '@/lib/api-types'

export type Me = components['schemas']['MeResponse']
export type BusinessProfile = components['schemas']['BusinessProfileResponse']
export type RoadmapResponse = components['schemas']['RoadmapResponse']

export type StepDetail = components['schemas']['StepDetailResponse']
export type Requirement = components['schemas']['RequirementResponse']
type RequirementUpdate = { requirementId: string; isPrepared: boolean }
export type Documents = components['schemas']['DocumentsResponse']
export type AssessmentOptions = components['schemas']['AssessmentOptionsResponse']

export function useAssessmentOptions() {
  return useQuery<AssessmentOptions>({
    queryKey: ['assessment', 'options'],
    queryFn: () => apiFetch<AssessmentOptions>('/api/assessment/options'),
    staleTime: Infinity, // seed data, so the early fetch in SignedInRedirect is reused, not repeated
  })
}

// GET /api/me also creates the profiles row that business_profiles references.
export function useMe() {
  const { user } = useAuth()
  return useQuery<Me>({
    queryKey: ['me', user?.id],
    queryFn: () => apiFetch<Me>('/api/me'),
    enabled: !!user,
  })
}

export function useBusinessProfile() {
  return useQuery<BusinessProfile | null>({
    queryKey: ['business-profile'],
    queryFn: async () => {
      try {
        return await apiFetch<BusinessProfile>('/api/business-profile')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null
        throw err
      }
    },
    retry: (failCount, err) => {
      if (err instanceof ApiError && err.status === 404) return false
      return failCount < 3
    },
  })
}

// D41: null goes back to the category artwork.
export function useSaveLogo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (logoPreset: string | null) =>
      apiFetch<BusinessProfile>('/api/business-profile/logo', { method: 'PUT', body: JSON.stringify({ logoPreset }) }),
    onSuccess: (profile) => queryClient.setQueryData(['business-profile'], profile),
  })
}

export function useRoadmapStep(number: number) {
  const pending = useMutationState({
    filters: { mutationKey: ['prepare-requirement', number], status: 'pending' },
    select: (mutation) => mutation.state.variables as RequirementUpdate,
  })
  const query = useQuery<StepDetail | null>({
    queryKey: ['roadmap-step', number],
    queryFn: async () => {
      try {
        return await apiFetch<StepDetail>(`/api/roadmap/steps/${number}`)
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null
        throw err
      }
    },
    enabled: !isNaN(number) && number > 0,
    retry: (failCount, err) => {
      if (err instanceof ApiError && err.status === 404) return false
      return failCount < 3
    },
  })

  if (!query.data || pending.length === 0) return query

  // Keep pending choices visible even when another save or background refresh returns.
  const requirements = query.data.requirements.map((requirement) => {
    const update = pending.findLast((item) => item.requirementId === requirement.id)
    return update ? { ...requirement, isPrepared: update.isPrepared } : requirement
  })
  const status: StepDetail['status'] = query.data.status === 'Completed' ? 'Completed'
    : requirements.some((item) => item.isPrepared) ? 'InProgress' : 'NotStarted'
  return {
    ...query,
    data: {
      ...query.data,
      requirements,
      status,
    },
  }
}

export function saveRequirementPrepared(requirementId: string, isPrepared: boolean, options?: Pick<RequestInit, 'headers' | 'signal'>) {
  return apiFetch<void>(`/api/roadmap/requirements/${encodeURIComponent(requirementId)}`, {
    method: 'PUT', body: JSON.stringify({ isPrepared }), ...options,
  })
}

export function useUpdateRequirement(stepNumber: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['prepare-requirement', stepNumber],
    mutationFn: ({ requirementId, isPrepared }: RequirementUpdate) =>
      saveRequirementPrepared(requirementId, isPrepared),
    onSuccess: async (_, { requirementId, isPrepared }) => {
      await queryClient.cancelQueries({ queryKey: ['roadmap-step', stepNumber] })
      // Retain a confirmed save even if the following refresh fails.
      queryClient.setQueryData<StepDetail | null>(['roadmap-step', stepNumber], (step) => {
        if (!step) return step
        const requirements = step.requirements.map((item) =>
          item.id === requirementId ? withPrepared(item, isPrepared) : item)
        return {
          ...step,
          requirements,
          status: step.status === 'Completed' ? 'Completed'
            : requirements.some((item) => item.isPrepared) ? 'InProgress' : 'NotStarted',
        }
      })
    },
    onSettled: async (_, error) => {
      const refresh = Promise.all([
        queryClient.invalidateQueries({ queryKey: ['roadmap'] }),
        queryClient.invalidateQueries({ queryKey: ['roadmap-step', stepNumber] }),
        queryClient.invalidateQueries({ queryKey: ['roadmap-documents'] }),
      ])
      // A failed save must roll back immediately, without waiting for a GET.
      if (!error) await refresh
    },
  })
}

export function useUpdateStepStatus(stepNumber: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (completed: boolean) =>
      apiFetch<void>(`/api/roadmap/steps/${stepNumber}/status`, {
        method: 'PUT',
        body: JSON.stringify({ completed }),
      }),
    onSuccess: (_, completed) => {
      // The roadmap may not refetch until its page mounts; keep its statuses right so the
      // celebration can tell when the last step is done.
      const prepared = queryClient.getQueryData<StepDetail | null>(['roadmap-step', stepNumber])?.requirements.some((r) => r.isPrepared)
      queryClient.setQueryData<RoadmapResponse | null>(['roadmap'], (roadmap) => {
        if (!roadmap) return roadmap
        const steps = roadmap.steps.map((s) => Number(s.number) !== stepNumber ? s
          : { ...s, status: completed ? 'Completed' as const : prepared ? 'InProgress' as const : 'NotStarted' as const })
        // Same sums as RoadmapEndpoints.BuildRoadmapResponse.
        const done = steps.filter((s) => s.status === 'Completed').length
        return {
          ...roadmap,
          steps,
          completedSteps: done,
          progressPercent: steps.length ? Math.floor((done * 100) / steps.length) : 0,
          nextStepNumber: steps.find((s) => s.status !== 'Completed')?.number ?? null,
        }
      })
      void queryClient.invalidateQueries({ queryKey: ['roadmap'] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-step', stepNumber] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-documents'] })
    },
  })
}

export type MarkStepsDoneResult = { succeeded: number[]; failed: number[] }

// Marks multiple steps done via the existing step status endpoint without touching documents (D17, D38).
export function useMarkStepsDone() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (stepNumbers: number[]): Promise<MarkStepsDoneResult> => {
      const unique = [...new Set(stepNumbers)].sort((a, b) => a - b)
      const succeeded: number[] = []
      const failed: number[] = []
      for (const stepNumber of unique) {
        try {
          await apiFetch<void>(`/api/roadmap/steps/${stepNumber}/status`, {
            method: 'PUT',
            body: JSON.stringify({ completed: true }),
          })
          succeeded.push(stepNumber)
        } catch {
          failed.push(stepNumber)
        }
      }
      return { succeeded, failed }
    },
    onSuccess: ({ succeeded }) => {
      if (succeeded.length === 0) return
      queryClient.setQueryData<RoadmapResponse | null>(['roadmap'], (roadmap) =>
        roadmap ? applyCompletedSteps(roadmap, succeeded) : roadmap,
      )
      void queryClient.invalidateQueries({ queryKey: ['roadmap'] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-step'] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-documents'] })
    },
  })
}

export function useDocuments() {
  return useQuery<Documents | null>({
    queryKey: ['roadmap-documents'],
    queryFn: async () => {
      try {
        return await apiFetch<Documents>('/api/roadmap/documents')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null
        throw err
      }
    },
    retry: (failCount, err) => {
      if (err instanceof ApiError && err.status === 404) return false
      return failCount < 3
    },
  })
}

// isPrepared is per requirement, so a document asked for in two steps changes in both.
// Undoing by id (not a snapshot) keeps other rows' ticks made while this save was in flight.
function updateRequirement(docs: Documents, requirementId: string, change: (r: Requirement) => Requirement): Documents {
  const steps = docs.steps.map((s) => ({
    ...s,
    requirements: s.requirements.map((r) => (r.id === requirementId ? change(r) : r)),
  }))
  const summary = computeDocumentsSummary(steps)
  return { ...docs, steps, preparedCount: summary.ready, totalCount: summary.total }
}

// Same rules as the API: a checked document applies (D35).
const withPrepared = (r: Requirement, isPrepared: boolean): Requirement =>
  ({ ...r, isPrepared, notApplicableReason: isPrepared ? null : r.notApplicableReason })
const withNotApplicable = (r: Requirement, reason: string | null): Requirement =>
  ({ ...r, notApplicableReason: reason, isPrepared: reason === null ? r.isPrepared : false })

export function setPrepared(docs: Documents, requirementId: string, isPrepared: boolean): Documents {
  return updateRequirement(docs, requirementId, (r) => withPrepared(r, isPrepared))
}

export function setNotApplicable(docs: Documents, requirementId: string, reason: string | null): Documents {
  return updateRequirement(docs, requirementId, (r) => withNotApplicable(r, reason))
}

// D35. No optimistic update: the row moves to "Doesn't apply" once the API confirms.
export function useSetNotApplicable(requirementId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (reason: string | null) =>
      apiFetch<void>(`/api/roadmap/requirements/${requirementId}/not-applicable`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: async (_, reason) => {
      await queryClient.cancelQueries({ queryKey: ['roadmap-documents'] })
      await queryClient.cancelQueries({ queryKey: ['roadmap-step'] })
      queryClient.setQueryData<Documents | null>(['roadmap-documents'], (docs) =>
        docs ? setNotApplicable(docs, requirementId, reason) : docs)
      queryClient.setQueriesData<StepDetail | null>({ queryKey: ['roadmap-step'] }, (step) => step && {
        ...step,
        requirements: step.requirements.map((r) => (r.id === requirementId ? withNotApplicable(r, reason) : r)),
      })
    },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['roadmap'] }),
      queryClient.invalidateQueries({ queryKey: ['roadmap-step'] }),
      queryClient.invalidateQueries({ queryKey: ['roadmap-documents'] }),
    ]),
  })
}

export function useSetRequirementPrepared(requirementId: string) {
  const queryClient = useQueryClient()
  const update = (isPrepared: boolean) =>
    queryClient.setQueryData<Documents | null>(['roadmap-documents'], (docs) =>
      docs ? setPrepared(docs, requirementId, isPrepared) : docs,
    )
  return useMutation({
    mutationKey: ['set-requirement-prepared'],
    mutationFn: (isPrepared: boolean) =>
      saveRequirementPrepared(requirementId, isPrepared),
    onMutate: async (isPrepared) => {
      await queryClient.cancelQueries({ queryKey: ['roadmap-documents'] })
      update(isPrepared)
    },
    onError: (_err, isPrepared) => update(!isPrepared),
    onSettled: () => {
      // Refetch only after the last tick in flight (this one still counts), or the box flickers back.
      // ponytail: two PUTs for one document can still reach the server out of order. Serialize per id if that shows up.
      if (queryClient.isMutating({ mutationKey: ['set-requirement-prepared'] }) > 1) return
      void queryClient.invalidateQueries({ queryKey: ['roadmap'] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-step'] })
      void queryClient.invalidateQueries({ queryKey: ['roadmap-documents'] })
    },
  })
}

export function useRoadmap() {
  return useQuery<RoadmapResponse | null>({
    queryKey: ['roadmap'],
    queryFn: async () => {
      try {
        return await apiFetch<RoadmapResponse>('/api/roadmap')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null
        throw err
      }
    },
    retry: (failCount, err) => {
      if (err instanceof ApiError && err.status === 404) return false
      return failCount < 3
    },
  })
}
