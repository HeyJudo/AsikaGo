import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let AssessmentPage: typeof import('../src/features/assessment/AssessmentPage.tsx').AssessmentPage

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  AssessmentPage = (await server.ssrLoadModule('/src/features/assessment/AssessmentPage.tsx')).AssessmentPage
})

after(async () => { await server?.close() })

const profile = {
  businessName: 'My shop', businessType: 'Sole Proprietorship', categoryId: 'retail', registrationStatus: 'Planning',
}

function render(step: string, saved = false) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['assessment', 'options'], {
    businessTypes: ['Sole Proprietorship', 'Partnership'],
    categories: [{ id: 'retail', name: 'Retail', description: 'Shops' }],
    registrationStatuses: ['Planning', 'Started'],
  })
  client.setQueryData(['business-profile'], saved ? profile : null)
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(MemoryRouter, { initialEntries: [`/assessment?step=${step}`] }, createElement(AssessmentPage))))
  client.clear()
  return html
}

test('Describe offers bounded, labeled input and optional actions without counting as a question', () => {
  const html = render('describe')
  assert.match(html, /Tell us about your business/)
  assert.match(html, /<label[^>]*for="describe"/)
  assert.match(html, /<textarea[^>]*rows="5"[^>]*maxLength="1000"[^>]*aria-describedby="describe-help describe-count"/)
  assert.match(html, /0 \/ 1000/)
  assert.match(html, /AI uses your description to suggest answers/)
  assert.match(html, /Skip, I&#x27;ll choose myself/)
  assert.match(html, /Fill in my answers/)
  assert.doesNotMatch(html, /Step 1 of 4|Suggested from your description|We couldn&#x27;t tell/)
})

test('saved profiles cannot open Describe even through its direct URL', () => {
  const html = render('describe', true)
  assert.match(html, /Here&#x27;s your route/)
  assert.match(html, /My shop/)
  assert.doesNotMatch(html, /<textarea|Fill in my answers/)
})

test('Name keeps the existing four-question progress and direct links still clamp required answers', () => {
  assert.match(render('name'), /Step 1 of 4/)
  const html = render('review')
  assert.match(html, /What type of business is it/)
  assert.match(html, /Step 2 of 4/)
  assert.doesNotMatch(html, /Suggested from your description|We couldn&#x27;t tell/)
})
