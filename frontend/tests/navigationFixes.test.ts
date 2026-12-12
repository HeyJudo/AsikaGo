import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loaderStage } from '../src/components/loaderStage.ts'
import { parseDraft } from '../src/features/assessment/draft.ts'
import { askButtonVisible, coversControl } from '../src/features/assistant/chat.ts'

test('the loader explains a cold start after 5 s and offers Retry after 60 s', () => {
  assert.equal(loaderStage(0), 'loading')
  assert.equal(loaderStage(4_999), 'loading')
  assert.equal(loaderStage(5_000), 'waking')
  assert.equal(loaderStage(59_999), 'waking')
  assert.equal(loaderStage(60_000), 'slow')
})

test('an onboarding draft survives a round trip and rejects anything malformed', () => {
  const draft = {
    values: { businessName: 'Aling Nena Store', businessType: 'Sole Proprietorship', categoryId: 'retail', registrationStatus: '' },
    description: 'sari-sari store',
  }
  assert.deepEqual(parseDraft(JSON.stringify(draft)), draft)
  assert.equal(parseDraft(null), null)
  assert.equal(parseDraft('not json'), null)
  assert.equal(parseDraft(JSON.stringify({ values: { businessName: 1 }, description: '' })), null)
  assert.equal(parseDraft(JSON.stringify({ ...draft, description: 5 })), null)
})

test('the Ask button hides while scrolling down and returns on scroll up or at the bottom', () => {
  const page = { scrollHeight: 2000, viewport: 800 } // bottom is at y = 1200
  assert.equal(askButtonVisible(true, 0, 0, page), true, 'no movement keeps the current state')
  assert.equal(askButtonVisible(true, 100, 300, page), false, 'scrolling down hides it')
  assert.equal(askButtonVisible(false, 300, 302, page), false, 'a tiny wobble changes nothing')
  assert.equal(askButtonVisible(false, 300, 200, page), true, 'scrolling up shows it')
  assert.equal(askButtonVisible(false, 1000, 1195, page), true, 'at the bottom the reserved space keeps it clear')
  assert.equal(askButtonVisible(true, 0, 0, { scrollHeight: 600, viewport: 800 }), true, 'a page that does not scroll keeps it')
})

test('the Ask button counts as covering small controls, not tall cards or edges', () => {
  const button = { left: 160, top: 712, width: 184, height: 52 }
  assert.equal(coversControl(button, { left: 32, top: 700, width: 297, height: 48 }), true, 'a full-width button row')
  assert.equal(coversControl(button, { left: 860, top: 740, width: 368, height: 80 }), false, 'elsewhere on the page')
  assert.equal(coversControl(button, { left: 32, top: 650, width: 297, height: 146 }), false, 'a roadmap step card stays tappable around it')
  assert.equal(coversControl(button, { left: 32, top: 664, width: 297, height: 58 }), true, '10 px of overlap counts')
  assert.equal(coversControl(button, { left: 32, top: 664, width: 297, height: 56 }), false, '8 px is only an edge')
})
