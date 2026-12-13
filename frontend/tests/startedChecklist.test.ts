import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { RoadmapResponse } from '../src/lib/queries.ts'

let server: ViteDevServer
let helpers: typeof import('../src/features/roadmap/startedChecklistHelpers.ts')
let queries: typeof import('../src/lib/queries.ts')
let AuthContext: typeof import('../src/app/AuthProvider.tsx').AuthContext
let RoadmapPage: typeof import('../src/features/roadmap/RoadmapPage.tsx').RoadmapPage

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  helpers = (await server.ssrLoadModule('/src/features/roadmap/startedChecklistHelpers.ts')) as typeof helpers
  queries = (await server.ssrLoadModule('/src/lib/queries.ts')) as typeof queries
  AuthContext = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthContext
  RoadmapPage = (await server.ssrLoadModule('/src/features/roadmap/RoadmapPage.tsx')).RoadmapPage
})

after(async () => {
  await server?.close()
})

function makeRoadmap(overrides: Partial<RoadmapResponse> = {}): RoadmapResponse {
  const steps: RoadmapResponse['steps'] = overrides.steps ?? [
    {
      number: 1,
      stepId: '44444444-4444-4444-4444-00000000001a',
      name: 'DTI Business Name Registration',
      agency: 'DTI (Department of Trade and Industry)',
      conditionNote: null,
      requirementCount: 5,
      preparedCount: 0,
      status: 'NotStarted',
    },
    {
      number: 2,
      stepId: '44444444-4444-4444-4444-000000000002',
      name: 'Barangay Business Clearance',
      agency: 'Barangay hall of your business address',
      conditionNote: null,
      requirementCount: 6,
      preparedCount: 0,
      status: 'NotStarted',
    },
    {
      number: 3,
      stepId: '44444444-4444-4444-4444-000000000003',
      name: 'Certificate of Conformance',
      agency: 'Pasig City CPDO',
      conditionNote: 'If your business is inside a mall or in the Ortigas Center, ask CPDO if you still need this.',
      requirementCount: 8,
      preparedCount: 0,
      status: 'NotStarted',
    },
  ]
  const completedSteps = steps.filter((s) => s.status === 'Completed').length
  const progressPercent = steps.length ? Math.floor((completedSteps * 100) / steps.length) : 0
  const nextStepNumber = steps.find((s) => s.status !== 'Completed')?.number ?? null
  return {
    roadmapId: 'roadmap-1',
    createdAt: '2026-12-13T00:00:00Z',
    businessType: 'Sole Proprietorship',
    categoryName: 'Retail',
    cityName: 'Pasig',
    registrationStatus: 'Started',
    steps,
    completedSteps,
    progressPercent,
    nextStepNumber,
    ...overrides,
  }
}

function renderRoadmap(roadmap: RoadmapResponse) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap'], roadmap)
  const user = { id: 'u-1', is_anonymous: true } as never
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(
        AuthContext.Provider,
        { value: { session: { user } as never, user, loading: false } },
        createElement(MemoryRouter, { initialEntries: ['/roadmap'] }, createElement(RoadmapPage)),
      ),
    ),
  )
}

function seedStep(number: number, id: string, name: string, conditionNote: string | null = null): RoadmapResponse['steps'][number] {
  return {
    number,
    stepId: id,
    name,
    agency: 'Agency',
    conditionNote,
    requirementCount: 1,
    preparedCount: 0,
    status: 'NotStarted',
  }
}

// The retail sole-proprietor roadmap: DTI, barangay, CoC, FSIC, steps 5 to 9 at City Hall, BIR.
const RETAIL_STEPS: RoadmapResponse['steps'] = [
  seedStep(1, '44444444-4444-4444-4444-00000000001a', 'DTI Business Name Registration'),
  seedStep(2, '44444444-4444-4444-4444-000000000002', 'Barangay Business Clearance'),
  seedStep(3, '44444444-4444-4444-4444-000000000003', 'Certificate of Conformance', 'Mall or Ortigas: ask CPDO'),
  seedStep(4, '44444444-4444-4444-4444-000000000004', 'Fire Safety Inspection', 'Only if newly built'),
  seedStep(5, '44444444-4444-4444-4444-000000000005', 'Business Permit Application'),
  seedStep(6, '44444444-4444-4444-4444-000000000006', 'Assessment'),
  seedStep(7, '44444444-4444-4444-4444-000000000007', 'Payment'),
  seedStep(8, '44444444-4444-4444-4444-000000000008', 'Regulatory Clearances'),
  seedStep(9, '44444444-4444-4444-4444-000000000009', 'Business Permit Release'),
  seedStep(10, '44444444-4444-4444-4444-00000000010a', 'BIR Registration'),
]

test('buildHaveOptions lists 6 documents in 3 groups, with the business permit covering steps 5 to 9', () => {
  const options = helpers.buildHaveOptions(RETAIL_STEPS, 2026)
  assert.deepEqual(
    options.map((o) => [o.group, o.label, o.stepNumbers]),
    [
      ['registration', 'DTI business name certificate', [1]],
      ['city', 'Barangay business clearance', [2]],
      ['city', 'Certificate of Conformance', [3]],
      ['city', 'Fire Safety Inspection Certificate for Occupancy', [4]],
      ['city', 'Pasig business permit for 2026', [5, 6, 7, 8, 9]],
      ['bir', 'BIR Certificate of Registration', [10]],
    ],
  )
  assert.ok(options.every((o) => o.hint.length > 0), 'every known document has a hint')
  const permit = options.find((o) => o.key === 'permit')!
  assert.deepEqual(
    permit.requires,
    ['44444444-4444-4444-4444-00000000001a', '44444444-4444-4444-4444-000000000002', '44444444-4444-4444-4444-000000000003'],
    'a regular Pasig business permit needs DTI, the barangay clearance and the CoC',
  )
  const others = options.filter((o) => o.key !== 'permit')
  assert.ok(others.every((o) => o.requires.length === 0), 'BIR and barangay clearance stand alone')
})

test('buildHaveOptions uses SEC for partnerships, skips steps not in the roadmap, and falls back to the step name', () => {
  const steps = [
    seedStep(1, '44444444-4444-4444-4444-00000000001B', 'SEC Registration'),
    seedStep(2, '44444444-4444-4444-4444-000000000009', 'Business Permit Release'),
    seedStep(3, '00000000-0000-0000-0000-000000000000', 'Custom Permit'),
  ]
  const options = helpers.buildHaveOptions(steps, 2026)
  assert.deepEqual(
    options.map((o) => [o.label, o.stepNumbers]),
    [
      ['SEC certificate of registration', [1]],
      ['Pasig business permit for 2026', [2]],
      ['Custom Permit', [3]],
    ],
  )
  assert.deepEqual(options[1].requires, ['44444444-4444-4444-4444-00000000001b'])
})

test('toggleHave ticks a business permit\'s prerequisites visibly, and unticking the permit removes only those', () => {
  const options = helpers.buildHaveOptions(RETAIL_STEPS, 2026)
  const dti = '44444444-4444-4444-4444-00000000001a'
  const barangay = '44444444-4444-4444-4444-000000000002'
  const coc = '44444444-4444-4444-4444-000000000003'
  const bir = '44444444-4444-4444-4444-00000000010a'

  let state = helpers.toggleHave(helpers.EMPTY_HAVE, options, barangay)
  state = helpers.toggleHave(state, options, 'permit')
  assert.deepEqual([...state.selected].sort(), [barangay, coc, dti, 'permit'].sort())
  assert.deepEqual([...state.implied].sort(), [coc, dti].sort(), 'barangay was ticked by the user, not implied')

  // The user can untick an implied document (a sari-sari owner without DTI).
  state = helpers.toggleHave(state, options, dti)
  assert.equal(state.selected.has(dti), false)
  assert.equal(state.implied.has(dti), false)

  state = helpers.toggleHave(state, options, bir)
  state = helpers.toggleHave(state, options, 'permit')
  assert.deepEqual([...state.selected].sort(), [barangay, bir].sort())
  assert.equal(state.implied.size, 0)

  assert.deepEqual(helpers.haveStepNumbers(options, state.selected), [2, 10])
})

test('firstMissingStep previews where the user will start', () => {
  assert.equal(helpers.firstMissingStep(RETAIL_STEPS, [1, 10])?.number, 2)
  assert.equal(helpers.firstMissingStep(RETAIL_STEPS, [2])?.number, 1)
  assert.equal(helpers.firstMissingStep(RETAIL_STEPS, RETAIL_STEPS.map((s) => Number(s.number))), null)
})

test('shouldShowStartedChecklist shows only for Started users with zero completed steps and not dismissed', () => {
  const freshStarted = makeRoadmap({ registrationStatus: 'Started' })
  assert.equal(helpers.shouldShowStartedChecklist(freshStarted, false), true)
  assert.equal(helpers.shouldShowStartedChecklist(freshStarted, true), false)

  const planning = makeRoadmap({ registrationStatus: 'Planning' })
  assert.equal(helpers.shouldShowStartedChecklist(planning, false), false)

  const oneDone = makeRoadmap({
    registrationStatus: 'Started',
    steps: freshStarted.steps.map((s, i) => (i === 0 ? { ...s, status: 'Completed' } : s)),
  })
  assert.equal(helpers.shouldShowStartedChecklist(oneDone, false), false)

  const empty = makeRoadmap({ registrationStatus: 'Started', steps: [] })
  assert.equal(helpers.shouldShowStartedChecklist(empty, false), false)
})

test('dismissed state is stored per roadmap id and tolerates missing or failing storage', () => {
  const map = new Map<string, string>()
  const memoryStorage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
  assert.equal(helpers.isStartedChecklistDismissed('rm-1', memoryStorage), false)
  helpers.dismissStartedChecklist('rm-1', memoryStorage)
  assert.equal(helpers.isStartedChecklistDismissed('rm-1', memoryStorage), true)
  assert.equal(helpers.isStartedChecklistDismissed('rm-2', memoryStorage), false)

  const throwingStorage = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
  }
  assert.equal(helpers.isStartedChecklistDismissed('rm-1', throwingStorage), false)
  assert.doesNotThrow(() => helpers.dismissStartedChecklist('rm-1', throwingStorage))
  assert.equal(helpers.isStartedChecklistDismissed('rm-1', null), false)
})

test('applyCompletedSteps marks chosen steps done, points Next to the first missing step, and leaves documents untouched (D17)', () => {
  const base = makeRoadmap()
  const afterStep1 = helpers.applyCompletedSteps(base, [1])
  assert.equal(afterStep1.completedSteps, 1)
  assert.equal(afterStep1.progressPercent, 33)
  assert.equal(afterStep1.nextStepNumber, 2)
  assert.equal(afterStep1.steps[0].status, 'Completed')
  assert.equal(afterStep1.steps[0].preparedCount, 0)
  assert.equal(afterStep1.steps[1].status, 'NotStarted')

  const afterOutOfOrder = helpers.applyCompletedSteps(base, [1, 3])
  assert.equal(afterOutOfOrder.completedSteps, 2)
  assert.equal(afterOutOfOrder.progressPercent, 66)
  assert.equal(afterOutOfOrder.nextStepNumber, 2)

  const afterAll = helpers.applyCompletedSteps(base, [1, 2, 3])
  assert.equal(afterAll.completedSteps, 3)
  assert.equal(afterAll.progressPercent, 100)
  assert.equal(afterAll.nextStepNumber, null)
})

test('useMarkStepsDone calls PUT /api/roadmap/steps/{number}/status only, updates cache, and reports partial failures', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap'], makeRoadmap())

  const calls: { url: string; method?: string; body?: string }[] = []
  const realFetch = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, method: init?.method, body: typeof init?.body === 'string' ? init.body : undefined })
    if (url.endsWith('/api/roadmap/steps/2/status')) {
      return new Response(null, { status: 500 })
    }
    return new Response(null, { status: 204 })
  }) as typeof fetch

  try {
    let save!: (stepNumbers: number[]) => Promise<{ succeeded: number[]; failed: number[] }>
    function Probe() {
      save = queries.useMarkStepsDone().mutateAsync
      return null
    }
    renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Probe)))

    const result = await save([1, 2])
    assert.deepEqual(result, { succeeded: [1], failed: [2] })

    const statusCalls = calls.filter((c) => c.url.includes('/api/roadmap/steps/'))
    assert.equal(statusCalls.length, 2)
    assert.ok(statusCalls.every((c) => c.method === 'PUT' && c.body === JSON.stringify({ completed: true })))
    assert.ok(
      calls.every((c) => !c.url.includes('/requirements/')),
      'marking steps done must not touch document requirements (D17)',
    )

    const updated = client.getQueryData<RoadmapResponse>(['roadmap'])!
    assert.equal(updated.completedSteps, 1)
    assert.equal(updated.nextStepNumber, 2)
    assert.equal(updated.steps[0].status, 'Completed')
    assert.equal(updated.steps[0].preparedCount, 0)
  } finally {
    globalThis.fetch = realFetch
  }
})

test('RoadmapPage renders the Started checklist for Started users with zero done steps, and keeps Planning unchanged', () => {
  const startedHtml = renderRoadmap(makeRoadmap({ registrationStatus: 'Started' }))
  assert.match(startedHtml, /Which of these do you already have\?/)
  assert.match(startedHtml, /DTI business name certificate/)
  assert.match(startedHtml, /Barangay business clearance/)
  assert.match(startedHtml, /Pasig City/)
  assert.match(startedHtml, /Mark these as done/)
  assert.match(startedHtml, /None yet/)
  assert.doesNotMatch(startedHtml, /Already done some steps\? Open a step and mark it as done\./)

  const startedWithOneDone = renderRoadmap(
    makeRoadmap({
      registrationStatus: 'Started',
      steps: makeRoadmap().steps.map((s, i) => (i === 0 ? { ...s, status: 'Completed' } : s)),
    }),
  )
  assert.doesNotMatch(startedWithOneDone, /Which of these do you already have\?/)
  assert.match(startedWithOneDone, /Already done some steps\? Open a step and mark it as done\./)

  const planningHtml = renderRoadmap(makeRoadmap({ registrationStatus: 'Planning' }))
  assert.doesNotMatch(planningHtml, /Which of these do you already have\?/)
  assert.doesNotMatch(planningHtml, /Already done some steps\?/)
})
