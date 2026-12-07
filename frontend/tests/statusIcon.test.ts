import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let StatusIcon: typeof import('../src/components/StatusIcon').StatusIcon

before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const mod = await server.ssrLoadModule('/src/components/StatusIcon.tsx')
  StatusIcon = mod.StatusIcon
})

after(async () => {
  await server?.close()
})

test('renders without window', () => {
  for (const kind of ['done', 'next', 'mayNotApply'] as const) {
    const html = renderToStaticMarkup(createElement(StatusIcon, { kind }))
    assert.match(html, /<svg/, `expected svg for ${kind}`)
  }
})

test('hidden when no label', () => {
  const html = renderToStaticMarkup(createElement(StatusIcon, { kind: 'next' }))
  assert.match(html, /aria-hidden="true"/)
})

test('labelled when label given', () => {
  const html = renderToStaticMarkup(createElement(StatusIcon, { kind: 'done', label: 'Done' }))
  assert.match(html, /aria-label="Done"/)
  assert.match(html, /role="img"/)
  assert.doesNotMatch(html, /aria-hidden="true"/)
})
