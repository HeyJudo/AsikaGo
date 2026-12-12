import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer, type ViteDevServer } from 'vite'
import type { RoadmapResponse } from '../src/lib/queries.ts'

let server: ViteDevServer
let mod: typeof import('../src/features/roadmap/StepCelebration.tsx')

before(async () => {
  // supabase.ts throws at import without these; the fake fetch below answers every call
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  mod = await server.ssrLoadModule('/src/features/roadmap/StepCelebration.tsx') as typeof mod
})
after(async () => { await server?.close() })

const roadmap = (statuses: string[]) => ({
  steps: statuses.map((status, i) => ({ number: i + 1, status })),
}) as unknown as RoadmapResponse

test('step done shows Piko cheering instead of the check burst', () => {
  const html = renderToStaticMarkup(createElement(mod.StepCelebration, { big: false, onEnd: () => {} }))
  assert.match(html, /data-celebration="cheer"/)
  assert.match(html, /aria-hidden="true"/)
  assert.match(html, /<svg[^>]*viewBox="0 0 1200 1300"/)
  assert.doesNotMatch(html, /M-18 1 L-5 14 L19 -12/)
  assert.match(renderToStaticMarkup(createElement(mod.StepCelebration, { big: true, onEnd: () => {} })), /data-celebration="big"/)
})

test('overlay lengths wrap the Rive cheers: 1.1 s and 2.9 s plus fades', () => {
  assert.deepEqual(mod.CELEBRATION_SECONDS, { cheer: 1.4, big: 3.2 })
})

test('the big cheer plays only when this was the last step left', () => {
  assert.equal(mod.isLastStep(roadmap(['Completed', 'InProgress']), 2), true)
  assert.equal(mod.isLastStep(roadmap(['Completed', 'Completed']), 2), true)
  assert.equal(mod.isLastStep(roadmap(['NotStarted', 'InProgress']), 2), false)
  assert.equal(mod.isLastStep(roadmap(['Completed', 'NotStarted', 'Completed']), 1), false)
})

test('without a cached roadmap the normal cheer plays', () => {
  assert.equal(mod.isLastStep(undefined, 1), false)
  assert.equal(mod.isLastStep(null, 1), false)
})

test('saving a step as done updates the cached roadmap, so Next step knows it is the last one', async () => {
  const { useUpdateStepStatus } = await server.ssrLoadModule('/src/lib/queries.ts') as typeof import('../src/lib/queries.ts')
  const client = new QueryClient()
  client.setQueryData(['roadmap'], roadmap(['Completed', 'NotStarted', 'NotStarted']))
  const realFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response(null, { status: 204 })) as typeof fetch
  try {
    let save!: (completed: boolean) => Promise<void>
    function Probe() { save = useUpdateStepStatus(2).mutateAsync; return null }
    renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Probe)))
    await save(true)
    assert.equal(mod.isLastStep(client.getQueryData(['roadmap']), 3), true)
    // The totals on the roadmap page match the patched steps (same sums as RoadmapEndpoints.cs).
    const after = client.getQueryData<RoadmapResponse>(['roadmap'])!
    assert.deepEqual([after.completedSteps, after.progressPercent, after.nextStepNumber], [2, 66, 3])
    await save(false)
    assert.equal(mod.isLastStep(client.getQueryData(['roadmap']), 3), false)
  } finally {
    globalThis.fetch = realFetch
  }
})
