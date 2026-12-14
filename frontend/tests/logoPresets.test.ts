import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { LOGO_PRESETS, presetsFor } from '../src/features/assessment/logoPresets.ts'

const ids = LOGO_PRESETS.map(p => p.id).sort()

test('every preset has an SVG file and every SVG is a preset', () => {
  const files = readdirSync(new URL('../src/assets/logo-presets/', import.meta.url))
    .filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, '')).sort()
  assert.deepEqual(files, ids)
})

test('presets match the names the backend accepts', () => {
  const cs = readFileSync(new URL('../../backend/src/AsikaGo.Api/Features/Assessment/AssessmentRecords.cs', import.meta.url), 'utf8')
  const block = cs.slice(cs.indexOf('class BusinessLogos'))
  const backend = [...block.matchAll(/"([a-z-]+)"/g)].map(m => m[1]).sort()
  assert.deepEqual(backend, ids)
})

test("the owner's category comes first", () => {
  const ordered = presetsFor('Services')
  assert.deepEqual(ordered.slice(0, 4).map(p => p.category), ['Services', 'Services', 'Services', 'Services'])
  assert.equal(ordered.length, LOGO_PRESETS.length)
  assert.equal(presetsFor('Unknown')[0].id, LOGO_PRESETS[0].id)
})
