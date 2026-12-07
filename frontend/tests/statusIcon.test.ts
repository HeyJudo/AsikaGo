import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let StatusIcon: typeof import('../src/components/StatusIcon').StatusIcon
let runGuardedMotion: typeof import('../src/components/StatusIcon').runGuardedMotion

before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  const mod = await server.ssrLoadModule('/src/components/StatusIcon.tsx')
  StatusIcon = mod.StatusIcon
  runGuardedMotion = mod.runGuardedMotion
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

test('newer play cancels earlier reset to initial', async () => {
  const resolvers: Array<() => void> = []
  const sets: string[] = []
  const controls = {
    start: () => new Promise<void>((resolve) => { resolvers.push(resolve) }),
    set: (v: string) => { sets.push(v) },
  }
  const genRef = { current: 0 }

  const p1 = runGuardedMotion(controls, genRef)
  const p2 = runGuardedMotion(controls, genRef)

  resolvers[0]()
  await p1
  assert.deepEqual(sets, [])

  resolvers[1]()
  await p2
  assert.deepEqual(sets, ['initial'])
})
