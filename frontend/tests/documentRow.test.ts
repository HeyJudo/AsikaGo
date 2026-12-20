import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { Requirement, StepDetail } from '../src/lib/queries.ts'

let server: ViteDevServer
let docRowMod: typeof import('../src/features/progress/DocumentRow.tsx')
let helpersMod: typeof import('../src/features/progress/documentHelpers.ts')
let StepPage: typeof import('../src/features/roadmap/StepDetailPage.tsx').StepDetailPage
let Auth: typeof import('../src/app/AuthProvider.tsx').AuthProvider

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const { supabase } = await server.ssrLoadModule('/src/lib/supabase.ts')
  supabase.auth.getSession = async () => ({ data: { session: null }, error: null })
  docRowMod = await server.ssrLoadModule('/src/features/progress/DocumentRow.tsx')
  helpersMod = await server.ssrLoadModule('/src/features/progress/documentHelpers.ts')
  StepPage = (await server.ssrLoadModule('/src/features/roadmap/StepDetailPage.tsx')).StepDetailPage
  Auth = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthProvider
})
after(async () => { await server?.close() })

const sourceA = { name: 'DTI Pasig Guide', url: 'https://dti.gov.ph/guide', dateVerified: '2026-10-01' }
const sourceB = { name: 'Pasig BPLD Portal', url: 'https://pasigcity.gov.ph/bpld', dateVerified: '2026-10-15' }

const makeReq = (overrides: Partial<Requirement> & { id: string; name: string }): Requirement => ({
  description: null,
  appliesTo: null,
  source: null,
  isPrepared: false,
  allowsPhoto: true,
  ...overrides,
})

test('DocumentRow renders checkbox, name, optional description, and children slot', () => {
  const withDesc = renderToStaticMarkup(
    createElement('ul', null,
      createElement(docRowMod.DocumentRow, {
        requirement: makeReq({
          id: 'r1',
          name: 'Insurance policy (CGL)',
          appliesTo: 'Retail',
          description: 'Comprehensive general liability, from your insurer',
          source: sourceA,
        }),
        onToggle: () => {},
      }, createElement('span', { 'data-testid': 'photo-slot' }, 'Photo slot')),
    ),
  )

  assert.match(withDesc, /type="checkbox"/)
  assert.match(withDesc, /min-h-11/)
  assert.match(withDesc, /Insurance policy \(CGL\)/)
  assert.match(withDesc, /Comprehensive general liability, from your insurer/)
  assert.match(withDesc, /Source for Insurance policy \(CGL\)/)
  assert.match(withDesc, /Photo slot/)
  assert.doesNotMatch(withDesc, /For Retail businesses/)
  assert.doesNotMatch(withDesc, /line-through/)

  const withoutDesc = renderToStaticMarkup(
    createElement('ul', null,
      createElement(docRowMod.DocumentRow, {
        requirement: makeReq({ id: 'r2', name: 'Valid government ID', isPrepared: true }),
        onToggle: () => {},
      }),
    ),
  )

  assert.match(withoutDesc, /checked=""/)
  assert.match(withoutDesc, /Valid government ID/)
  assert.doesNotMatch(withoutDesc, /text-muted-foreground/)
  assert.doesNotMatch(withoutDesc, /Source for/)
  assert.doesNotMatch(withoutDesc, /line-through/)
})

test('DocumentRow hides the source info button when hideSource is true', () => {
  const html = renderToStaticMarkup(
    createElement('ul', null,
      createElement(docRowMod.DocumentRow, {
        requirement: makeReq({ id: 'r1', name: 'DTI Certificate', source: sourceA }),
        onToggle: () => {},
        hideSource: true,
      }),
    ),
  )

  assert.match(html, /DTI Certificate/)
  assert.doesNotMatch(html, /Source for DTI Certificate/)
})

test('getSharedSource returns the source only when every document shares the exact same source', () => {
  assert.equal(helpersMod.getSharedSource([]), null)
  assert.deepEqual(
    helpersMod.getSharedSource([
      makeReq({ id: '1', name: 'Doc 1', source: sourceA }),
      makeReq({ id: '2', name: 'Doc 2', source: { ...sourceA } }),
    ]),
    sourceA,
  )
  assert.equal(
    helpersMod.getSharedSource([
      makeReq({ id: '1', name: 'Doc 1', source: sourceA }),
      makeReq({ id: '2', name: 'Doc 2', source: sourceB }),
    ]),
    null,
  )
  assert.equal(
    helpersMod.getSharedSource([
      makeReq({ id: '1', name: 'Doc 1', source: sourceA }),
      makeReq({ id: '2', name: 'Doc 2', source: null }),
    ]),
    null,
  )
})

test('partitionDocuments separates "If your business" items into the some-businesses group', () => {
  const reqs = [
    makeReq({ id: '1', name: 'Lease contract' }),
    makeReq({ id: '2', name: 'If your business is a pet shop: BAI registration' }),
    makeReq({ id: '3', name: 'Valid ID' }),
    makeReq({ id: '4', name: 'If your business exercises a profession: PRC license' }),
  ]
  const { standard, someBusinesses } = helpersMod.partitionDocuments(reqs)
  assert.deepEqual(standard.map((r) => r.id), ['1', '3'])
  assert.deepEqual(someBusinesses.map((r) => r.id), ['2', '4'])
})

test('StepDetailPage shows shared source once under What to bring and folds some-businesses docs closed by default', () => {
  const step: StepDetail = {
    number: 5,
    totalSteps: 8,
    stepId: 'step-5',
    name: 'Mayor Permit',
    agency: 'Pasig BPLD',
    description: 'Apply at BPLD.',
    actions: ['Submit papers'],
    conditionNote: null,
    previousNumber: 4,
    nextNumber: 6,
    status: 'NotStarted',
    completedAt: null,
    offices: [],
    requirements: [
      makeReq({ id: 'std-1', name: 'Barangay clearance', description: 'Original copy', appliesTo: 'Retail', source: sourceA }),
      makeReq({ id: 'lob-1', name: 'If your business is a pet shop: BAI registration', source: sourceA }),
      makeReq({ id: 'lob-2', name: 'If your business is a travel agency: DOT accreditation', source: sourceA }),
    ],
  }

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap-step', 5], step)

  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(Auth, null,
        createElement(MemoryRouter, { initialEntries: ['/roadmap/steps/5'] },
          createElement(Routes, null,
            createElement(Route, { path: '/roadmap/steps/:number', element: createElement(StepPage) }),
          ),
        ),
      ),
    ),
  )

  // Shared source appears once under What to bring, and row info buttons are hidden
  assert.equal((html.match(/href="https:\/\/dti\.gov\.ph\/guide"/g) ?? []).length, 1)
  assert.match(html, /What to bring[\s\S]*DTI Pasig Guide[\s\S]*checked Oct 1, 2026[\s\S]*Barangay clearance/)
  assert.doesNotMatch(html, /Source for Barangay clearance/)
  assert.doesNotMatch(html, /Some items only apply to certain businesses|For Retail businesses/)

  // Standard doc is visible; some-businesses docs are inside the closed fold
  assert.match(html, /Barangay clearance/)
  assert.match(html, /Only for some businesses \(2\)/)
  assert.match(html, /aria-expanded="false"[^>]*>[\s\S]*Only for some businesses \(2\)/)
  assert.doesNotMatch(html, /BAI registration/)
  assert.doesNotMatch(html, /DOT accreditation/)

  // D28: Step detail excludes unchecked some-businesses docs from the ready/total count
  assert.match(html, /0 of 1 ready/)
  assert.match(html, /aria-valuemax="1" aria-valuenow="0" aria-valuetext="0 of 1 documents ready"/)
  assert.match(html, /\+2 only for some businesses/)
})

test('StepDetailPage counts checked some-businesses docs in ready, total, and In progress pill per D28', () => {
  const step: StepDetail = {
    number: 5,
    totalSteps: 8,
    stepId: 'step-5',
    name: 'Mayor Permit',
    agency: 'Pasig BPLD',
    description: 'Apply at BPLD.',
    actions: ['Submit papers'],
    conditionNote: null,
    previousNumber: 4,
    nextNumber: 6,
    status: 'InProgress',
    completedAt: null,
    offices: [],
    requirements: [
      makeReq({ id: 'std-1', name: 'Barangay clearance', isPrepared: false }),
      makeReq({ id: 'lob-1', name: 'If your business is a pet shop: BAI registration', isPrepared: true }),
      makeReq({ id: 'lob-2', name: 'If your business is a travel agency: DOT accreditation', isPrepared: false }),
    ],
  }

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap-step', 5], step)

  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(Auth, null,
        createElement(MemoryRouter, { initialEntries: ['/roadmap/steps/5'] },
          createElement(Routes, null,
            createElement(Route, { path: '/roadmap/steps/:number', element: createElement(StepPage) }),
          ),
        ),
      ),
    ),
  )

  assert.match(html, /In progress · 1 of 2 ready/)
  assert.match(html, /What to bring[\s\S]*1 of 2 ready/)
  assert.match(html, /aria-valuemax="2" aria-valuenow="1" aria-valuetext="1 of 2 documents ready"/)
  assert.match(html, /\+1 only for some businesses/)
})

test('StepDetailPage shows per-row source info buttons when documents have different sources', () => {
  const step: StepDetail = {
    number: 2,
    totalSteps: 8,
    stepId: 'step-2',
    name: 'Barangay Clearance',
    agency: 'Barangay Hall',
    description: 'Get clearance.',
    actions: ['Go to barangay hall'],
    conditionNote: null,
    previousNumber: 1,
    nextNumber: 3,
    status: 'NotStarted',
    completedAt: null,
    offices: [],
    requirements: [
      makeReq({ id: 'd1', name: 'Valid ID', source: sourceA }),
      makeReq({ id: 'd2', name: 'Lease contract', source: sourceB }),
    ],
  }

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap-step', 2], step)

  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(Auth, null,
        createElement(MemoryRouter, { initialEntries: ['/roadmap/steps/2'] },
          createElement(Routes, null,
            createElement(Route, { path: '/roadmap/steps/:number', element: createElement(StepPage) }),
          ),
        ),
      ),
    ),
  )

  assert.match(html, /Source for Valid ID/)
  assert.match(html, /Source for Lease contract/)
  // Shared source link should not appear directly under the heading
  assert.doesNotMatch(html, /href="https:\/\/dti\.gov\.ph\/guide"/)
  assert.doesNotMatch(html, /href="https:\/\/pasigcity\.gov\.ph\/bpld"/)
})

test('DocumentFold renders closed by default and shows rows when open', () => {
  const closed = renderToStaticMarkup(
    createElement(docRowMod.DocumentFold, { label: 'Only for some businesses', count: 1 },
      createElement('ul', null,
        createElement(docRowMod.DocumentRow, {
          requirement: makeReq({ id: 'lob-1', name: 'If your business is a pet shop: BAI registration' }),
          onToggle: () => {},
        }),
      ),
    ),
  )
  assert.match(closed, /aria-expanded="false"/)
  assert.match(closed, /Only for some businesses \(1\)/)
  assert.doesNotMatch(closed, /BAI registration/)

  const opened = renderToStaticMarkup(
    createElement(docRowMod.DocumentFold, { label: 'Only for some businesses', count: 1, defaultOpen: true },
      createElement('ul', null,
        createElement(docRowMod.DocumentRow, {
          requirement: makeReq({ id: 'lob-1', name: 'If your business is a pet shop: BAI registration' }),
          onToggle: () => {},
        }),
      ),
    ),
  )
  assert.match(opened, /aria-expanded="true"/)
  assert.match(opened, /BAI registration/)
  assert.match(opened, /type="checkbox"/)
})

test('DocumentsPage uses DocumentRow with description and folds some-businesses docs', async () => {
  const DocsPage = (await server.ssrLoadModule('/src/features/progress/DocumentsPage.tsx')).DocumentsPage
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap-documents'], {
    totalCount: 2,
    preparedCount: 0,
    steps: [
      {
        number: 5,
        name: 'Mayor Permit',
        status: 'NotStarted',
        requirements: [
          makeReq({ id: 'd1', name: 'Lease contract', description: 'Notarized copy', source: sourceA }),
          makeReq({ id: 'd2', name: 'If your business is a pet shop: BAI registration', source: sourceB }),
        ],
      },
    ],
  })

  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(Auth, null,
        createElement(MemoryRouter, null, createElement(DocsPage)),
      ),
    ),
  )

  assert.match(html, /Lease contract/)
  assert.match(html, /Notarized copy/)
  assert.match(html, /Source for Lease contract/)
  assert.match(html, /Only for some businesses \(1\)/)
  assert.doesNotMatch(html, /BAI registration/)
})

// D32: a fee or a fact has no paper to photograph, so its row has no photo area at all.
test('Add photo shows only on documents that allow photos, on step detail and All documents', async () => {
  const DocsPage = (await server.ssrLoadModule('/src/features/progress/DocumentsPage.tsx')).DocumentsPage
  const requirements = [
    makeReq({ id: 'd1', name: 'Filipino citizen, at least 18 years old', allowsPhoto: false }),
    makeReq({ id: 'd2', name: 'One valid government ID' }),
  ]
  const step: StepDetail = {
    number: 1, totalSteps: 8, stepId: 'step-1', name: 'DTI Business Name Registration', agency: 'DTI', description: 'Register.',
    actions: [], conditionNote: null, previousNumber: null, nextNumber: 2, status: 'NotStarted', completedAt: null, offices: [], requirements,
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(['roadmap-step', 1], step)
  client.setQueryData(['roadmap-documents'], {
    totalCount: 2, preparedCount: 0, steps: [{ number: 1, name: step.name, status: 'NotStarted', requirements }],
  })

  for (const path of ['/roadmap/steps/1', '/documents']) {
    const html = renderToStaticMarkup(
      createElement(QueryClientProvider, { client },
        createElement(Auth, null,
          createElement(MemoryRouter, { initialEntries: [path] },
            createElement(Routes, null,
              createElement(Route, { path: '/roadmap/steps/:number', element: createElement(StepPage) }),
              createElement(Route, { path: '/documents', element: createElement(DocsPage) }),
            ),
          ),
        ),
      ),
    )
    const rowOf = (name: string) => html.split('<li').find((row) => row.includes('type="checkbox"') && row.includes(name))!

    assert.match(rowOf('One valid government ID'), /Add photo/, path)
    assert.doesNotMatch(rowOf('Filipino citizen'), /Add photo|type="file"|ml-9/, path)
  }
})

test('formatCheckedDate uses en-PH for English and fil-PH for Filipino via the current language state', () => {
  const prevStorage = globalThis.localStorage
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage

  try {
    assert.equal(helpersMod.formatCheckedDate('2026-12-20'), 'Dec 20, 2026')
    assert.equal(helpersMod.formatCheckedDate('2026-10-01'), 'Oct 1, 2026')

    store.set('asikago.lang', 'fil')
    assert.equal(helpersMod.formatCheckedDate('2026-12-20'), 'Dis 20, 2026')
    assert.equal(helpersMod.formatCheckedDate('2026-10-01'), 'Okt 1, 2026')
    assert.equal(helpersMod.formatCheckedDate('2026-01-05T12:00:00'), 'Ene 5, 2026')

    store.set('asikago.lang', 'en')
    assert.equal(helpersMod.formatCheckedDate('2026-01-05T12:00:00'), 'Jan 5, 2026')

    assert.equal(helpersMod.formatCheckedDate('2026-12-20', 'fil'), 'Dis 20, 2026')
    assert.equal(helpersMod.formatCheckedDate('2026-12-20', 'en'), 'Dec 20, 2026')
  } finally {
    globalThis.localStorage = prevStorage
  }
})
