import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement, isValidElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let mods: Record<string, any>

before(async () => {
  // supabase.ts throws at import without these; linkIdentity is stubbed below
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const load = (p: string) => server.ssrLoadModule(p)
  mods = {
    supabase: (await load('/src/lib/supabase.ts')).supabase,
    AuthContext: (await load('/src/app/AuthProvider.tsx')).AuthContext,
    GuestBanner: (await load('/src/features/auth/GuestBanner.tsx')).GuestBanner,
    Roadmap: (await load('/src/features/roadmap/RoadmapPage.tsx')).RoadmapPage,
    Step: (await load('/src/features/roadmap/StepDetailPage.tsx')).StepDetailPage,
    Documents: (await load('/src/features/progress/DocumentsPage.tsx')).DocumentsPage,
    MyBusiness: (await load('/src/features/assessment/MyBusinessPage.tsx')).MyBusinessPage,
  }
})
after(async () => { await server?.close() })

const req = (id: string) => ({ id, name: `Document ${id}`, description: null, appliesTo: null, source: null, isPrepared: id === 'a' })

function client() {
  const c = new QueryClient()
  c.setQueryData(['roadmap'], {
    roadmapId: 'r-1', createdAt: '2026-10-28T00:00:00Z', businessType: 'Sole Proprietorship',
    categoryName: 'Retail', cityName: 'Pasig', registrationStatus: 'Planning',
    completedSteps: 0, progressPercent: 0, nextStepNumber: 1,
    steps: [{ number: 1, stepId: 'step-1', name: 'Register business', agency: 'Agency', conditionNote: null, requirementCount: 2, preparedCount: 1, status: 'NotStarted' }],
  })
  c.setQueryData(['roadmap-step', 1], {
    number: 1, totalSteps: 2, stepId: 'step-1', name: 'Register business', agency: 'Agency',
    description: 'Register your business.', actions: ['Prepare documents'], conditionNote: null,
    previousNumber: null, nextNumber: 2, status: 'NotStarted', completedAt: null, requirements: [req('a'), req('b')], offices: [],
  })
  c.setQueryData(['roadmap-documents'], {
    totalCount: 2, preparedCount: 1,
    steps: [{ number: 1, name: 'Register business', status: 'NotStarted', requirements: [req('a'), req('b')] }],
  })
  c.setQueryData(['business-profile'], {
    businessName: 'Test shop', businessType: 'Sole Proprietorship', categoryName: 'Retail',
    cityName: 'Pasig', registrationStatus: 'Planning',
  })
  return c
}

function render(path: string, isAnonymous: boolean, element: ReactNode, queryClient = client()) {
  const user = { id: 'u-1', is_anonymous: isAnonymous }
  return renderToStaticMarkup(createElement(QueryClientProvider, { client: queryClient },
    createElement(mods.AuthContext.Provider, { value: { session: { user }, user, loading: false } },
      createElement(MemoryRouter, { initialEntries: [path] },
        createElement(Routes, null, createElement(Route, { path: '*', element }))))))
}

const pages = () => ({
  '/roadmap': createElement(mods.Roadmap),
  '/roadmap/documents': createElement(mods.Documents),
  '/roadmap/steps/1': createElement(Routes, null, createElement(Route, { path: 'roadmap/steps/:number', element: createElement(mods.Step) })),
  '/my-business': createElement(mods.MyBusiness),
})

const SHARED = /Save your progress with Google so you don&#x27;t lose it\.[\s\S]*Save with Google/

test('guests see the shared banner on step detail, between the back link and the step pill', () => {
  const html = render('/roadmap/steps/1', true, pages()['/roadmap/steps/1'])
  assert.match(html, /My roadmap[\s\S]*Save your progress with Google[\s\S]*Save with Google[\s\S]*Step 1 of 2/)
})

test('guests see the shared banner on All documents, below the Next card so first screen stays focused', () => {
  const html = render('/roadmap/documents', true, pages()['/roadmap/documents'])
  assert.match(html, /My roadmap[\s\S]*All documents[\s\S]*Register business[\s\S]*Save your progress with Google/)
})

test('guests see the shared text on the roadmap', () => {
  const html = render('/roadmap', true, pages()['/roadmap'])
  assert.match(html, SHARED)
  assert.doesNotMatch(html, /This is your roadmap preview/)
})

test('guests see a short line on mobile and the full sentence from md up', () => {
  const html = render('/roadmap', true, pages()['/roadmap'])
  assert.match(html, /<span class="md:hidden">Don&#x27;t lose this\.<\/span>/)
  assert.match(html, /<span class="hidden md:inline">Save your progress with Google so you don&#x27;t lose it\.<\/span>/)

  const bannerHtml = render('/roadmap', true, createElement(mods.GuestBanner))
  const pClasses = bannerHtml.match(/<p\b[^>]*\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? []
  const buttonClasses = bannerHtml.match(/<button\b[^>]*\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? []
  assert.ok(pClasses.includes('truncate'), `expected <p> to include truncate, got: ${pClasses.join(' ')}`)
  assert.ok(buttonClasses.includes('w-auto'), `expected button to include w-auto, got: ${buttonClasses.join(' ')}`)
  assert.ok(buttonClasses.includes('shrink-0'), `expected button to include shrink-0, got: ${buttonClasses.join(' ')}`)
  assert.ok(!buttonClasses.includes('w-full'), `expected button not to include w-full, got: ${buttonClasses.join(' ')}`)
})

test('Google users see no banner on any of the four pages', () => {
  for (const [path, element] of Object.entries(pages())) {
    const html = render(path, false, element)
    assert.match(html, /My roadmap|Your registration roadmap|My Business/, path)
    assert.doesNotMatch(html, /Save with Google/, path)
  }
})

test('guests and Google users can ask from roadmap, step detail, and My Business only', () => {
  for (const guest of [true, false]) {
    for (const [path, element] of Object.entries(pages())) {
      const html = render(path, guest, element)
      if (path === '/roadmap/documents') assert.doesNotMatch(html, /Ask a question/, path)
      else assert.match(html, /Ask a question/, path)
    }
  }
})

test('chat stays hidden when the page has no business profile or valid step', () => {
  const c = client()
  c.setQueryData(['roadmap'], null)
  c.setQueryData(['roadmap-step', 1], null)
  c.setQueryData(['business-profile'], null)
  for (const [path, element] of Object.entries(pages())) {
    if (path !== '/roadmap/documents') assert.doesNotMatch(render(path, true, element, c), /Ask a question/, path)
  }
})

test('Save with Google returns the guest to the page they were on', async () => {
  const calls: any[] = []
  const realLink = mods.supabase.auth.linkIdentity
  mods.supabase.auth.linkIdentity = async (arg: unknown) => { calls.push(arg); return { data: {}, error: null } }
  const g = globalThis as any
  g.window = { location: { origin: 'http://localhost:5173' } }
  try {
    let banner: ReactNode = null
    // SSR can't click: run the real banner's hooks inside Probe, then call its button's onClick.
    function Probe() { banner = mods.GuestBanner(); return banner }
    render('/roadmap/steps/3', true, createElement(Probe))
    const findClick = (n: any): (() => unknown) | undefined => {
      if (!isValidElement(n)) return Array.isArray(n) ? n.map(findClick).find(Boolean) : undefined
      const props = n.props as any
      return props.onClick ?? findClick(props.children)
    }
    await findClick(banner)!()
    assert.deepEqual(calls, [{ provider: 'google', options: { redirectTo: 'http://localhost:5173/roadmap/steps/3' } }])
  } finally {
    mods.supabase.auth.linkIdentity = realLink
    delete g.window
  }
})
