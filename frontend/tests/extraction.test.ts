import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applySuggestions, EMPTY_SUGGESTIONS, extractionNextAction, readSuggestions, suggestionNotice } from '../src/features/assessment/extraction.ts'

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

test('a field still marked manual keeps its empty value while an untouched category is filled', () => {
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

test('the suggested banner shows only while the suggested answer is the selected one', () => {
  assert.equal(suggestionNotice('Partnership', 'Partnership', true), 'suggested')
  assert.equal(suggestionNotice('', 'Partnership', true), null)
  assert.equal(suggestionNotice('Sole Proprietorship', 'Partnership', true), null)
})

test('the quiet fallback shows only for an unanswered field with no suggestion after an attempt', () => {
  assert.equal(suggestionNotice('', null, true), 'fallback')
  assert.equal(suggestionNotice('Partnership', null, true), null)
  assert.equal(suggestionNotice('', null, false), null)
})

test('extraction stays on Describe only when the call succeeds with both fields null (D39)', () => {
  assert.equal(extractionNextAction(EMPTY_SUGGESTIONS, 'succeeded'), 'stay')
  assert.equal(extractionNextAction({ businessType: 'Sole Proprietorship', categoryId: null }, 'succeeded'), 'continue')
  assert.equal(extractionNextAction({ businessType: null, categoryId: 'retail' }, 'succeeded'), 'continue')
  assert.equal(extractionNextAction({ businessType: 'Sole Proprietorship', categoryId: 'retail' }, 'succeeded'), 'continue')
  assert.equal(extractionNextAction(EMPTY_SUGGESTIONS, 'failed'), 'continue')
})
