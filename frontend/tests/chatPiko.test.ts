import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'

let server: ViteDevServer
let ChatPiko: typeof import('../src/features/assistant/AskChat.tsx').ChatPiko

before(async () => {
  process.env.VITE_SUPABASE_URL ??= 'http://localhost'
  process.env.VITE_SUPABASE_ANON_KEY ??= 'test-anon-key'
  server = await createServer({ server: { middlewareMode: true, watch: null, ws: false } })
  ChatPiko = (await server.ssrLoadModule('/src/features/assistant/AskChat.tsx')).ChatPiko
})
after(async () => { await server?.close() })

const render = (props: Parameters<typeof ChatPiko>[0]) => renderToStaticMarkup(createElement(ChatPiko, props))
const pupil = (html: string) => html.match(/<g data-node="PupilLeft" transform="([^"]+)"/)?.[1]

test('Piko head sits on the brand tint, not gold', () => {
  const html = render({ className: 'size-10 rounded-xl' })
  assert.match(html, /^<span[^>]*class="[^"]*bg-brand\/10[^"]*size-10 rounded-xl/)
  assert.match(html, /viewBox="0 0 800 800"/)
  assert.doesNotMatch(html, /bg-gold/)
})

test('the newest answer thinks while streaming, then idles', () => {
  assert.match(render({ streaming: true }), /data-mood="2"/)
  assert.match(render({}), /data-mood="0"/)
})

test('older answers show the still pose', () => {
  // Face still looks ahead (39, 9). Face idle starts at (37, 6).
  assert.equal(pupil(render({ older: true })), 'translate(39 9) rotate(0) scale(1 1)')
  assert.equal(pupil(render({})), 'translate(37 6) rotate(0) scale(1 1)')
})

test('the chat uses Piko for every assistant icon and only the last answer moves', () => {
  const source = readFileSync(new URL('../src/features/assistant/AskChat.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /Sparkles/)
  // Header avatar and one per answer. The empty state has no second Piko.
  assert.equal(source.match(/<ChatPiko /g)?.length, 2)
  assert.match(source, /<ChatPiko older=\{index !== turns\.length - 1\} streaming=\{turn\.status === 'streaming'\}/)
})
