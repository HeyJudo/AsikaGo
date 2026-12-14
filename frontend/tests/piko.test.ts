import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'
import { PIKO } from '../src/components/piko/piko-data.ts'
import { samplePose } from '../src/components/piko/pikoMotion.ts'

let server: ViteDevServer
let Piko: typeof import('../src/components/piko/Piko.tsx').Piko
let BusinessPiko: typeof import('../src/components/piko/BusinessPiko.tsx').BusinessPiko

before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  Piko = (await server.ssrLoadModule('/src/components/piko/Piko.tsx')).Piko
  BusinessPiko = (await server.ssrLoadModule('/src/components/piko/BusinessPiko.tsx')).BusinessPiko
})
after(async () => { await server?.close() })

const render = (props: Parameters<typeof Piko>[0] = {}) => renderToStaticMarkup(createElement(Piko, props))

function transformOf(html: string, node: string) {
  return html.match(new RegExp(`<g data-node="${node}" transform="([^"]+)"`))?.[1]
}

test('renders one decorative svg sized to its artboard', () => {
  const html = render()
  assert.equal(html.match(/<svg/g)?.length, 1)
  assert.match(html, /<svg[^>]*aria-hidden="true"/)
  assert.match(html, /<svg[^>]*viewBox="0 0 1200 1300"/)
  assert.match(html, /<svg[^>]*data-mood="0"/)
  assert.match(render({ board: 'face' }), /viewBox="0 0 800 800"/)
  assert.match(render({ mood: 2 }), /data-mood="2"/)
})

test('first paint is Idle frame 0, so the server pose matches the animation start', () => {
  // PupilLeft is one of the few nodes whose Idle frame 0 differs from the setup pose (39, 9).
  const pose = samplePose(PIKO.full.anims['Idle'], 0)
  assert.deepEqual([pose.get('PupilLeft.x'), pose.get('PupilLeft.y')], [37, 6])
  assert.equal(transformOf(render(), 'PupilLeft'), 'translate(37 6) rotate(0) scale(1 1)')
})

test('still renders the Still pose', () => {
  // Still looks straight ahead: PupilLeft back at (39, 9) instead of Idle's (37, 6).
  assert.equal(transformOf(render({ still: true }), 'PupilLeft'), 'translate(39 9) rotate(0) scale(1 1)')
})

test('pupils are clipped by a copy of the eye white', () => {
  const html = render({ board: 'face' })
  assert.match(html, /<clipPath id="[^"]+"><path data-node="WhiteRight"/)
  assert.match(html, /<g clip-path="url\(#[^"]+\)"><g data-node="PupilRight"/)
})

test('freezing remounts the drawing, so no part keeps its last animated pose', async () => {
  // The loop writes transforms outside React; React would only rewrite the attributes whose props changed.
  // Checked in a browser: without the key, Head, Tag and Piko stayed mid-move after still turned on.
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../src/components/piko/Piko.tsx', import.meta.url), 'utf8')
  assert.match(source, /<svg[^>]*\bkey=\{frozen \? 'still' : 'live'\}/)
})

test('BusinessPiko is the face only, cued with its progress reaction, sized by className', () => {
  const html = renderToStaticMarkup(createElement(BusinessPiko, { reaction: 'hop', className: 'size-12' }))
  assert.match(html, /<svg[^>]*viewBox="0 0 800 800"/)
  assert.match(html, /<svg[^>]*data-cue="hop"/)
  assert.match(html, /<span[^>]*class="[^"]*size-12/)
  assert.doesNotMatch(html, /data-node="Body"/)
  // Without progress there is no reaction to play.
  assert.doesNotMatch(renderToStaticMarkup(createElement(BusinessPiko, {})), /data-cue=/)
})

test('a cue that arrives after mount is queued for the loop, and an unchanged cue is not replayed', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../src/components/piko/Piko.tsx', import.meta.url), 'utf8')
  assert.match(source, /if \(cue === lastCue\.current\) return\s+lastCue\.current = cue\s+cueRef\.current = cue/)
})
