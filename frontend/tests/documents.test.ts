import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { Documents } from '../src/lib/queries.ts'

let server: ViteDevServer
let setPrepared: typeof import('../src/lib/queries.ts').setPrepared
let helpers: typeof import('../src/features/progress/documentHelpers.ts')
let Page: typeof import('../src/features/progress/DocumentsPage.tsx').DocumentsPage
let DocumentsView: typeof import('../src/features/progress/DocumentsPage.tsx').DocumentsView
let Auth: typeof import('../src/app/AuthProvider.tsx').AuthProvider

before(async () => {
  // supabase.ts throws at import without these; these tests never call Supabase
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  setPrepared = (await server.ssrLoadModule('/src/lib/queries.ts')).setPrepared
  helpers = await server.ssrLoadModule('/src/features/progress/documentHelpers.ts')
  const pageMod = await server.ssrLoadModule('/src/features/progress/DocumentsPage.tsx')
  Page = pageMod.DocumentsPage
  DocumentsView = pageMod.DocumentsView
  Auth = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthProvider
})
after(async () => { await server?.close() })

const req = (id: string, isPrepared: boolean, appliesTo: string | null = null, name = `Document ${id}`) => ({
  id, name, description: null, appliesTo, source: null, isPrepared,
})

// Requirement "a" is asked for in both steps, like papers asked for again in Step 9.
const docs: Documents = {
  totalCount: 4,
  preparedCount: 2,
  steps: [
    { number: 1, name: 'DTI Business Name Registration', status: 'Completed', requirements: [req('a', true), req('b', false)] },
    { number: 2, name: 'Barangay Business Clearance', status: 'NotStarted', requirements: [req('c', false), req('a', true)] },
  ],
}

const prepared = (d: Documents) => d.steps.flatMap(s => s.requirements.filter(r => r.isPrepared).map(r => r.id))

test('ticking a document marks it prepared and adds it to the count', () => {
  const next = setPrepared(docs, 'b', true)
  assert.equal(next.preparedCount, 3)
  assert.deepEqual(prepared(next), ['a', 'b', 'a'])
})

test('a document asked for in two steps changes in both', () => {
  const next = setPrepared(docs, 'a', false)
  assert.equal(next.preparedCount, 0)
  assert.deepEqual(prepared(next), [])
})

test('undoing one failed tick keeps a later tick of another document', () => {
  const afterBoth = setPrepared(setPrepared(docs, 'c', true), 'b', true)
  const rolledBack = setPrepared(afterBoth, 'c', false)
  assert.equal(rolledBack.preparedCount, 3)
  assert.deepEqual(prepared(rolledBack), ['a', 'b', 'a'])
})

test('the cached response is not changed in place', () => {
  setPrepared(docs, 'b', true)
  assert.equal(docs.preparedCount, 2)
  assert.equal(docs.steps[0].requirements[1].isPrepared, false)
})

// undefined = nothing cached yet (loading), Error = the query failed
function renderPage(data: Documents | null | undefined | Error) {
  // Without retryOnMount: false, an errored query with no data mounts as pending (refetching).
  const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } })
  if (data instanceof Error) {
    client.getQueryCache().build(client, { queryKey: ['roadmap-documents'] }).setState({ status: 'error', error: data })
  } else if (data !== undefined) {
    client.setQueryData(['roadmap-documents'], data)
  }
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(Auth, null, createElement(MemoryRouter, null, createElement(Page)))))
}

test('first not-done step is open as Next, later steps are collapsed in Coming up, and done steps render one line', () => {
  const multiDocs: Documents = {
    totalCount: 10,
    preparedCount: 7,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'Completed',
        requirements: [
          req('s1-1', true, null, 'DTI certificate'),
          req('s1-2', true, null, 'Valid government ID'),
          req('s1-3', true, null, 'Application form'),
          req('s1-4', true, null, 'Tax ID'),
          req('s1-5', true, null, 'Receipt'),
        ],
      },
      {
        number: 2,
        name: 'Barangay Clearance',
        status: 'InProgress',
        requirements: [
          req('s2-1', true, null, 'DTI copy'),
          req('s2-2', false, null, 'Insurance policy (CGL)'),
          req('s2-3', false, null, 'Renovation clearance'),
          req('s2-4', false, null, 'If your business is a pet shop: BAI registration'),
        ],
      },
      {
        number: 3,
        name: 'Fire Safety',
        status: 'NotStarted',
        requirements: [
          req('s3-1', false, null, 'Floor plan'),
        ],
      },
    ],
  }

  const html = renderPage(multiDocs)
  assert.match(html, /<h1[^>]*>All documents<\/h1>/)
  // D28 count: 5 + 3 + 1 = 9 standard docs (pet shop unchecked excluded), 6 ready
  assert.match(html, /role="progressbar" aria-label="Documents ready" aria-valuemin="0" aria-valuemax="9" aria-valuenow="6" aria-valuetext="6 of 9 documents ready"/)
  // A progressbar's children are presentational, so it must hold only the fill or screen readers drop the note.
  assert.match(html, /role="progressbar"[^>]*><div[^>]*><\/div><\/div>/)
  assert.match(html, /6 of 9 ready/)
  assert.match(html, /66%/)
  assert.match(html, /\+1 only for some businesses/)

  // Next card is Step 2: missing docs shown directly, ready docs folded, some-businesses folded
  assert.match(html, /Next<\/h2>[\s\S]*Barangay Clearance[\s\S]*2 missing[\s\S]*1 of 3 ready/)
  assert.match(html, /Insurance policy \(CGL\)/)
  assert.match(html, /Renovation clearance/)
  assert.doesNotMatch(html, /DTI copy/)
  assert.match(html, /Ready \(1\)/)
  assert.match(html, /Only for some businesses \(1\)/)
  assert.doesNotMatch(html, /BAI registration/)
  assert.match(html, /href="\/roadmap\/steps\/2"[^>]*>Open step 2/)

  // Coming up is Step 3, collapsed by default (Floor plan not rendered until tapped)
  assert.match(html, /Coming up<\/h2>[\s\S]*Fire Safety[\s\S]*1 missing/)
  assert.doesNotMatch(html, /Floor plan/)

  // Done is Step 1, collapsed to one line with accessible label
  assert.match(html, /Done<\/h2>[\s\S]*Step 1, DTI Business Name Registration, done, 5 of 5 ready/)
  assert.doesNotMatch(html, /DTI certificate/)
  assert.match(html, /href="\/roadmap"/)
})

test('D28 counts exclude unchecked some-businesses docs and include checked ones', () => {
  const stepReqs = [
    req('1', true, null, 'Valid ID'),
    req('2', false, null, 'Lease contract'),
    req('3', false, null, 'If your business is a pet shop: BAI registration'),
    req('4', true, null, 'If your business is a travel agency: DOT accreditation'),
  ]
  const stepCounts = helpers.computeStepDocumentCounts(stepReqs)
  assert.deepEqual(stepCounts, {
    ready: 2,
    total: 3,
    missing: 1,
    uncheckedSomeBusinesses: 1,
    notApplicable: 0,
  })

  const summary = helpers.computeDocumentsSummary([
    { number: 1, name: 'Step 1', status: 'NotStarted', requirements: stepReqs },
  ])
  assert.deepEqual(summary, {
    ready: 2,
    total: 3,
    percent: 66,
    uncheckedSomeBusinesses: 1,
  })
})

test('a step with nothing missing shows its ready docs directly with no Ready fold', () => {
  const allReadyInNext: Documents = {
    totalCount: 2,
    preparedCount: 2,
    steps: [
      {
        number: 1,
        name: 'DTI Registration',
        status: 'InProgress',
        requirements: [
          req('a', true, null, 'Valid ID'),
          req('b', true, null, 'Business name form'),
        ],
      },
    ],
  }

  const html = renderPage(allReadyInNext)
  assert.match(html, /Valid ID/)
  assert.match(html, /Business name form/)
  assert.doesNotMatch(html, /Ready \(2\)/)
  assert.doesNotMatch(html, /only for some businesses/)
})

test('when every step is done, there is no Next card and Done rows sit under the summary', () => {
  const allDone: Documents = {
    totalCount: 2,
    preparedCount: 2,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'Completed',
        requirements: [req('a', true, null, 'Valid ID'), req('b', true, null, 'Form')],
      },
    ],
  }

  const html = renderPage(allDone)
  assert.match(html, /2 of 2 ready/)
  assert.match(html, /100%/)
  assert.doesNotMatch(html, /Next<\/h2>/)
  assert.doesNotMatch(html, /Coming up<\/h2>/)
  assert.match(html, /Done<\/h2>[\s\S]*Step 1, DTI Business Name Registration, done, 2 of 2 ready/)
})

test('missing docs render before ready docs inside an open step', () => {
  const html = renderPage({
    totalCount: 3,
    preparedCount: 1,
    steps: [
      {
        number: 1,
        name: 'DTI Registration',
        status: 'InProgress',
        requirements: [
          req('ready-first', true, null, 'Already Ready Doc'),
          req('missing-second', false, null, 'Still Missing Doc'),
        ],
      },
    ],
  })

  // Missing doc is visible above the Ready fold
  assert.match(html, /Still Missing Doc[\s\S]*Ready \(1\)/)
  assert.doesNotMatch(html, /Already Ready Doc/)
})

test('fresher docs move a newly completed step to Done and a newly prepared doc to Ready, while local toggles stay pinned', () => {
  const staleDocs: Documents = {
    totalCount: 4,
    preparedCount: 0,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'NotStarted',
        requirements: [req('s1-1', false, null, 'Valid ID'), req('s1-2', false, null, 'DTI form')],
      },
      {
        number: 2,
        name: 'Barangay Clearance',
        status: 'NotStarted',
        requirements: [req('s2-1', false, null, 'Lease contract'), req('s2-2', false, null, 'Sketch')],
      },
    ],
  }

  const freshDocs: Documents = {
    totalCount: 4,
    preparedCount: 3,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'Completed',
        requirements: [req('s1-1', true, null, 'Valid ID'), req('s1-2', true, null, 'DTI form')],
      },
      {
        number: 2,
        name: 'Barangay Clearance',
        status: 'InProgress',
        requirements: [req('s2-1', true, null, 'Lease contract'), req('s2-2', false, null, 'Sketch')],
      },
    ],
  }

  // Grouping derives directly from current docs.steps (never frozen on first render)
  const staleGroups = helpers.groupDocumentSteps(staleDocs.steps)
  assert.equal(staleGroups.nextStep?.number, 1)
  assert.equal(staleGroups.doneSteps.length, 0)

  const freshGroups = helpers.groupDocumentSteps(freshDocs.steps)
  assert.equal(freshGroups.nextStep?.number, 2)
  assert.deepEqual(freshGroups.doneSteps.map((s) => s.number), [1])

  // Ready split derives from live data when nothing was toggled locally
  const freshSplit = helpers.splitStepStandardDocs(freshDocs.steps[1].requirements, {})
  assert.deepEqual(freshSplit.directDocs.map((r) => r.id), ['s2-2'])
  assert.deepEqual(freshSplit.foldedReadyDocs.map((r) => r.id), ['s2-1'])

  // When a doc is toggled locally on this visit, only that doc stays pinned in its slot
  const locallyPinned = helpers.splitStepStandardDocs(freshDocs.steps[1].requirements, { 's2-1': 'missing' })
  assert.deepEqual(locallyPinned.directDocs.map((r) => r.id), ['s2-1', 's2-2'])
  assert.deepEqual(locallyPinned.foldedReadyDocs, [])

  // Rendering DocumentsView with stale then fresher docs moves Step 1 to Done and Lease contract into Ready (1)
  const renderView = (data: Documents) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return renderToStaticMarkup(
      createElement(QueryClientProvider, { client },
        createElement(Auth, null,
          createElement(MemoryRouter, null, createElement(DocumentsView, { docs: data })),
        ),
      ),
    )
  }

  const staleHtml = renderView(staleDocs)
  assert.match(staleHtml, /Next<\/h2>[\s\S]*DTI Business Name Registration/)
  assert.doesNotMatch(staleHtml, /Done<\/h2>/)

  const freshHtml = renderView(freshDocs)
  assert.match(freshHtml, /Next<\/h2>[\s\S]*Barangay Clearance[\s\S]*Sketch[\s\S]*Ready \(1\)/)
  assert.doesNotMatch(freshHtml, /Lease contract/)
  assert.match(freshHtml, /Done<\/h2>[\s\S]*Step 1, DTI Business Name Registration, done, 2 of 2 ready/)
})

test('shared source renders under the step heading before the document rows', () => {
  const sharedSource = { name: 'DTI BNRS Portal', url: 'https://bnrs.dti.gov.ph', dateVerified: '2026-10-01' }
  const html = renderPage({
    totalCount: 2,
    preparedCount: 0,
    steps: [
      {
        number: 1,
        name: 'DTI Registration',
        status: 'NotStarted',
        requirements: [
          { ...req('a', false, null, 'Valid government ID'), source: sharedSource },
          { ...req('b', false, null, 'Proposed business names'), source: sharedSource },
        ],
      },
    ],
  })

  assert.match(html, /DTI Registration[\s\S]*Source: DTI BNRS Portal[\s\S]*Valid government ID/)
})

test('counts sent as strings render the same', () => {
  const html = renderPage({ ...docs, totalCount: '4', preparedCount: '2', steps: docs.steps.map(s => ({ ...s, number: String(s.number) })) })
  assert.match(html, /aria-valuetext="2 of 4 documents ready"/)
  assert.match(html, /href="\/roadmap\/steps\/2"[^>]*>Open step 2/)
})

test('a roadmap with no documents shows the empty state', () => {
  const html = renderPage({ totalCount: 0, preparedCount: 0, steps: [] })
  assert.match(html, /Nothing to bring yet\./)
  assert.match(html, /href="\/roadmap"[^>]*>Back to my roadmap/)
  assert.doesNotMatch(html, /role="progressbar"/)
})

test('a roadmap with only unchecked some-businesses docs still renders DocumentsView instead of empty state', () => {
  const html = renderPage({
    totalCount: 0,
    preparedCount: 0,
    steps: [
      {
        number: 1,
        name: 'Special Permit',
        status: 'NotStarted',
        requirements: [req('lob-1', false, null, 'If your business is a pet shop: BAI registration')],
      },
    ],
  })
  assert.doesNotMatch(html, /Nothing to bring yet\./)
  assert.match(html, /0 of 0 ready/)
  assert.match(html, /\+1 only for some businesses/)
})

test('setPrepared updates both preparedCount and totalCount per D28 when toggling a some-businesses doc', () => {
  const conditionalDocs: Documents = {
    totalCount: 1,
    preparedCount: 0,
    steps: [
      {
        number: 5,
        name: 'Business Application',
        status: 'NotStarted',
        requirements: [
          req('std-1', false, null, 'Valid government ID'),
          req('lob-1', false, null, 'If your business is a pet shop: BAI registration'),
        ],
      },
    ],
  }
  const checked = setPrepared(conditionalDocs, 'lob-1', true)
  assert.equal(checked.preparedCount, 1)
  assert.equal(checked.totalCount, 2)

  const unchecked = setPrepared(checked, 'lob-1', false)
  assert.equal(unchecked.preparedCount, 0)
  assert.equal(unchecked.totalCount, 1)
})

test('no business profile sends the user to the questions', () => {
  const html = renderPage(null)
  assert.match(html, /Answer a few questions first/)
  assert.match(html, /href="\/assessment"/)
})

test('loading and error use the shared page states', () => {
  assert.match(renderPage(undefined), /Finding your documents…/)
  assert.match(renderPage(new Error('offline')), /Something went wrong\./)
})

async function loadRoadmapModule() {
  return server.ssrLoadModule('/src/features/roadmap/RoadmapPage.tsx') as Promise<
    typeof import('../src/features/roadmap/RoadmapPage.tsx')
  >
}

async function renderRoadmap(overrides: Record<string, unknown> = {}) {
  const { RoadmapPage } = await loadRoadmapModule()
  const client = new QueryClient()
  client.setQueryData(['roadmap'], {
    roadmapId: 'r-1',
    createdAt: '2026-10-28T00:00:00Z',
    businessType: 'Sole Proprietorship',
    categoryName: 'Retail',
    cityName: 'Pasig',
    registrationStatus: 'Planning',
    completedSteps: 1,
    progressPercent: 33,
    nextStepNumber: 2,
    steps: [
      { number: 1, stepId: 'step-1', name: 'DTI Business Name', agency: 'DTI', conditionNote: null, requirementCount: 2, preparedCount: 1, status: 'Completed' },
      { number: 2, stepId: 'step-2', name: 'Barangay Clearance', agency: 'Barangay', conditionNote: null, requirementCount: 3, preparedCount: 1, status: 'InProgress' },
      { number: 3, stepId: 'step-3', name: 'Mayor Permit', agency: 'Pasig City', conditionNote: null, requirementCount: 4, preparedCount: 0, status: 'NotStarted' },
    ],
    ...overrides,
  })
  return renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(Auth, null, createElement(MemoryRouter, null, createElement(RoadmapPage)))))
}

test('the roadmap shows remaining items for only the next step below the button, followed by a separate View all documents link', async () => {
  const html = await renderRoadmap()

  // Derived only from Step 2 (3 - 1 = 2), not summed across all 3 steps (2 of 9)
  assert.match(
    html,
    /href="\/roadmap\/steps\/2"[\s\S]*?<p[^>]*>2 items left for this step<\/p><a[^>]*href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents[\s\S]*?<\/a>/,
  )
  // Only the action row needs to stay stacked across breakpoints.
  const row = html.slice(html.indexOf('role="progressbar"')).split('</section>')[1]
  const classes = row.match(/^<div class="([^"]+)"/)?.[1] ?? ''
  assert.match(classes, /\bflex-col\b/)
  assert.doesNotMatch(classes, /\bflex-row\b/)
  // Old summed copy and approval-implying wording are gone
  assert.doesNotMatch(html, /See all documents to bring/)
  assert.doesNotMatch(html, /2 of 9 ready/)
  assert.doesNotMatch(html, /approved/i)
})

test('roadmap step item count handles numeric strings, singular, and zero remaining', async () => {
  const singularHtml = await renderRoadmap({
    nextStepNumber: '2',
    steps: [
      { number: '1', stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: '5', preparedCount: '0', status: 'Completed' },
      { number: '2', stepId: 'step-2', name: 'Step 2', agency: 'Agency', conditionNote: null, requirementCount: '3', preparedCount: '2', status: 'InProgress' },
    ],
  })
  assert.match(singularHtml, /<p[^>]*>1 item left for this step<\/p>/)
  assert.match(singularHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const pluralStringsHtml = await renderRoadmap({
    nextStepNumber: '2',
    steps: [
      { number: '2', stepId: 'step-2', name: 'Step 2', agency: 'Agency', conditionNote: null, requirementCount: '4', preparedCount: '2', status: 'InProgress' },
    ],
  })
  assert.match(pluralStringsHtml, /<p[^>]*>2 items left for this step<\/p>/)

  const zeroLeftHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: '2', preparedCount: '2', status: 'InProgress' },
    ],
  })
  assert.match(zeroLeftHtml, /<p[^>]*>No items left for this step<\/p>/)
  assert.match(zeroLeftHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  // Regression: preparedCount exceeding requirementCount clamps to zero, never negative
  const overPreparedHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 2, preparedCount: 3, status: 'InProgress' },
    ],
  })
  assert.match(overPreparedHtml, /<p[^>]*>No items left for this step<\/p>/)
})

test('roadmap omits step item count and keeps View all documents link when step has no requirements, no next step, or missing data', async () => {
  const noRequirementsHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 0, preparedCount: 0, status: 'NotStarted' },
    ],
  })
  assert.doesNotMatch(noRequirementsHtml, /items? left for this step/i)
  assert.match(noRequirementsHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const allDoneHtml = await renderRoadmap({
    completedSteps: 1,
    progressPercent: 100,
    nextStepNumber: null,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 2, preparedCount: 1, status: 'Completed' },
    ],
  })
  assert.doesNotMatch(allDoneHtml, /items? left for this step/i)
  assert.match(allDoneHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const unmatchedNextHtml = await renderRoadmap({
    nextStepNumber: 9,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 2, preparedCount: 0, status: 'NotStarted' },
    ],
  })
  assert.doesNotMatch(unmatchedNextHtml, /items? left for this step/i)
  assert.match(unmatchedNextHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const missingCountsHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: '', preparedCount: undefined, status: 'NotStarted' },
    ],
  })
  assert.doesNotMatch(missingCountsHtml, /items? left for this step/i)
  assert.match(missingCountsHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const blankNextHtml = await renderRoadmap({
    nextStepNumber: '   ',
    steps: [],
  })
  assert.doesNotMatch(blankNextHtml, /items? left for this step/i)
  assert.match(blankNextHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const nonNumericRequirementHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 'abc', preparedCount: 0, status: 'NotStarted' },
    ],
  })
  assert.doesNotMatch(nonNumericRequirementHtml, /items? left for this step/i)
  assert.match(nonNumericRequirementHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)

  const negativePreparedHtml = await renderRoadmap({
    nextStepNumber: 1,
    steps: [
      { number: 1, stepId: 'step-1', name: 'Step 1', agency: 'Agency', conditionNote: null, requirementCount: 2, preparedCount: -1, status: 'NotStarted' },
    ],
  })
  assert.doesNotMatch(negativePreparedHtml, /items? left for this step/i)
  assert.match(negativePreparedHtml, /href="\/roadmap\/documents"[^>]*>[\s\S]*?View all documents/)
})

test('quick ticks refetch only after the last save, so the box does not flicker back', async () => {
  const { useSetRequirementPrepared } = await server.ssrLoadModule('/src/lib/queries.ts')
  const client = new QueryClient()
  client.setQueryData(['roadmap-documents'], docs)
  // Network is the outer boundary: hold each PUT until the test releases it.
  const pending: Array<() => void> = []
  const realFetch = globalThis.fetch
  globalThis.fetch = (() => new Promise<Response>(r => pending.push(() => r(new Response(null, { status: 204 }))))) as typeof fetch
  try {
    let mutate!: (isPrepared: boolean) => void
    function Probe() { mutate = useSetRequirementPrepared('b').mutate; return null }
    renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Probe)))
    const flush = () => new Promise(r => setTimeout(r, 20))

    mutate(true)
    mutate(false)
    await flush()
    assert.equal(pending.length, 2)

    pending[0]()
    await flush()
    assert.equal(client.getQueryState(['roadmap-documents'])?.isInvalidated, false)

    pending[1]()
    await flush()
    assert.equal(client.getQueryState(['roadmap-documents'])?.isInvalidated, true)
    assert.equal(client.getQueryData<Documents>(['roadmap-documents'])?.steps[0].requirements[1].isPrepared, false)
  } finally {
    globalThis.fetch = realFetch
  }
})
