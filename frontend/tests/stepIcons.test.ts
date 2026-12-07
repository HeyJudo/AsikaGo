import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type ViteDevServer } from 'vite'

const SEED_STEP_IDS = [
  '44444444-4444-4444-4444-00000000001a',
  '44444444-4444-4444-4444-00000000001b',
  '44444444-4444-4444-4444-000000000002',
  '44444444-4444-4444-4444-000000000003',
  '44444444-4444-4444-4444-000000000004',
  '44444444-4444-4444-4444-000000000005',
  '44444444-4444-4444-4444-000000000006',
  '44444444-4444-4444-4444-000000000007',
  '44444444-4444-4444-4444-000000000008',
  '44444444-4444-4444-4444-000000000009',
  '44444444-4444-4444-4444-00000000010a',
  '44444444-4444-4444-4444-00000000010b',
]

let server: ViteDevServer
let mod: typeof import('../src/features/roadmap/stepIcons')

before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  mod = await server.ssrLoadModule('/src/features/roadmap/stepIcons.ts')
})

after(async () => {
  await server?.close()
})

test('every seed step id has its own icon', () => {
  for (const id of SEED_STEP_IDS) {
    assert.notEqual(mod.stepIcon(id), mod.FALLBACK_STEP_ICON, `expected icon for ${id}`)
  }
})

test('unknown id gets the fallback', () => {
  assert.equal(mod.stepIcon('00000000-0000-0000-0000-000000000000'), mod.FALLBACK_STEP_ICON)
})

test('ids match regardless of case', () => {
  for (const id of SEED_STEP_IDS) {
    assert.equal(mod.stepIcon(id.toUpperCase()), mod.stepIcon(id), `case mismatch for ${id}`)
  }
})
