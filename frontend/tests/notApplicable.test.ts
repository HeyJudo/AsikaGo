// D35: a conditional document can be marked as not applying, with a reason. It leaves every count.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { Documents, Requirement } from '../src/lib/queries.ts'

let server: ViteDevServer
let helpers: typeof import('../src/features/progress/documentHelpers.ts')
let queries: typeof import('../src/lib/queries.ts')
let DocumentRow: typeof import('../src/features/progress/DocumentRow.tsx').DocumentRow
let DocumentsView: typeof import('../src/features/progress/DocumentsPage.tsx').DocumentsView
let Auth: typeof import('../src/app/AuthProvider.tsx').AuthProvider

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const { supabase } = await server.ssrLoadModule('/src/lib/supabase.ts')
  supabase.auth.getSession = async () => ({ data: { session: null }, error: null })
  Auth = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthProvider
  helpers = await server.ssrLoadModule('/src/features/progress/documentHelpers.ts')
  queries = await server.ssrLoadModule('/src/lib/queries.ts')
  DocumentRow = (await server.ssrLoadModule('/src/features/progress/DocumentRow.tsx')).DocumentRow
  DocumentsView = (await server.ssrLoadModule('/src/features/progress/DocumentsPage.tsx')).DocumentsView
})
after(async () => { await server?.close() })

const req = (id: string, overrides: Partial<Requirement> = {}): Requirement => ({
  id, name: `Document ${id}`, description: null, appliesTo: null, source: null,
  isPrepared: false, allowsPhoto: true, mayNotApply: false, notApplicableReason: null, ...overrides,
})

const fireStep = [
  req('form', { mayNotApply: true, notApplicableReason: 'My place is not new or renovated.' }),
  req('fee', { mayNotApply: true }),
  req('plan', { name: 'If your business place was built differently: an as-built plan.' }),
]

test('a document that does not apply counts as neither ready nor missing', () => {
  assert.deepEqual(helpers.computeStepDocumentCounts(fireStep), {
    ready: 0, total: 1, missing: 1, uncheckedSomeBusinesses: 1, notApplicable: 1,
  })
  const summary = helpers.computeDocumentsSummary([{ requirements: fireStep }, { requirements: [req('id', { isPrepared: true })] }])
  assert.deepEqual([summary.ready, summary.total], [1, 2])
})

test('documents that do not apply get their own group, apart from the standard list', () => {
  const groups = helpers.partitionDocuments(fireStep)
  assert.deepEqual(groups.standard.map((r) => r.id), ['fee'])
  assert.deepEqual(groups.notApplicable.map((r) => r.id), ['form'])
  assert.deepEqual(groups.someBusinesses.map((r) => r.id), ['plan'])
})

test('cache updates: marking a document recounts, and checking it means it applies again', () => {
  const docs: Documents = {
    totalCount: 2, preparedCount: 0,
    steps: [{ number: 4, name: 'Fire', status: 'NotStarted', requirements: [req('form', { mayNotApply: true }), req('fee', { mayNotApply: true })] }],
  }

  const skipped = queries.setNotApplicable(docs, 'form', 'Not renovated.')
  assert.equal(skipped.steps[0].requirements[0].notApplicableReason, 'Not renovated.')
  assert.equal(skipped.steps[0].requirements[0].isPrepared, false)
  assert.deepEqual([skipped.preparedCount, skipped.totalCount], [0, 1])

  const checked = queries.setPrepared(skipped, 'form', true)
  assert.equal(checked.steps[0].requirements[0].notApplicableReason, null)
  assert.deepEqual([checked.preparedCount, checked.totalCount], [1, 2])

  assert.equal(queries.setNotApplicable(checked, 'form', 'Not renovated.').steps[0].requirements[0].isPrepared, false)
})

const row = (requirement: Requirement, onNotApplicable?: (reason: string | null) => void) =>
  renderToStaticMarkup(createElement('ul', null, createElement(DocumentRow, { requirement, onToggle: () => {}, onNotApplicable })))
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'")

test('a conditional document offers "Doesn\'t apply to me" outside its checkbox label', () => {
  const html = row(req('fee', { mayNotApply: true }), () => {})
  assert.match(html, /Doesn(&#x27;|')t apply to me\?/)
  // The button must not sit inside the <label>, or tapping it would check the box.
  assert.doesNotMatch(html, /<label[^>]*>(?:(?!<\/label>).)*Doesn/s)
})

test('a document that always applies, or is checked, offers nothing extra', () => {
  assert.doesNotMatch(row(req('id'), () => {}), /apply to me/)
  assert.doesNotMatch(row(req('fee', { mayNotApply: true, isPrepared: true }), () => {}), /apply to me/)
  assert.doesNotMatch(row(req('fee', { mayNotApply: true })), /apply to me/)
})

test('a document marked as not applying shows the reason and a way back', () => {
  const html = row(req('form', { mayNotApply: true, notApplicableReason: 'My place is not new or renovated.' }), () => {})
  assert.match(text(html), /Doesn't apply: My place is not new or renovated\./)
  assert.match(html, /It applies to me/)
})

test('All documents: a step where nothing applies says so instead of "Optional"', () => {
  const docs: Documents = {
    totalCount: 1, preparedCount: 0,
    steps: [
      { number: 1, name: 'Barangay', status: 'NotStarted', requirements: [req('id')] },
      { number: 2, name: 'Fire', status: 'NotStarted', requirements: [req('form', { mayNotApply: true, notApplicableReason: 'Not renovated.' })] },
    ],
  }
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() },
    createElement(Auth, null, createElement(MemoryRouter, null, createElement(DocumentsView, { docs })))))
  assert.match(html, /Doesn(&#x27;|')t apply/)
  assert.doesNotMatch(html, /Optional/)
})
