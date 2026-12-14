import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { RoadmapResponse } from '../src/lib/queries.ts'
import { ERROR_LINE, LINES, LOADING_LINE, type Stage } from '../src/components/piko/pikoCompanion.ts'

let server: ViteDevServer
let Panel: typeof import('../src/features/assessment/MyBusinessRouteProgress.tsx').MyBusinessRouteProgress
let Page: typeof import('../src/features/assessment/MyBusinessPage.tsx').MyBusinessPage
let Auth: typeof import('../src/app/AuthProvider.tsx').AuthProvider

before(async () => {
  // supabase.ts throws at import without these; the page test never calls Supabase
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  Panel = (await server.ssrLoadModule('/src/features/assessment/MyBusinessRouteProgress.tsx')).MyBusinessRouteProgress
  Page = (await server.ssrLoadModule('/src/features/assessment/MyBusinessPage.tsx')).MyBusinessPage
  Auth = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthProvider
})
after(async () => { await server?.close() })

const roadmap: RoadmapResponse = {
  roadmapId: 'test-roadmap', createdAt: '2026-10-28T00:00:00Z',
  businessType: 'Sole Proprietorship', categoryName: 'Retail', cityName: 'Pasig', registrationStatus: 'Planning',
  completedSteps: 1, progressPercent: 33, nextStepNumber: 2,
  steps: ['Register business name', 'Apply for a business permit with a long name', 'Register for taxes'].map((name, i) => ({
    number: i + 1, stepId: `step-${i + 1}`, name, agency: 'Agency', conditionNote: null,
    requirementCount: 1, preparedCount: 0, status: i === 0 ? 'Completed' : 'NotStarted',
  })),
}

// The bubble line is picked at random, so check it against the whole stage pool.
function bubble(html: string) {
  return html.match(/<p class="bg-cream[^"]*">([^<]*)<\/p>/)?.[1].replace(/&#x27;/g, "'")
}
function said(stage: Stage, p: { done: number; total: number; allDone: boolean; step: string }) {
  return LINES[stage].map((l) => l.say({ ...p, left: p.total - p.done }))
}

function render(data: RoadmapResponse | null | undefined, isPending = false, isError = false, isFetching = false) {
  return renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(Panel, { roadmap: data, status: 'Registration in progress', isPending, isError, isFetching, onRetry: () => {} }),
  ))
}

test('progress uses API values, accessible counts, and the next step name and destination', () => {
  const html = render(roadmap)
  assert.match(html, />33% complete<\/p>/)
  assert.match(html, /role="progressbar" aria-label="Steps done" aria-valuemin="0" aria-valuemax="3" aria-valuenow="1" aria-valuetext="1 of 3 steps done"/)
  assert.match(html, />1\/3<\/p>/)
  assert.match(html, /href="\/roadmap\/steps\/2"/)
  assert.match(html, /Next: Step 2<\/span>Apply for a business permit with a long name/)
  assert.doesNotMatch(html, /You&#x27;re here/)
})

test('next step lookup accepts numeric strings from the API', () => {
  const html = render({ ...roadmap, completedSteps: '1', progressPercent: '33', nextStepNumber: '2' })
  assert.match(html, /Next: Step 2<\/span>Apply for a business permit with a long name/)
  const stringSteps = roadmap.steps.map(step => ({ ...step, number: String(step.number) }))
  assert.match(render({ ...roadmap, steps: stringSteps }), /Next: Step 2<\/span>Apply for a business permit with a long name/)
})

test('the completed route no longer prompts the owner to prepare for another step', () => {
  const html = render({ ...roadmap, completedSteps: 3, progressPercent: 100, nextStepNumber: null })
  assert.ok(said('complete', { done: 3, total: 3, allDone: true, step: '' }).includes(bubble(html)!), bubble(html))
  assert.match(html, /data-cue="celebrate"/)
  assert.doesNotMatch(html, /View requirements/)
})

test('Piko reacts and speaks for the stage, with the real count and next step', () => {
  const step = (i: number) => roadmap.steps[i].name
  const cases: [Stage, Partial<RoadmapResponse>, string, string][] = [
    ['notStarted', { completedSteps: 0, nextStepNumber: 1 }, 'curious', step(0)],
    ['near', { completedSteps: 2, nextStepNumber: 3 }, 'hop', step(2)],
  ]
  for (const [stage, change, cue, next] of cases) {
    const html = render({ ...roadmap, ...change })
    assert.match(html, new RegExp(`data-cue="${cue}"`))
    assert.ok(said(stage, { done: Number(change.completedSteps), total: 3, allDone: false, step: next }).includes(bubble(html)!), bubble(html))
  }
  const early = render({ ...roadmap, steps: [...roadmap.steps, ...roadmap.steps].map((s, i) => ({ ...s, number: i + 1 })) })
  assert.match(early, /data-cue="encourage"/)
  const mid = render({ ...roadmap, completedSteps: 3, nextStepNumber: 4, steps: [...roadmap.steps, ...roadmap.steps].map((s, i) => ({ ...s, number: i + 1 })) })
  assert.match(mid, /data-cue="nod"/)
})

test('the bubble row reserves two lines, so the line change after loading does not move the panel', () => {
  assert.match(render(undefined, true), /<div class="my-5 flex min-h-16 items-center/)
})

test('zero completed steps still show progress and the first step', () => {
  const html = render({ ...roadmap, completedSteps: 0, progressPercent: 0, nextStepNumber: 1 })
  assert.match(html, />0% complete<\/p>/)
  assert.match(html, /0 of 3 steps done/)
  assert.match(html, /href="\/roadmap\/steps\/1"/)
})

test('all done shows full progress, roadmap link, and completed destination', () => {
  const html = render({ ...roadmap, completedSteps: 3, progressPercent: 100, nextStepNumber: null })
  assert.match(html, />100% complete<\/p>/)
  assert.match(html, /All steps done/)
  assert.match(html, /href="\/roadmap"/)
  assert.match(html, /See my roadmap/)
  assert.equal((html.match(/lucide-check/g) ?? []).length, 2)
  assert.doesNotMatch(html, /\/roadmap\/steps\/null/)
})

test('absent or empty roadmaps retain the roadmap link and do not mark Biz done', () => {
  for (const data of [null, { ...roadmap, steps: [], nextStepNumber: null }]) {
    const html = render(data)
    assert.match(html, /href="\/roadmap"/)
    assert.match(html, /Your roadmap/)
    assert.doesNotMatch(html, /role="progressbar"|All 0 steps done/)
    assert.equal((html.match(/lucide-check/g) ?? []).length, 1)
  }
})

test('initial loading and errors stay inside the panel and retain other route stops', () => {
  const loading = render(undefined, true)
  assert.match(loading, /role="status"[^>]*>Loading your progress…/)
  assert.equal(bubble(loading), LOADING_LINE)
  assert.doesNotMatch(loading, /data-cue=/)
  assert.match(loading, /Profile saved/)
  assert.match(loading, /Your destination/)
  assert.doesNotMatch(loading, /href="\/roadmap"|role="progressbar"/)
  const error = render(undefined, false, true)
  assert.match(error, /role="alert"[^>]*>We couldn&#x27;t load your progress/)
  assert.equal(bubble(error), ERROR_LINE)
  assert.doesNotMatch(error, /data-cue=/)
  assert.match(error, /<button type="button"[^>]*>Try again<\/button>/)
  assert.match(error, /Profile saved/)
})

test('cached progress survives background refresh and refresh failure', () => {
  const html = render(roadmap, false, true)
  assert.match(html, />33% complete<\/p>/)
  assert.match(html, /href="\/roadmap\/steps\/2"/)
  assert.match(html, /role="alert"[^>]*>We couldn&#x27;t refresh your progress/)
  assert.match(html, /Try again/)
  assert.doesNotMatch(render(roadmap), /Loading your progress|Try again/)
  assert.match(render(null, false, true), /Your roadmap/)
})

test('unknown next step falls back to the roadmap link without marking Biz done', () => {
  const html = render({ ...roadmap, nextStepNumber: 7 })
  assert.match(html, />33% complete<\/p>/)
  assert.match(html, /1 of 3 steps done/)
  assert.match(html, /href="\/roadmap"/)
  assert.match(html, /See my roadmap/)
  assert.doesNotMatch(html, /\/roadmap\/steps\/7|Next: Step|All 3 steps done/)
  assert.equal((html.match(/lucide-check/g) ?? []).length, 1)
})

test('retry is disabled and relabelled while a failed query refetches', () => {
  const html = render(roadmap, false, true, true)
  assert.match(html, /<button type="button" disabled=""[^>]*>Trying again…<\/button>/)
  assert.match(html, /min-h-11/)
  assert.match(render(roadmap, false, true, false), /<button type="button"(?![^>]*disabled)[^>]*>Try again<\/button>/)
})

test('MyBusinessPage passes cached roadmap data to the panel', () => {
  const client = new QueryClient()
  client.setQueryData(['business-profile'], {
    id: 'bp-1', businessName: 'Test Store', businessType: 'Sole Proprietorship', categoryId: 'cat-1', categoryName: 'Retail',
    cityId: 'city-1', cityName: 'Pasig', registrationStatus: 'Planning', createdAt: '2026-10-28T00:00:00Z',
  })
  client.setQueryData(['roadmap'], roadmap)
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(Auth, null, createElement(MemoryRouter, null, createElement(Page)))))
  assert.match(html, />33% complete<\/p>/)
  assert.match(html, /Next: Step 2<\/span>Apply for a business permit with a long name/)
  assert.match(html, /data-cue="encourage"/)
  assert.match(html, /href="\/assessment"/)
  assert.match(html, /View requirements/)
  assert.match(html, /<details[^>]*>[\s\S]*Registration details[\s\S]*href="\/roadmap"/)
  assert.doesNotMatch(html, /Loading your progress/)
  assert.match(html, /<h2[^>]*>Registration in progress<\/h2>/)
  assert.doesNotMatch(html, /<h2[^>]*>Planning<\/h2>/)
})

test('MyBusinessPage Registration Status reflects roadmap progress instead of stale Planning', () => {
  function renderMyBusiness(
    registrationStatus: 'Planning' | 'Started',
    roadmapData: RoadmapResponse | null | undefined,
  ) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(['business-profile'], {
      id: 'bp-1', businessName: 'Test Store', businessType: 'Sole Proprietorship', categoryId: 'cat-1', categoryName: 'Retail',
      cityId: 'city-1', cityName: 'Pasig', registrationStatus, createdAt: '2026-10-28T00:00:00Z',
    })
    if (roadmapData !== undefined) client.setQueryData(['roadmap'], roadmapData)
    return renderToStaticMarkup(createElement(QueryClientProvider, { client },
      createElement(Auth, null, createElement(MemoryRouter, null, createElement(Page)))))
  }

  const allDoneRoadmap: RoadmapResponse = {
    ...roadmap,
    completedSteps: 3,
    progressPercent: 100,
    nextStepNumber: null,
    steps: roadmap.steps.map((s) => ({ ...s, status: 'Completed' })),
  }
  const allDoneHtml = renderMyBusiness('Planning', allDoneRoadmap)
  assert.match(allDoneHtml, /<h2[^>]*>All steps done<\/h2>/)
  assert.doesNotMatch(allDoneHtml, /<h2[^>]*>Planning<\/h2>/)

  const notStartedRoadmap: RoadmapResponse = {
    ...roadmap,
    completedSteps: 0,
    progressPercent: 0,
    nextStepNumber: 1,
    steps: roadmap.steps.map((s) => ({ ...s, status: 'NotStarted', preparedCount: 0 })),
  }
  assert.match(renderMyBusiness('Planning', notStartedRoadmap), /<h2[^>]*>Registration not started<\/h2>/)
  assert.match(renderMyBusiness('Started', notStartedRoadmap), /<h2[^>]*>Registration in progress<\/h2>/)

  const docCheckedRoadmap: RoadmapResponse = {
    ...notStartedRoadmap,
    steps: notStartedRoadmap.steps.map((s, i) => (i === 0 ? { ...s, status: 'InProgress', preparedCount: 1 } : s)),
  }
  assert.match(renderMyBusiness('Planning', docCheckedRoadmap), /<h2[^>]*>Registration in progress<\/h2>/)

  // While roadmap is loading, do not flash stale Planning
  assert.match(renderMyBusiness('Planning', undefined), /<h2[^>]*>Registration progress<\/h2>/)
})
