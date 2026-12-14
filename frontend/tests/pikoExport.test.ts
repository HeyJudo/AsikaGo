import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { PIKO, type PikoNode } from '../src/components/piko/piko-data.ts'

// Expected values are copied by hand from docs/design/piko/scene.rml.

function find(node: PikoNode, name: string): PikoNode | undefined {
  if (node.name === name) return node
  for (const child of node.children) {
    const hit = find(child, name)
    if (hit) return hit
  }
}

test('animation lengths and looping match scene.rml', () => {
  const full = PIKO.full.anims
  assert.equal(full['Idle'].frames, 240)
  assert.equal(full['Ask in'].frames, 78)
  assert.equal(full['Think'].frames, 180)
  assert.equal(full['Cheer'].frames, 66)
  assert.equal(full['Big cheer'].frames, 175)
  assert.equal(full['Blink'].frames, 270)
  assert.equal(full['Idle'].loop, true)
  assert.equal(full['Cheer'].loop, false)
  assert.equal(full['Big cheer'].loop, false)
  assert.equal(PIKO.face.anims['Face think'].frames, 180)
  assert.equal(PIKO.face.anims['Face blink'].frames, 270)
  assert.equal(PIKO.face.anims['Face hello'].frames, 90)
  assert.equal(PIKO.face.anims['Face hello'].loop, false)
  const face = PIKO.face.anims
  assert.deepEqual(
    ['Face curious', 'Face encourage', 'Face nod', 'Face hop', 'Face celebrate', 'Face idle glance', 'Face idle ear'].map((n) => [face[n].frames, face[n].loop]),
    [[100, false], [90, false], [96, false], [90, false], [160, false], [240, true], [240, true]],
  )
})

test('Idle head bob keys and ease are exact', () => {
  const track = PIKO.full.anims['Idle'].tracks.find((t) => t.node === 'Head' && t.prop === 'y')!
  assert.deepEqual(track.keys.map((k) => [k.frame, k.value]), [[0, -200], [66, -207], [126, -200], [186, -207], [240, -200]])
  assert.deepEqual(track.keys[0].ease, [0.42, 0, 0.58, 1])
})

test('hold keys stay hold', () => {
  const track = PIKO.full.anims['Idle'].tracks.find((t) => t.node === 'Piko' && t.prop === 'y')!
  assert.deepEqual(track.keys, [{ frame: 0, value: 1136, ease: 'hold' }])
})

test('artboards keep their size and setup pose', () => {
  assert.equal(PIKO.full.width, 1200)
  assert.equal(PIKO.full.height, 1300)
  assert.equal(PIKO.face.width, 800)
  const head = find(PIKO.full.root, 'Head')!
  assert.equal(head.x, -250)
  assert.equal(head.y, -200)
  assert.equal(find(PIKO.full.root, 'HappyRight')!.opacity, 0)
})

test('shapes carry SVG paint, and pupils are clipped by the eye white', () => {
  const white = find(PIKO.full.root, 'WhiteRight')!
  assert.equal(white.shape!.fill, '#FFFFFF')
  assert.match(white.shape!.d, /^M/)
  const stroke = find(PIKO.full.root, 'HappyRight')!.children[0].shape!.stroke!
  assert.deepEqual(stroke, { color: '#14215B', width: 20, cap: 'round' })
  assert.equal(find(PIKO.full.root, 'PupilRight')!.clipBy, 'WhiteRight')
})

test('generated file matches scene.rml', () => {
  const run = spawnSync(process.execPath, ['scripts/piko-export.mjs', '--check'], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
})
