import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { Requirement } from '../src/lib/queries.ts'

let server: ViteDevServer
let photosMod: typeof import('../src/features/progress/photos.ts')
let DocumentPhotos: typeof import('../src/features/progress/DocumentPhotos.tsx').DocumentPhotos
let AuthContext: typeof import('../src/app/AuthProvider.tsx').AuthContext
let ApiError: typeof import('../src/lib/api.ts').ApiError

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  photosMod = await server.ssrLoadModule('/src/features/progress/photos.ts')
  DocumentPhotos = (await server.ssrLoadModule('/src/features/progress/DocumentPhotos.tsx')).DocumentPhotos
  AuthContext = (await server.ssrLoadModule('/src/app/AuthProvider.tsx')).AuthContext
  ApiError = (await server.ssrLoadModule('/src/lib/api.ts')).ApiError
})
after(async () => { await server?.close() })

const photo = (n: number) => ({
  id: `p${n}`, url: `https://storage.test/p${n}`, contentType: 'image/jpeg', sizeBytes: 1000, createdAt: '2026-12-10T00:00:00Z',
})

const lease = (count: number): Requirement => ({
  id: 'r1',
  name: 'Contract of lease or land title',
  description: null,
  appliesTo: null,
  source: null,
  isPrepared: false,
  allowsPhoto: true,
  photos: Array.from({ length: count }, (_, i) => photo(i + 1)),
})

function render(requirement: Requirement) {
  const client = new QueryClient()
  return renderToStaticMarkup(
    createElement(QueryClientProvider, { client },
      createElement(AuthContext.Provider, { value: { session: null, user: null, loading: false } },
        createElement(MemoryRouter, null,
          createElement(DocumentPhotos, { requirement, queryKey: ['roadmap-documents'] })))),
  )
}

test('checkPhoto accepts JPEG, PNG and WebP up to 5 MB', () => {
  assert.equal(photosMod.checkPhoto({ type: 'image/jpeg', size: 1 }), null)
  assert.equal(photosMod.checkPhoto({ type: 'image/webp', size: 5 * 1024 * 1024 }), null)
  assert.equal(photosMod.checkPhoto({ type: 'image/heic', size: 1 }), 'type')
  assert.equal(photosMod.checkPhoto({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }), 'size')
})

test('fitLongSide caps the long side at 2000 px and never enlarges', () => {
  assert.deepEqual(photosMod.fitLongSide(4000, 3000), { width: 2000, height: 1500 })
  assert.deepEqual(photosMod.fitLongSide(3000, 4000), { width: 1500, height: 2000 })
  assert.deepEqual(photosMod.fitLongSide(800, 600), { width: 800, height: 600 })
})

test('uploadMessage maps server answers to the row messages', () => {
  assert.equal(photosMod.uploadMessage(new Error('offline')), 'failed')
  assert.equal(photosMod.uploadMessage(new ApiError(503, '')), 'failed')
  assert.equal(photosMod.uploadMessage(new ApiError(403, '')), 'guest')
  assert.equal(photosMod.uploadMessage(new ApiError(400, 'Choose a JPEG, PNG or WebP photo.')), 'type')
  assert.equal(photosMod.uploadMessage(new ApiError(400, 'Choose one JPEG, PNG or WebP photo, up to 5 MB.')), 'size')
  assert.equal(photosMod.uploadMessage(new ApiError(400, 'You can save up to 5 photos per document.')), null)
})

test('no photos: only the Add photo button and a picker without capture', () => {
  const html = render(lease(0))
  assert.match(html, /Add photo/)
  assert.doesNotMatch(html, /Photos of/)
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp"/)
  assert.doesNotMatch(html, /capture/)
  assert.doesNotMatch(html, /type="checkbox"/)
})

test('saved photos show as named thumbnails, oldest first, with Add photo under them', () => {
  const html = render(lease(3))
  assert.match(html, /aria-label="Photos of Contract of lease or land title"/)
  assert.match(html, /Open photo 1 of 3, Contract of lease or land title[\s\S]*Open photo 3 of 3/)
  assert.match(html, /src="https:\/\/storage.test\/p1"/)
  assert.match(html, /Add photo/)
})

test('five photos replace Add photo with the limit line', () => {
  const html = render(lease(5))
  assert.match(html, /5 photos added\. That&#x27;s the most for one document\./)
  assert.doesNotMatch(html, /Add photo/)
})
