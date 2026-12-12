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

const celebrate = (big: boolean) => renderToStaticMarkup(createElement(mod.StepCelebration, { big, onEnd: () => {} }))

test('every step done plays the big cheer with confetti, large, over a soft backdrop', () => {
  for (const big of [false, true]) {
    const html = celebrate(big)
    assert.match(html, /aria-hidden="true"/)
    assert.match(html, /<svg[^>]*viewBox="0 0 1200 1300"[^>]*data-cue="bigCheer"/)
    assert.match(html, /<svg[^>]*class="[^"]*w-\[min\(90vw,26rem\)\]/)
    assert.match(html, /data-celebration="[a-z]+"[^>]*class="[^"]*bg-cream\//)
    assert.doesNotMatch(html, /M-18 1 L-5 14 L19 -12/)
  }
})

test('only the last step adds the screen-wide confetti burst', () => {
  assert.match(celebrate(false), /data-celebration="cheer"/)
  assert.doesNotMatch(celebrate(false), /data-burst/)
  assert.match(celebrate(true), /data-celebration="big"/)
  assert.ok((celebrate(true).match(/data-burst/g) ?? []).length >= 24)
})

test('the overlay wraps the 2.9 s Rive big cheer with a 0.1 s fade in and 0.2 s fade out', () => {
  assert.equal(mod.CELEBRATION_SECONDS, 3.2)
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
