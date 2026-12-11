import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { StepDetail } from '../src/lib/queries.ts'

let server: ViteDevServer
let Motion: typeof import('../src/components/Motion.tsx')
let StepPage: typeof import('../src/features/roadmap/StepDetailPage.tsx').StepDetailPage
let Auth: typeof import('../src/app/AuthProvider.tsx').AuthProvider

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  Motion = await server.ssrLoadModule('/src/components/Motion.tsx') as typeof Motion
  StepPage = (await server.ssrLoadModule('/src/features/roadmap/StepDetailPage.tsx')).StepDetailPage
  Auth = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthProvider
})
after(async () => { await server?.close() })

const step: StepDetail = {
  number: 1, totalSteps: 2, stepId: 'step-1', name: 'Register', agency: 'DTI', description: 'Register.',
  actions: ['Bring documents'], conditionNote: null, previousNumber: null, nextNumber: 2,
  status: 'InProgress', completedAt: null, offices: [],
  requirements: ['a', 'b', 'c', 'd'].map((id) => ({
    id, name: `Document ${id}`, description: null, appliesTo: null, source: null, isPrepared: id === 'a',
  })),
}

function renderStep(data: StepDetail) {
  const client = new QueryClient()
  client.setQueryData(['roadmap-step', 1], data)
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(Auth, null, createElement(MemoryRouter, { initialEntries: ['/roadmap/steps/1'] },
      createElement(Routes, null, createElement(Route, { path: '/roadmap/steps/:number', element: createElement(StepPage) }))))))
  client.clear()
  return html
}

test('a progress bar first paints at its value, with no fill from zero', () => {
  const render = (percent: number) => renderToStaticMarkup(createElement(Motion.ProgressBar, { percent }))
  assert.match(render(25), /translateX\(-75%\)/)
  assert.match(render(0), /translateX\(-100%\)/)
  assert.doesNotMatch(render(100), /translateX\(-/)
})

test('a closed fold keeps its content mounted but out of reach; an open one shows it', () => {
  const render = (open: boolean) =>
    renderToStaticMarkup(createElement(Motion.FoldPanel, { id: 'p', open }, createElement('a', { href: '#' }, 'Link')))
  assert.match(render(false), /<div id="p" inert=""[^>]*height:0[^>]*>.*Link/)
  assert.doesNotMatch(render(true), /inert/)
  assert.match(render(true), /height:auto[^>]*>.*Link/)
})

test('step detail has a ready bar that matches its "N of M ready" count', () => {
  const html = renderStep(step)
  assert.match(html, /1 of 4 ready/)
  assert.match(html, /role="progressbar" aria-label="Documents ready" aria-valuemin="0" aria-valuemax="4" aria-valuenow="1" aria-valuetext="1 of 4 documents ready"/)
  assert.match(html, /translateX\(-75%\)/)
})

test('step detail has no ready bar when there is nothing to bring', () => {
  assert.doesNotMatch(renderStep({ ...step, status: 'NotStarted', requirements: [] }), /role="progressbar"/)
})

test('opening a step that was already done does not celebrate', () => {
  const html = renderStep({ ...step, status: 'Completed', completedAt: '2026-12-01T00:00:00Z' })
  assert.match(html, /You marked this step as done/)
  assert.doesNotMatch(html, /data-celebration/)
})
