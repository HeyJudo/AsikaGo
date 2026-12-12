// Turns docs/design/piko/scene.rml (the Rive source of truth) into src/components/piko/piko-data.ts.
// Run: node scripts/piko-export.mjs          (writes the file)
//      node scripts/piko-export.mjs --check  (exit 1 if the committed file is stale)
import { readFileSync, writeFileSync } from 'node:fs'

const SCENE = new URL('../../docs/design/piko/scene.rml', import.meta.url)
const OUT = new URL('../src/components/piko/piko-data.ts', import.meta.url)
const BOARDS = { Piko: 'full', 'Piko face': 'face' }

// ponytail: regex tokenizer, enough for the flat machine-written RML the Rive CLI emits.
function parse(text) {
  const root = { tag: '#root', attrs: {}, children: [] }
  const stack = [root]
  for (const [, close, tag, rawAttrs, selfClose] of text.matchAll(/<(\/?)([A-Za-z]+)([^>]*?)(\/?)>/g)) {
    if (close) {
      stack.pop()
      continue
    }
    const attrs = Object.fromEntries([...rawAttrs.matchAll(/(\w+)="([^"]*)"/g)].map(([, k, v]) => [k, v]))
    const el = { tag, attrs, children: [] }
    stack.at(-1).children.push(el)
    if (!selfClose) stack.push(el)
  }
  return root
}

const num = (v, fallback = 0) => (v === undefined ? fallback : Number(v))
const pt = (x, y) => `${+x.toFixed(3)} ${+y.toFixed(3)}`

function color(argb) {
  const alpha = parseInt(argb.slice(0, 2), 16) / 255
  return { color: `#${argb.slice(2)}`, alpha: +alpha.toFixed(3) }
}

function pointsPath(el) {
  const verts = el.children.map(({ tag, attrs: a }) => {
    const p = [num(a.x), num(a.y)]
    const along = (rot, dist) => [p[0] + Math.cos(rot) * dist, p[1] + Math.sin(rot) * dist]
    switch (tag) {
      case 'CubicDetachedVertex':
        return { p, in: along(num(a.inRotation), num(a.inDistance)), out: along(num(a.outRotation), num(a.outDistance)) }
      case 'CubicMirroredVertex':
        return { p, in: along(num(a.rotation), -num(a.distance)), out: along(num(a.rotation), num(a.distance)) }
      case 'CubicAsymmetricVertex':
        return { p, in: along(num(a.rotation), -num(a.inDistance)), out: along(num(a.rotation), num(a.outDistance)) }
      case 'StraightVertex':
        if (num(a.radius)) throw new Error('StraightVertex radius is not supported')
        return { p, in: p, out: p }
      default:
        throw new Error(`Unknown vertex ${tag}`)
    }
  })
  const seg = (a, b) => `C${pt(...a.out)} ${pt(...b.in)} ${pt(...b.p)}`
  let d = `M${pt(...verts[0].p)}`
  for (let i = 1; i < verts.length; i++) d += seg(verts[i - 1], verts[i])
  // Rive paths are open unless isClosed="true".
  if (el.attrs.isClosed === 'true') d += `${seg(verts.at(-1), verts[0])}Z`
  return d
}

function ellipse({ attrs: a }) {
  const rx = num(a.width) / 2
  const ry = num(a.height) / 2
  const cx = (0.5 - num(a.originX, 0.5)) * num(a.width)
  const cy = (0.5 - num(a.originY, 0.5)) * num(a.height)
  return `M${pt(cx - rx, cy)}A${pt(rx, ry)} 0 1 0 ${pt(cx + rx, cy)}A${pt(rx, ry)} 0 1 0 ${pt(cx - rx, cy)}Z`
}

function rectangle({ attrs: a }) {
  const w = num(a.width)
  const h = num(a.height)
  const x0 = -num(a.originX, 0.5) * w
  const y0 = -num(a.originY, 0.5) * h
  // Rive links all four corners to cornerRadiusTL by default.
  const r = Math.min(num(a.cornerRadiusTL), w / 2, h / 2)
  const arc = (x, y) => `A${pt(r, r)} 0 0 1 ${pt(x, y)}`
  return `M${pt(x0 + r, y0)}H${+(x0 + w - r).toFixed(3)}${arc(x0 + w, y0 + r)}V${+(y0 + h - r).toFixed(3)}${arc(x0 + w - r, y0 + h)}H${+(x0 + r).toFixed(3)}${arc(x0, y0 + h - r)}V${+(y0 + r).toFixed(3)}${arc(x0 + r, y0)}Z`
}

const PATHS = { PointsPath: pointsPath, Ellipse: ellipse, Rectangle: rectangle }

function node(el, names) {
  const a = el.attrs
  const out = {
    name: a.name,
    x: num(a.x), y: num(a.y), rotation: num(a.rotation),
    scaleX: num(a.scaleX, 1), scaleY: num(a.scaleY, 1), opacity: num(a.opacity, 1),
    children: [],
  }
  if (a.id) names.set(a.id, a.name)
  if (el.tag === 'Shape') {
    const shape = { d: el.children.filter((c) => PATHS[c.tag]).map((c) => PATHS[c.tag](c)).join('') }
    for (const paint of el.children.filter((c) => c.tag === 'Fill' || c.tag === 'Stroke')) {
      const { color: hex, alpha } = color(paint.children[0].attrs.colorValue)
      if (paint.tag === 'Fill') {
        shape.fill = hex
        if (alpha < 1) shape.fillOpacity = alpha
      } else {
        shape.stroke = { color: hex, width: num(paint.attrs.thickness, 1), cap: paint.attrs.cap ?? 'butt' }
      }
    }
    out.shape = shape
  }
  for (const child of el.children) {
    if (child.tag === 'Node' || child.tag === 'Shape') out.children.push(node(child, names))
    if (child.tag === 'ClippingShape') out.clipSource = child.attrs.sourceId
  }
  // Rive's first child is frontmost, SVG paints later siblings on top: store children back to front.
  out.children.reverse()
  return out
}

function resolveClips(n, names, parent) {
  if (n.clipSource) {
    const source = names.get(n.clipSource)
    if (!parent?.children.some((s) => s.name === source)) throw new Error(`${n.name}: clip source ${source} must be a sibling`)
    n.clipBy = source
    delete n.clipSource
  }
  for (const c of n.children) resolveClips(c, names, n)
}

function animation(el, names) {
  if (num(el.attrs.fps, 60) !== 60) throw new Error(`${el.attrs.name}: only 60 fps is supported`)
  const tracks = []
  for (const obj of el.children) {
    for (const prop of obj.children) {
      tracks.push({
        node: names.get(obj.attrs.objectId),
        prop: prop.attrs.property,
        keys: prop.children.map(({ attrs: k, children }) => {
          let ease
          if (k.interpolationType === 'hold') ease = 'hold'
          else if (k.interpolationType === 'cubic') ease = ['x1', 'y1', 'x2', 'y2'].map((p) => num(children[0].attrs[p]))
          else throw new Error(`Unknown interpolation ${k.interpolationType}`)
          return { frame: num(k.frame), value: num(k.value), ease }
        }),
      })
    }
  }
  return { name: el.attrs.name, frames: num(el.attrs.duration), loop: el.attrs.loopValue === 'loop', tracks }
}

function generate() {
  const doc = parse(readFileSync(SCENE, 'utf8'))
  const data = {}
  for (const board of doc.children[0].children.filter((c) => c.tag === 'Artboard')) {
    const names = new Map()
    const root = node({ tag: 'Node', attrs: { name: 'artboard' }, children: board.children }, names)
    resolveClips(root, names)
    const anims = Object.fromEntries(board.children.filter((c) => c.tag === 'LinearAnimation').map((c) => [c.attrs.name, animation(c, names)]))
    data[BOARDS[board.attrs.name]] = { width: num(board.attrs.width), height: num(board.attrs.height), root, anims }
  }
  return `// Generated by scripts/piko-export.mjs from docs/design/piko/scene.rml. Do not edit.
// Children are stored back to front (SVG paint order). Rotation is in radians, frames are at 60 fps.
export type Ease = 'hold' | readonly [number, number, number, number]
export type Key = { frame: number; value: number; ease: Ease }
export type Prop = 'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'opacity'
export type Track = { node: string; prop: Prop; keys: Key[] }
export type Anim = { name: string; frames: number; loop: boolean; tracks: Track[] }
export type PikoShape = { d: string; fill?: string; fillOpacity?: number; stroke?: { color: string; width: number; cap: string } }
export type PikoNode = {
  name: string; x: number; y: number; rotation: number; scaleX: number; scaleY: number; opacity: number
  shape?: PikoShape; clipBy?: string; children: PikoNode[]
}
export type Artboard = { width: number; height: number; root: PikoNode; anims: Record<string, Anim> }

export const PIKO: { full: Artboard; face: Artboard } = ${JSON.stringify(data)}
`
}

const output = generate()
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') !== output) {
    console.error('piko-data.ts is stale. Run: node scripts/piko-export.mjs')
    process.exit(1)
  }
} else {
  writeFileSync(OUT, output)
}
