import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let AssessmentPage: typeof import('../src/features/assessment/AssessmentPage.tsx').AssessmentPage
let AuthContext: typeof import('../src/app/AuthProvider.tsx').AuthContext
let LanguageProvider: typeof import('../src/lib/language.tsx').LanguageProvider

// The page keeps an onboarding draft in sessionStorage (S7-UX-07); Node has none, so a Map stands in.
const store = new Map<string, string>()
globalThis.sessionStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage

const localStore = new Map<string, string>()
globalThis.localStorage = {
  getItem: (k: string) => localStore.get(k) ?? null,
  setItem: (k: string, v: string) => void localStore.set(k, v),
  removeItem: (k: string) => void localStore.delete(k),
} as Storage

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  AssessmentPage = (await server.ssrLoadModule('/src/features/assessment/AssessmentPage.tsx')).AssessmentPage
  AuthContext = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthContext
  LanguageProvider = (await server.ssrLoadModule('/src/lib/language.tsx')).LanguageProvider
})

after(async () => { await server?.close() })

const profile = {
  businessName: 'My shop', businessType: 'Sole Proprietorship', categoryId: 'retail', registrationStatus: 'Planning',
}

function render(step: string, saved = false, lang: 'en' | 'fil' = 'en') {
  localStore.set('asikago.lang', lang)
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
  client.setQueryData(['assessment', 'options'], {
    businessTypes: ['Sole Proprietorship', 'Partnership'],
    categories: [{ id: 'retail', name: 'Retail', description: 'Shops' }],
    registrationStatuses: ['Planning', 'Started'],
  })
  client.setQueryData(['business-profile'], saved ? profile : null)
  const auth = { session: null, user: { id: 'guest-1' } as never, loading: false }
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client },
    createElement(LanguageProvider, null,
      createElement(AuthContext.Provider, { value: auth },
        createElement(MemoryRouter, { initialEntries: [`/assessment?step=${step}`] }, createElement(AssessmentPage))))))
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

test('Intro shows the 6 shop tiles with Piko face and the fallback pill', () => {
  const html = render('intro')
  assert.match(html, /<svg[^>]*data-mood="0"[\s\S]*<h1[^>]*>What&#x27;s your business\?<\/h1>/)
  assert.match(html, /Pick the closest one\. You can change it later\./)
  for (const label of ['Sari-sari store', 'Carinderia', 'Milk tea &amp; coffee', 'Online seller', 'Barbershop', 'Laundry']) {
    assert.match(html, new RegExp(label))
  }
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 6)
  assert.match(html, />Food</)
  assert.match(html, /My business is different/)
  assert.match(html, /About 1 minute · Pasig City only/)
})

test('Intro renders Filipino strings when language is set to fil', () => {
  const html = render('intro', false, 'fil')
  assert.match(html, /Ano&#x27;ng negosyo mo\?/)
  assert.match(html, /Pumili ng pinakamalapit\. Puwede mo itong baguhin mamaya\./)
  assert.match(html, /Iba ang negosyo ko/)
  assert.match(html, /Mga 1 minuto · Pasig City lang/)
})

for (const [step, title] of [
  ['name', 'What&#x27;s your business called?'],
  ['type', 'What type of business is it?'],
  ['category', 'What does your business do?'],
  ['status', 'Where are you in the process?'],
  ['describe', 'Tell us about your business.'],
]) {
  test(`${step}: Piko asks the unchanged question from a speech bubble`, () => {
    // A saved profile fills the earlier answers, so direct links to later questions are not clamped.
    const html = render(step, step === 'category' || step === 'status')
    assert.match(html, new RegExp(`<svg[^>]*data-mood="1"[\\s\\S]*?data-piko-bubble[^>]*>\\s*<h1[^>]*>${title.replace(/[?.]/g, '\\$&')}</h1>`))
  })
}

test('speech bubbles hug their text instead of stretching across wide screens', () => {
  for (const html of [render('describe'), render('type')]) {
    const bubble = html.match(/<div data-piko-bubble="true" class="([^"]+)"/)?.[1]
    assert.ok(bubble, 'bubble rendered')
    assert.doesNotMatch(bubble, /(^| )flex-1( |$)/)
  }
})

test('Describe no longer shows the gold sparkles badge', () => {
  assert.doesNotMatch(render('describe'), /lucide-sparkles/)
})

test('Review has no Piko', () => {
  assert.doesNotMatch(render('review', true), /data-mood/)
})

test('after a refresh, Back to an answered question shows the saved answer', () => {
  store.set('asikago:onboarding-draft:guest-1', JSON.stringify({
    values: { businessName: 'Aling Nena Store', businessType: 'Sole Proprietorship', categoryId: '', registrationStatus: '' },
    description: '',
  }))
  try {
    assert.match(render('name'), /value="Aling Nena Store"/)
  } finally {
    store.clear()
  }
})

test('describeRoadmapChange prompts only when editing an existing profile with a new business type or category', async () => {
  const { describeRoadmapChange } = await server.ssrLoadModule('/src/features/assessment/roadmapChange.ts')
  const categories = [
    { id: 'retail', name: 'Retail', description: 'Shops' },
    { id: 'food', name: 'Food and Beverage', description: 'Restaurants' },
  ]
  const savedProfile = {
    businessType: 'Sole Proprietorship',
    categoryId: 'retail',
    categoryName: 'Retail',
  }

  // First-time onboarding: no confirmation
  assert.equal(describeRoadmapChange(null, { businessType: 'Sole Proprietorship', categoryId: 'retail' }, categories), null)

  // Editing name or status only (same type and category): no confirmation
  assert.equal(describeRoadmapChange(savedProfile, { businessType: 'Sole Proprietorship', categoryId: 'retail' }, categories), null)

  // Changing business type on an existing profile: confirms roadmap rebuild, D16 kept done steps, D19 hidden checks
  const typeChange = describeRoadmapChange(savedProfile, { businessType: 'Partnership', categoryId: 'retail' }, categories)
  assert.ok(typeChange)
  assert.match(typeChange.summary, /Sole Proprietorship/)
  assert.match(typeChange.summary, /Partnership/)
  assert.match(typeChange.summary, /roadmap/i)
  assert.ok(typeChange.points.some((p: string) => /keep their done status/i.test(p)))
  assert.ok(typeChange.points.some((p: string) => /hidden/i.test(p)))

  // Changing category on an existing profile
  const categoryChange = describeRoadmapChange(savedProfile, { businessType: 'Sole Proprietorship', categoryId: 'food' }, categories)
  assert.ok(categoryChange)
  assert.match(categoryChange.summary, /Retail/)
  assert.match(categoryChange.summary, /Food and Beverage/)

  // Changing both business type and category
  const bothChange = describeRoadmapChange(savedProfile, { businessType: 'Partnership', categoryId: 'food' }, categories)
  assert.ok(bothChange)
  assert.match(bothChange.summary, /business type and category/i)
})
