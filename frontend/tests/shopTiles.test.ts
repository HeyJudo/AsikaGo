import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LOGO_PRESETS } from '../src/features/assessment/logoPresets.ts'
import { SHOP_TILES, firstMissingStep, resolveShopTile } from '../src/features/assessment/shopTiles.ts'
import { parseDraft } from '../src/features/assessment/draft.ts'
import { assessmentStrings } from '../src/features/assessment/assessmentStrings.ts'

const categories = [
  { id: 'cat-food', name: 'Food and Beverage' },
  { id: 'cat-retail', name: 'Retail' },
  { id: 'cat-services', name: 'Services' },
]

test('SHOP_TILES defines the 6 shop templates with valid logo presets and Sole Proprietorship', () => {
  assert.equal(SHOP_TILES.length, 6)
  const validLogos = new Set(LOGO_PRESETS.map((p) => p.id))
  for (const tile of SHOP_TILES) {
    assert.equal(tile.businessType, 'Sole Proprietorship')
    assert.ok(validLogos.has(tile.logoPreset), `missing logo preset: ${tile.logoPreset}`)
    assert.equal(tile.tileCategory, tile.category === 'Food and Beverage' ? 'Food' : tile.category)
  }
  assert.deepEqual(
    SHOP_TILES.map((t) => [t.name, t.category, t.logoPreset]),
    [
      ['Sari-sari store', 'Retail', 'retail-sari-sari'],
      ['Carinderia', 'Food and Beverage', 'food-steaming-bowl'],
      ['Milk tea & coffee', 'Food and Beverage', 'food-coffee-cup'],
      ['Online seller', 'Retail', 'retail-parcel-box'],
      ['Barbershop', 'Services', 'services-barber'],
      ['Laundry', 'Services', 'services-laundry'],
    ],
  )
})

test('resolveShopTile maps a tile to businessType, categoryId and logoPreset', () => {
  const carinderia = SHOP_TILES.find((t) => t.id === 'carinderia')!
  assert.deepEqual(resolveShopTile(carinderia, categories), {
    businessType: 'Sole Proprietorship',
    categoryId: 'cat-food',
    logoPreset: 'food-steaming-bowl',
  })
  assert.deepEqual(resolveShopTile(carinderia, []), {
    businessType: 'Sole Proprietorship',
    categoryId: '',
    logoPreset: 'food-steaming-bowl',
  })
})

test('firstMissingStep returns the earliest empty required step or review when complete', () => {
  assert.equal(firstMissingStep({ businessType: '', categoryId: '', registrationStatus: '' }), 'type')
  assert.equal(firstMissingStep({ businessType: 'Sole Proprietorship', categoryId: '', registrationStatus: '' }), 'category')
  assert.equal(firstMissingStep({ businessType: 'Sole Proprietorship', categoryId: 'cat-retail', registrationStatus: '' }), 'status')
  assert.equal(firstMissingStep({ businessType: 'Sole Proprietorship', categoryId: 'cat-retail', registrationStatus: 'Planning' }), 'review')
})

test('parseDraft preserves an optional logoPreset without altering drafts that omit it', () => {
  const base = {
    values: { businessName: '', businessType: 'Sole Proprietorship', categoryId: 'cat-retail', registrationStatus: '' },
    description: '',
  }
  assert.deepEqual(parseDraft(JSON.stringify(base)), base)
  assert.deepEqual(parseDraft(JSON.stringify({ ...base, logoPreset: 'retail-sari-sari' })), {
    ...base,
    logoPreset: 'retail-sari-sari',
  })
})

test('assessmentStrings has full en/fil parity and keeps Filipino UI chrome free of "po"', () => {
  assert.deepEqual(Object.keys(assessmentStrings.fil).sort(), Object.keys(assessmentStrings.en).sort())
  for (const [key, value] of Object.entries(assessmentStrings.fil)) {
    if (typeof value === 'string') {
      assert.doesNotMatch(value, /\bpo\b/i, `Filipino string "${key}" should not contain "po"`)
    }
  }
  assert.equal(assessmentStrings.fil.introTitle, "Ano'ng negosyo mo?")
  assert.equal(assessmentStrings.fil.differentBusiness, 'Iba ang negosyo ko')
  assert.equal(assessmentStrings.fil.confirmBusiness, 'Ito ang negosyo ko')
})
