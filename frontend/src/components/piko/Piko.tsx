import { useEffect, useId, useMemo, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import { PIKO, type PikoNode } from './piko-data.ts'
import { animName, BLINK_FOR, cueState, mixPose, nextState, samplePose, type Board, type Cue, type IdleVariant, type PikoState, type Pose } from './pikoMotion.ts'

type Mood = 0 | 1 | 2
type From = { state: PikoState; start: number } | { pose: Pose }

const FRAMES_PER_MS = 60 / 1000
const deg = (radians: number) => (radians * 180) / Math.PI

function transform(n: PikoNode, pose: Pose) {
  const v = (prop: string, base: number) => pose.get(`${n.name}.${prop}`) ?? base
  return `translate(${v('x', n.x)} ${v('y', n.y)}) rotate(${deg(v('rotation', n.rotation))}) scale(${v('scaleX', n.scaleX)} ${v('scaleY', n.scaleY)})`
}

function flatten(n: PikoNode, out = new Map<string, PikoNode>()) {
  out.set(n.name, n)
  for (const c of n.children) flatten(c, out)
  return out
}
const NODES = { full: flatten(PIKO.full.root), face: flatten(PIKO.face.root) }
const KEYED = {
  full: new Set(Object.values(PIKO.full.anims).flatMap((a) => a.tracks.map((t) => t.node))),
  face: new Set(Object.values(PIKO.face.anims).flatMap((a) => a.tracks.map((t) => t.node))),
}

// Piko, drawn from docs/design/piko/scene.rml and moved exactly like the Rive state machine.
// Sizing comes from className. Decorative only: hidden from screen readers, takes no taps.
export function Piko({ board = 'full', mood = 0, cue, idle = 0, still = false, className }: {
  board?: Board
  mood?: Mood
  cue?: Cue
  idle?: IdleVariant
  still?: boolean
  className?: string
}) {
  const art = PIKO[board]
  const reducedMotion = useReducedMotion()
  const frozen = still || !!reducedMotion
  const svgRef = useRef<SVGSVGElement>(null)
  const moodRef = useRef(mood)
  useEffect(() => { moodRef.current = mood }, [mood])
  const cueRef = useRef(cue)
  // A cue that arrives later (data loaded after mount) still plays. The same cue does not replay on re-render.
  const lastCue = useRef(cue)
  useEffect(() => {
    if (cue === lastCue.current) return
    lastCue.current = cue
    cueRef.current = cue
  }, [cue])
  const uid = useId().replace(/[^\w-]/g, '')
  const firstPose = useMemo(() => samplePose(art.anims[animName(board, frozen ? 'still' : 'idle', idle)], 0), [art, board, frozen, idle])

  useEffect(() => {
    if (frozen || !svgRef.current) return
    const els = new Map<string, Element[]>()
    for (const el of Array.from(svgRef.current.querySelectorAll('[data-node]'))) {
      const name = el.getAttribute('data-node')!
      if (KEYED[board].has(name)) els.set(name, [...(els.get(name) ?? []), el])
    }
    const animOf = (state: PikoState) => art.anims[animName(board, state, idle)]
    const blink = art.anims[BLINK_FOR[board]]
    const t0 = performance.now()
    let state: PikoState = 'idle'
    let start = t0
    let from: From | null = null
    let mixStart = 0
    let mixMs = 0
    let last: Pose = firstPose
    let raf = 0

    const tick = (now: number) => {
      const anim = animOf(state)
      const ended = !anim.loop && (now - start) * FRAMES_PER_MS >= anim.frames
      const pending = cueRef.current
      const cueMove = pending ? cueState(board, state, pending) : null
      if (cueMove || state !== 'greet') cueRef.current = undefined
      const move = cueMove || nextState(board, state, moodRef.current, ended)
      if (move) {
        // Rive keeps the outgoing animation playing while it mixes. If a mix is interrupted, mix from the pose on screen.
        from = now - mixStart < mixMs ? { pose: last } : { state, start }
        state = move.to
        start = now
        mixStart = now
        mixMs = move.mixMs
      }
      let pose = samplePose(animOf(state), (now - start) * FRAMES_PER_MS)
      if (from && now - mixStart < mixMs) {
        const fromPose = 'pose' in from ? from.pose : samplePose(animOf(from.state), (now - from.start) * FRAMES_PER_MS)
        const p = (now - mixStart) / mixMs
        pose = mixPose(fromPose, pose, p * p * (3 - 2 * p))
      }
      last = pose
      // The Blink layer sits above the Pose layer, so its keys win.
      const shown = new Map([...pose, ...samplePose(blink, (now - t0) * FRAMES_PER_MS)])
      for (const [name, list] of els) {
        const n = NODES[board].get(name)!
        const t = transform(n, shown)
        const o = String(shown.get(`${name}.opacity`) ?? n.opacity)
        for (const el of list) {
          el.setAttribute('transform', t)
          if (el.tagName === 'g') el.setAttribute('opacity', o)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [art, board, frozen, firstPose, idle])

  function draw(n: PikoNode, key = 0): React.ReactNode {
    return (
      <g key={key} data-node={n.name} transform={transform(n, firstPose)} opacity={firstPose.get(`${n.name}.opacity`) ?? n.opacity}>
        {n.shape && (
          <path d={n.shape.d} fill={n.shape.fill ?? 'none'} fillOpacity={n.shape.fillOpacity}
            stroke={n.shape.stroke?.color} strokeWidth={n.shape.stroke?.width} strokeLinecap={n.shape.stroke?.cap as 'round' | undefined} />
        )}
        {n.children.map((c, i) => {
          if (!c.clipBy) return draw(c, i)
          const source = n.children.find((s) => s.name === c.clipBy)!
          const id = `${uid}-${c.name}`
          return (
            <g key={i}>
              <clipPath id={id}><path data-node={source.name} transform={transform(source, firstPose)} d={source.shape!.d} /></clipPath>
              <g clipPath={`url(#${id})`}>{draw(c)}</g>
            </g>
          )
        })}
      </g>
    )
  }

  return (
    <svg key={frozen ? 'still' : 'live'} ref={svgRef} viewBox={`0 0 ${art.width} ${art.height}`} aria-hidden="true" focusable="false" data-mood={mood} data-cue={cue}
      className={cn('pointer-events-none select-none', className)}>
      {draw(art.root)}
    </svg>
  )
}
