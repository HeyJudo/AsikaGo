import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applySuggestions, EMPTY_SUGGESTIONS, readSuggestions } from '../src/features/assessment/extraction.ts'

const options = { businessTypes: ['Sole Proprietorship', 'Partnership'], categories: [{ id: 'retail' }, { id: 'food' }] }
const values = { businessName: 'My shop', businessType: 'Sole Proprietorship', categoryId: 'retail', registrationStatus: 'Planning' }

test('a new extraction replaces AI answers independently and clears null fields', () => {
  const result = { businessType: null, categoryId: 'food' }
  assert.deepEqual(applySuggestions(values, result, {}), { ...values, businessType: '', categoryId: 'food' })
  assert.deepEqual(values, { businessName: 'My shop', businessType: 'Sole Proprietorship', categoryId: 'retail', registrationStatus: 'Planning' })
})

test('manual selections survive extraction even when they disagree with the latest suggestion', () => {
  assert.deepEqual(applySuggestions(values, { businessType: 'Partnership', categoryId: 'food' }, { businessType: true }), {
    ...values, categoryId: 'food',
  })
})

test('an intentionally cleared helper answer stays empty while an untouched category is filled', () => {
  assert.deepEqual(applySuggestions({ ...values, businessType: '' }, { businessType: 'Partnership', categoryId: 'food' }, { businessType: true }), {
    ...values, businessType: '', categoryId: 'food',
  })
})

test('Skip and failed requests clear AI answers, preserve manual answers, and leave unrelated fields alone', () => {
  assert.deepEqual(applySuggestions(values, EMPTY_SUGGESTIONS, { categoryId: true }), { ...values, businessType: '' })
  assert.deepEqual(applySuggestions(values, EMPTY_SUGGESTIONS, { businessType: true, categoryId: true }), values)
})

test('malformed or unknown suggestions cannot become form answers; valid partial results survive', () => {
  for (const result of [null, undefined, 'text', 42, {}, { businessType: 'not-sure', categoryId: 'unknown' }]) {
    assert.deepEqual(readSuggestions(result, options), EMPTY_SUGGESTIONS)
  }
  assert.deepEqual(readSuggestions({ businessType: 'Partnership', categoryId: 42 }, options), { businessType: 'Partnership', categoryId: null })
  assert.deepEqual(readSuggestions({ businessType: false, categoryId: 'food' }, options), { businessType: null, categoryId: 'food' })
})
