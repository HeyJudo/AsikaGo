import { roadmapStrings } from '../src/features/roadmap/roadmapStrings.ts'
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { RoadmapResponse } from '../src/lib/queries.ts'

const REAL_STEPS = [
  {
    stepId: '44444444-4444-4444-4444-00000000001a',
    number: 1,
    name: 'DTI Business Name Registration',
    agency: 'DTI',
    conditionNote: null,
    expectedLabel: 'Register your business name',
  },
  {
    stepId: '44444444-4444-4444-4444-00000000001b',
    number: 1,
    name: 'SEC Company Registration',
    agency: 'SEC',
    conditionNote: null,
    expectedLabel: 'Register your company with SEC',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000002',
    number: 2,
    name: 'Barangay Business Clearance',
    agency: 'Barangay hall',
    conditionNote: null,
    expectedLabel: 'Get your barangay clearance',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000003',
    number: 3,
    name: 'Certificate of Conformance',
    agency: 'Pasig City CPDO',
    conditionNote: 'If your business is inside a mall or in the Ortigas Center, ask CPDO if you still need this.',
    expectedLabel: 'Check Certificate of Conformance',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000004',
    number: 4,
    name: 'Fire Safety Inspection Certificate for Occupancy',
    agency: 'BFP Pasig',
    conditionNote: 'Only if your place is newly built or renovated.',
    expectedLabel: 'Check fire safety for occupancy',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000005',
    number: 5,
    name: 'Business Application Form and Documents',
    agency: 'Pasig BPLD',
    conditionNote: null,
    expectedLabel: 'Apply for your business permit',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000006',
    number: 6,
    name: 'Tax Order of Payment',
    agency: 'Pasig BPLD',
    conditionNote: null,
    expectedLabel: 'Get your Tax Order of Payment',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000007',
    number: 7,
    name: 'Pay Local Business Taxes and Fees',
    agency: "City Treasurer's Office",
    conditionNote: null,
    expectedLabel: 'Pay your local taxes and fees',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000008',
    number: 8,
    name: 'Health, Environment, and Fire Permits',
    agency: 'Pasig BOSS',
    conditionNote: null,
    expectedLabel: 'Get health, environment, and fire permits',
  },
  {
    stepId: '44444444-4444-4444-4444-000000000009',
    number: 9,
    name: 'Claim Business Permit and Sticker',
    agency: 'Pasig BOSS',
    conditionNote: null,
    expectedLabel: 'Claim your business permit',
  },
  {
    stepId: '44444444-4444-4444-4444-00000000010a',
    number: 10,
    name: 'BIR Business Registration for Sole Proprietors',
    agency: 'BIR',
    conditionNote: null,
    expectedLabel: 'Register your business with BIR',
  },
  {
    stepId: '44444444-4444-4444-4444-00000000010b',
    number: 10,
    name: 'BIR Business Registration for Corporations and Partnerships',
    agency: 'BIR',
    conditionNote: null,
    expectedLabel: 'Register your company with BIR',
  },
] as const

let server: ViteDevServer
const badges: Record<string, string> = {}
let helper: typeof import('../src/features/roadmap/nextStepAction.ts')
let RoadmapPage: typeof import('../src/features/roadmap/RoadmapPage.tsx').RoadmapPage
let AuthContext: typeof import('../src/app/AuthProvider.tsx').AuthContext

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  // Vite may inline the SVG as a data URI during server rendering.
  for (const name of ['dti', 'barangay', 'bir', 'cityhall']) {
    const { default: src } = await server.ssrLoadModule(`/src/features/auth/landing/art/stop-${name}.svg`)
    badges[name] = renderToStaticMarkup(createElement('img', { src })).match(/src="[^"]+"/)![0]
  }
  helper = await server.ssrLoadModule('/src/features/roadmap/nextStepAction.ts')
  RoadmapPage = (await server.ssrLoadModule('/src/features/roadmap/RoadmapPage.tsx')).RoadmapPage
  AuthContext = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthContext
})

after(async () => {
  await server?.close()
})

function buildRoadmap(overrides: Partial<RoadmapResponse> = {}): RoadmapResponse {
  return {
    roadmapId: 'roadmap-1',
    createdAt: '2026-12-18T00:00:00Z',
    businessType: 'Sole Proprietorship',
    categoryName: 'Retail',
    cityName: 'Pasig',
    registrationStatus: 'Planning',
    completedSteps: 0,
    progressPercent: 0,
    nextStepNumber: 1,
    steps: [
      {
        number: 1,
        stepId: REAL_STEPS[0].stepId,
        name: REAL_STEPS[0].name,
        agency: REAL_STEPS[0].agency,
        conditionNote: null,
        requirementCount: 5,
        preparedCount: 1,
        status: 'NotStarted',
      },
      {
        number: 2,
        stepId: REAL_STEPS[2].stepId,
        name: REAL_STEPS[2].name,
        agency: REAL_STEPS[2].agency,
        conditionNote: null,
        requirementCount: 6,
        preparedCount: 0,
        status: 'NotStarted',
      },
    ],
    ...overrides,
  }
}

function renderRoadmap(roadmap: RoadmapResponse): string {
  const client = new QueryClient()
  client.setQueryData(['roadmap'], roadmap)
  const user = { id: 'u-1', is_anonymous: false }
  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client },
      createElement(
        AuthContext.Provider,
        { value: { session: { user }, user, loading: false } as never },
        createElement(MemoryRouter, { initialEntries: ['/roadmap'] }, createElement(RoadmapPage)),
      ),
    ),
  )
}

test('all 12 real seed steps map by stable stepId to concise, accurate action labels', () => {
  assert.equal(Object.keys(roadmapStrings.en.labels).length, REAL_STEPS.length)

  for (const step of REAL_STEPS) {
    assert.equal(
      helper.stepActionLabel({ stepId: step.stepId, name: 'Different API display name' }),
      step.expectedLabel,
      `expected mapped label for ${step.stepId}`,
    )
    assert.equal(
      helper.stepActionLabel({ stepId: `  ${step.stepId.toUpperCase()}  `, name: step.name }),
      step.expectedLabel,
      `expected case- and whitespace-insensitive match for ${step.stepId}`,
    )
  }

  assert.notEqual(
    helper.stepActionLabel({ stepId: '44444444-4444-4444-4444-00000000010a', name: '' }),
    helper.stepActionLabel({ stepId: '44444444-4444-4444-4444-00000000010b', name: '' }),
    'both BIR variants should have distinct, entity-accurate action labels',
  )
})

test('resolveNextStepAction handles numeric and string step numbers interchangeably', () => {
  const numericSteps = [
    { number: 1, stepId: REAL_STEPS[0].stepId, name: REAL_STEPS[0].name },
    { number: 2, stepId: REAL_STEPS[2].stepId, name: REAL_STEPS[2].name },
  ]
  const stringSteps = [
    { number: '1', stepId: REAL_STEPS[1].stepId, name: REAL_STEPS[1].name },
    { number: '10', stepId: REAL_STEPS[11].stepId, name: REAL_STEPS[11].name },
  ]

  assert.deepEqual(helper.resolveNextStepAction(numericSteps, '2'), {
    stepNumber: 2,
    stepLabel: 'Step 2',
    title: 'Get your barangay clearance',
    actionLabel: 'Start step 2',
    to: '/roadmap/steps/2',
  })

  assert.deepEqual(helper.resolveNextStepAction(stringSteps, 1), {
    stepNumber: 1,
    stepLabel: 'Step 1',
    title: 'Register your company with SEC',
    actionLabel: 'Start step 1',
    to: '/roadmap/steps/1',
  })

  assert.deepEqual(helper.resolveNextStepAction(stringSteps, ' 10 '), {
    stepNumber: 10,
    stepLabel: 'Step 10',
    title: 'Register your company with BIR',
    actionLabel: 'Start step 10',
    to: '/roadmap/steps/10',
  })
})

test('unknown steps, prototype keys, unmatched step numbers, and invalid numbers fail gracefully', () => {
  assert.deepEqual(
    helper.resolveNextStepAction(
      [{ number: 5, stepId: '99999999-9999-9999-9999-000000000099', name: '  FDA License to Operate  ' }],
      5,
    ),
    {
      stepNumber: 5,
      stepLabel: 'Step 5',
      title: 'FDA License to Operate',
      actionLabel: 'Start step 5',
      to: '/roadmap/steps/5',
    },
  )

  assert.deepEqual(
    helper.resolveNextStepAction(
      [{ number: 6, stepId: 'toString', name: '   ' }],
      6,
    ),
    {
      stepNumber: 6,
      stepLabel: 'Step 6',
      title: roadmapStrings.en.fallback,
      actionLabel: 'Start step 6',
      to: '/roadmap/steps/6',
    },
  )

  assert.deepEqual(
    helper.resolveNextStepAction(
      [{ number: 1, stepId: REAL_STEPS[0].stepId, name: REAL_STEPS[0].name }],
      7,
    ),
    {
      stepNumber: 7,
      stepLabel: 'Step 7',
      title: roadmapStrings.en.fallback,
      actionLabel: 'Start step 7',
      to: '/roadmap/steps/7',
    },
  )

  for (const invalid of [null, undefined, '', '   ', 'abc', 0, -1, 1.5, Number.NaN]) {
    assert.equal(helper.resolveNextStepAction([], invalid), null, `expected null for ${String(invalid)}`)
  }
})

test('Journey Card shows DTI, progress, remaining items and both links', () => {
  const html = renderRoadmap(buildRoadmap())
  assert.match(html, /role="progressbar"[^>]*aria-valuetext="0 of 2 steps done"/)
  assert.ok(html.includes(badges.dti))
  assert.match(html, /Register your business name<\/h2>/)
  assert.match(html, /Step 1 · 4 items left/)
  assert.match(html, /href="\/roadmap\/steps\/1"[^>]*>Start step 1/)
  assert.match(html, /href="\/roadmap\/documents"/)
})

test('in-progress actions resume the same guide in either language', () => {
  const steps = [{ ...buildRoadmap().steps[0], status: 'InProgress' as const }]
  assert.equal(helper.resolveNextStepAction(steps, 1)?.actionLabel, 'Continue step 1')
  const fil = helper.resolveNextStepAction(steps, 1, roadmapStrings.fil)
  assert.equal(fil?.actionLabel, 'Ituloy ang step 1')
  assert.equal(fil?.title, 'I-register ang business name mo')
  assert.equal(fil?.to, '/roadmap/steps/1')
})

test('RoadmapPage renders SEC, conditional steps, and both BIR variants with matching guide links', () => {
  const cases = [
    REAL_STEPS[1], // SEC
    REAL_STEPS[3], // Certificate of Conformance (conditional)
    REAL_STEPS[4], // Fire Safety Occupancy (conditional)
    REAL_STEPS[10], // BIR Sole Proprietor
    REAL_STEPS[11], // BIR Corp/Partnership
  ]

  for (const target of cases) {
    const html = renderRoadmap(
      buildRoadmap({
        nextStepNumber: target.number,
        steps: [
          {
            number: target.number,
            stepId: target.stepId,
            name: target.name,
            agency: target.agency,
            conditionNote: target.conditionNote,
            requirementCount: 2,
            preparedCount: 0,
            status: 'NotStarted',
          },
        ],
      }),
    )

    assert.ok(html.includes(`${target.expectedLabel}</h2>`))
    assert.ok(html.includes(`Step ${target.number} · 2 items left`))
    assert.match(html, new RegExp(`href="/roadmap/steps/${target.number}"[^>]*>Start step ${target.number}`))
    assert.ok(html.includes(target.agency === 'BIR' ? badges.bir : badges.cityhall))
  }
})

test('RoadmapPage handles string numbers, long unknown step text wrapping, and preserves all-done state', () => {
  const stringNumberHtml = renderRoadmap(
    buildRoadmap({
      nextStepNumber: '2',
      steps: [
        {
          number: '1',
          stepId: REAL_STEPS[0].stepId,
          name: REAL_STEPS[0].name,
          agency: REAL_STEPS[0].agency,
          conditionNote: null,
          requirementCount: 1,
          preparedCount: 1,
          status: 'Completed',
        },
        {
          number: '2',
          stepId: REAL_STEPS[2].stepId,
          name: REAL_STEPS[2].name,
          agency: REAL_STEPS[2].agency,
          conditionNote: null,
          requirementCount: 2,
          preparedCount: 0,
          status: 'NotStarted',
        },
      ],
    }),
  )
  assert.match(stringNumberHtml, /Step 2 · 2 items left/)
  assert.match(stringNumberHtml, /Get your barangay clearance/)
  assert.ok(stringNumberHtml.includes(badges.barangay))

  const longUnknownName = 'Apply for a Specialized Pasig Food Manufacturing and Cold-Storage Compliance Permit'
  const unknownHtml = renderRoadmap(
    buildRoadmap({
      nextStepNumber: '3',
      steps: [
        {
          number: '3',
          stepId: 'unknown-step-id',
          name: longUnknownName,
          agency: 'Special Agency',
          conditionNote: null,
          requirementCount: 1,
          preparedCount: 0,
          status: 'NotStarted',
        },
      ],
    }),
  )
  assert.match(unknownHtml, new RegExp(`<h2[^>]*wrap-anywhere[^>]*>${longUnknownName}</h2>`))
  assert.match(unknownHtml, /aria-describedby=/)
  const unmatchedHtml = renderRoadmap(buildRoadmap({ nextStepNumber: 7 }))
  assert.match(unmatchedHtml, /Open step guide/)
  assert.match(unmatchedHtml, /Step 7<\/p>/)

  const allDoneHtml = renderRoadmap(
    buildRoadmap({
      completedSteps: 2,
      progressPercent: 100,
      nextStepNumber: null,
      steps: buildRoadmap().steps.map((s) => ({ ...s, status: 'Completed' })),
    }),
  )
  assert.match(allDoneHtml, /You&#x27;re done\. Every step is marked as done\./)
  assert.doesNotMatch(allDoneHtml, /aria-describedby=/)
  assert.match(allDoneHtml, /<a[^>]*href="\/roadmap\/documents"/)
})
