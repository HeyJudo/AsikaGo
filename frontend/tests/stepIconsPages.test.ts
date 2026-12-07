import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let mods: Record<string, any>

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const load = (p: string) => server.ssrLoadModule(p)
  const stepMod = await load('/src/features/roadmap/StepDetailPage.tsx')
  mods = {
    AuthContext: (await load('/src/app/AuthProvider.tsx')).AuthContext,
    Roadmap: (await load('/src/features/roadmap/RoadmapPage.tsx')).RoadmapPage,
    Step: stepMod.StepDetailPage,
    Documents: (await load('/src/features/progress/DocumentsPage.tsx')).DocumentsPage,
    onMarkDone: stepMod.onMarkDone,
  }
})

after(async () => {
  await server?.close()
})

const STEP_1_ID = '44444444-4444-4444-4444-00000000001a'
const STEP_2_ID = '44444444-4444-4444-4444-000000000002'
const STEP_3_ID = '44444444-4444-4444-4444-000000000003'

function client() {
  const c = new QueryClient()
  c.setQueryData(['roadmap'], {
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
      {
        number: 1,
        stepId: STEP_1_ID,
        name: 'DTI Business Name Registration',
        agency: 'DTI',
        conditionNote: null,
        requirementCount: 2,
        preparedCount: 2,
        status: 'Completed',
      },
      {
        number: 2,
        stepId: STEP_2_ID,
        name: 'Barangay Business Clearance',
        agency: 'Barangay hall',
        conditionNote: null,
        requirementCount: 2,
        preparedCount: 0,
        status: 'NotStarted',
      },
      {
        number: 3,
        stepId: STEP_3_ID,
        name: 'Certificate of Conformance',
        agency: 'Pasig City CPDO',
        conditionNote: 'Only if outside a mall.',
        requirementCount: 1,
        preparedCount: 0,
        status: 'NotStarted',
      },
    ],
  })
  c.setQueryData(['roadmap-step', 1], {
    number: 1,
    totalSteps: 3,
    stepId: STEP_1_ID,
    name: 'DTI Business Name Registration',
    agency: 'DTI',
    description: 'Register your business name.',
    actions: ['Apply online'],
    conditionNote: 'Only if you use a business name.',
    previousNumber: null,
    nextNumber: 2,
    status: 'Completed',
    completedAt: '2026-12-07T00:00:00Z',
    requirements: [
      { id: 'req-1', name: 'Valid government ID', description: null, appliesTo: null, source: null, isPrepared: true },
    ],
    offices: [],
  })
  c.setQueryData(['roadmap-documents'], {
    totalCount: 2,
    preparedCount: 1,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'Completed',
        requirements: [
          { id: 'req-1', name: 'Valid government ID', description: null, appliesTo: null, source: null, isPrepared: true },
        ],
      },
    ],
  })
  return c
}

function render(path: string, element: ReactNode, queryClient = client()) {
  const user = { id: 'u-1', is_anonymous: false }
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(
        mods.AuthContext.Provider,
        { value: { session: { user }, user, loading: false } },
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(Routes, null, createElement(Route, { path: '*', element })),
        ),
      ),
    ),
  )
}

test('roadmap step card shows a hidden agency icon', () => {
  const html = render('/roadmap', createElement(mods.Roadmap))
  const listMatch = html.match(/<ol[\s\S]*?<\/ol>/)
  assert.ok(listMatch, 'expected ordered list of steps')
  const items = listMatch[0].match(/<li[\s\S]*?<\/li>/g) ?? []
  assert.equal(items.length, 3)

  // First step card has DTI Store agency icon (aria-hidden) beside unchanged step name
  assert.match(items[0], /DTI Business Name Registration/)
  assert.match(items[0], /<svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>[\s\S]*?DTI Business Name Registration/)
  // Done badge uses Jiggicons saved
  assert.match(items[0], /data-jiggicon="saved"[\s\S]*?Done/)
  // Conditional step uses status icon for mayNotApply
  assert.match(items[2], /stroke-width="1\.5"[\s\S]*?Only if outside a mall\./)
})

test('next step is marked', () => {
  const html = render('/roadmap', createElement(mods.Roadmap))
  const listMatch = html.match(/<ol[\s\S]*?<\/ol>/)
  assert.ok(listMatch, 'expected ordered list of steps')
  const items = listMatch[0].match(/<li[\s\S]*?<\/li>/g) ?? []
  assert.equal(items.length, 3)

  assert.doesNotMatch(items[0], />Next</)
  assert.match(items[1], />Next</)
  assert.doesNotMatch(items[2], />Next</)
})

test('step header shows agency icon', () => {
  const stepEl = createElement(
    Routes,
    null,
    createElement(Route, { path: 'roadmap/steps/:number', element: createElement(mods.Step) }),
  )
  const html = render('/roadmap/steps/1', stepEl)
  assert.match(
    html,
    /<svg[^>]*stroke-width="1\.5"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>[\s\S]*?<h1[^>]*>DTI Business Name Registration<\/h1>/,
  )
  // Done badge and done box use Jiggicons saved
  assert.match(html, /data-jiggicon="saved"/)
})

test('mark as not done does not buzz', () => {
  assert.equal(typeof mods.onMarkDone, 'function', 'StepDetailPage must export onMarkDone')

  const callsFalse: string[] = []
  mods.onMarkDone(false, {
    play: () => callsFalse.push('play'),
    buzz: () => callsFalse.push('buzz'),
    update: (v: boolean) => callsFalse.push(`update:${v}`),
  })
  assert.deepEqual(callsFalse, ['update:false'])

  const callsTrue: string[] = []
  mods.onMarkDone(true, {
    play: () => callsTrue.push('play'),
    buzz: () => callsTrue.push('buzz'),
    update: (v: boolean) => callsTrue.push(`update:${v}`),
  })
  assert.deepEqual(callsTrue, ['play', 'buzz', 'update:true'])
})

test('documents page uses consistent status icons for done, next, and may not apply', () => {
  const c = client()
  c.setQueryData(['roadmap-documents'], {
    totalCount: 3,
    preparedCount: 1,
    steps: [
      {
        number: 1,
        name: 'DTI Business Name Registration',
        status: 'Completed',
        requirements: [
          { id: 'req-1', name: 'Valid government ID', description: null, appliesTo: null, source: null, isPrepared: true },
        ],
      },
      {
        number: 2,
        name: 'Barangay Business Clearance',
        status: 'NotStarted',
        requirements: [
          { id: 'req-2', name: 'Lease contract', description: null, appliesTo: null, source: null, isPrepared: false },
          { id: 'req-3', name: 'If your business is a pet shop: BAI registration', description: null, appliesTo: null, source: null, isPrepared: false },
        ],
      },
    ],
  })
  const html = render('/roadmap/documents', createElement(mods.Documents), c)
  assert.doesNotMatch(html, /lucide-triangle-alert/)
  assert.match(
    html,
    /<svg[^>]*stroke-width="1\.5"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg><span>\+1 only for some businesses<\/span>/,
  )
  assert.match(html, /<svg[^>]*stroke-width="1\.5"[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>Next<\/h2>/)
  assert.match(html, /Done<\/h2>[\s\S]*?data-jiggicon="saved"/)
})
