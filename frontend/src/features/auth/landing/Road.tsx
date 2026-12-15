import { useEffect, useId, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/utils'

// Stroke layers from the Pencil road, bottom to top: shoulder, asphalt, white edge lines, inner asphalt.
const LAYERS = [
  { color: 'var(--cream-deep)', width: 104 },
  { color: 'var(--navy)', width: 74 },
  { color: '#ffffff', width: 66 },
  { color: 'var(--navy)', width: 58 },
] as const

// Desktop road in Pencil page coordinates (1440 wide). Extends off the left edge (-560) so wide screens
// see a continuous road entering from the left instead of a rounded stub, then follows Hero B's Catmull-Rom
// curve [[120,818],[400,814],[600,818],[720,852],[740,930]] into the page road.
export const DESKTOP_ROAD =
  'M-560 818L120 818c46.7-.7 200-4 280-4 80 0 146.7-2.3 200 4 53.3 6.3 96.7 15.3 120 34C743.3 870.7 633.3 990 560 1060' +
  'c-73.3 70-216.7 156.7-260 210-43.3 53.3 0 73.3 0 110 0 36.7-20 53.3 0 110 20 56.7 23.3 168.3 120 230 96.7 61.7 345 101.7 460 140' +
  ' 115 38.3 191.7 58.3 230 90 38.3 31.7 0 66.7 0 100 0 33.3-3.3 63.3 0 100 3.3 36.7 8.3 71.7 20 120 11.7 48.3 53.3 113.3 50 170' +
  '-3.3 56.7-65 115-70 170-5 55 75 95 40 160-35 65-128.3 141.7-250 230-121.7 88.3-380 200-480 300-100 100-100 233.3-120 300' +
  '-20 66.7 0 66.7 0 100 0 33.3-20 40 0 100 20 60 70 193.3 120 260 50 66.7 134.2 101.7 180 140'

type Point = [number, number]
const bez = (p: Point[], t: number): Point => {
  const u = 1 - t
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [k.reduce((s, c, i) => s + c * p[i][0], 0), k.reduce((s, c, i) => s + c * p[i][1], 0)]
}

// The road narrows to a point where it meets the Biz pin. Continues the main road's last tangent.
function taperPath(width: number, curve: Point[]) {
  const n = 28
  const left: Point[] = []
  const right: Point[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const [x, y] = bez(curve, t)
    const [x2, y2] = bez(curve, Math.min(1, t + 0.01))
    const [x1, y1] = bez(curve, Math.max(0, t - 0.01))
    const len = Math.hypot(x2 - x1, y2 - y1) || 1
    const nx = -(y2 - y1) / len
    const ny = (x2 - x1) / len
    const half = (width / 2) * Math.pow(1 - t, 0.85)
    left.push([x + nx * half, y + ny * half])
    right.push([x - nx * half, y - ny * half])
  }
  const pts = [...left, ...right.reverse()]
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
}
const TAPER: Point[] = [
  [600, 4200],
  [668.7, 4257.5],
  [722, 4392],
  [722, 4520],
]

/**
 * How much of the road to draw for the current scroll: everything above a line 80% down the viewport,
 * and always everything above `floor` (viewBox y), so the hero part draws on load.
 * Returns a 0..1 motion value. Reduced motion: always 1.
 */
function useRoadProgress(
  svgRef: React.RefObject<SVGSVGElement | null>,
  pathRef: React.RefObject<SVGPathElement | null>,
  d: string,
  delay: number,
  floor = -Infinity,
) {
  const reduce = useReducedMotion()
  const scrollPart = useMotionValue(0)
  const entrance = useMotionValue(reduce ? 1 : 0)

  useEffect(() => {
    if (reduce) return
    const controls = animate(entrance, 1, { delay, duration: 1.1, ease: [0.22, 1, 0.36, 1] })
    return () => controls.stop()
  }, [reduce, entrance, delay])

  useEffect(() => {
    const svg = svgRef.current
    const path = pathRef.current
    if (reduce || !svg || !path) return
    // Sample the path once: for any page height, the furthest length whose point is above it.
    const total = path.getTotalLength()
    const steps = 600
    const ys = new Float32Array(steps + 1)
    for (let i = 0; i <= steps; i++) ys[i] = path.getPointAtLength((total * i) / steps).y
    const viewBoxH = svg.viewBox.baseVal.height
    let frame = 0
    let visible = false
    const update = () => {
      frame = 0
      if (!visible) return
      const box = svg.getBoundingClientRect()
      if (!box.height) return
      const unitsPerPx = viewBoxH / box.height
      const edge = Math.max(floor, (window.innerHeight * 0.8 - box.top) * unitsPerPx + svg.viewBox.baseVal.y)
      let reach = 0
      for (let i = 0; i <= steps; i++) if (ys[i] <= edge) reach = i
      scrollPart.set(reach / steps)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) onScroll()
    }, { rootMargin: '200px' })
    observer.observe(svg)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduce, svgRef, pathRef, d, scrollPart, floor])

  const progress = useTransform(() => (reduce ? 1 : scrollPart.get() * entrance.get()))
  return progress
}

function RoadLayers({ d, scale, mask, progress }: { d: string; scale: number; mask: string; progress: MotionValue<number> }) {
  return (
    <>
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse">
          <motion.path
            d={d}
            fill="none"
            stroke="#fff"
            strokeWidth={128 * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pathLength: progress }}
          />
        </mask>
      </defs>
      <g mask={`url(#${mask})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {LAYERS.map((l) => (
          <path key={l.width} d={d} stroke={l.color} strokeWidth={l.width * scale} />
        ))}
        {/* Centre dashes: 26 in every 60. */}
        <path d={d} stroke="var(--gold)" strokeWidth={6 * scale} strokeDasharray={`${26 * scale} ${34 * scale}`} />
      </g>
    </>
  )
}

/** The page-long road on desktop (1440 coordinate stage), narrowing into the Biz pin at the footer. */
export function DesktopRoad({ className, delay = 0.55 }: { className?: string; delay?: number }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const mask = useId().replace(/[^\w-]/g, '')
  // The hero curve ends at y 930; it draws on load whatever the window height.
  const progress = useRoadProgress(svgRef, pathRef, DESKTOP_ROAD, delay, 940)
  const taperOpacity = useTransform(progress, [0.97, 1], [0, 1])

  return (
    <svg ref={svgRef} viewBox="0 0 1440 4560" aria-hidden="true" focusable="false" className={cn('overflow-visible', className)}>
      <path ref={pathRef} d={DESKTOP_ROAD} fill="none" stroke="none" />
      <RoadLayers d={DESKTOP_ROAD} scale={1} mask={mask} progress={progress} />
      <motion.g style={{ opacity: taperOpacity }}>
        {LAYERS.map((l) => (
          <path key={l.width} d={taperPath(l.width, TAPER)} fill={l.color} />
        ))}
      </motion.g>
    </svg>
  )
}

/**
 * The phone road: weaves smoothly down the left edge of the stops, then curves into the center and tapers
 * into the Biz pin in town — no abrupt dead-end cut.
 */
export function ColumnRoad({ className, x = 46, scale = 0.48 }: { className?: string; x?: number; scale?: number }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const mask = useId().replace(/[^\w-]/g, '')
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const ro = new ResizeObserver(() => {
      const r = box.getBoundingClientRect()
      setSize({ w: Math.round(r.width), h: Math.round(r.height) })
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  // Gentle S-bends every 520px down the stops, leaving the final 130px for the taper into town.
  const mainEnd = Math.max(0, size.h - 40)
  let d = `M${x} 0`
  const bend = 520
  for (let y = 0, i = 0; y < mainEnd; y += bend, i++) {
    const sway = i % 2 ? -8 : 8
    const end = Math.min(mainEnd, y + bend)
    d += `C${x + sway} ${y + (end - y) * 0.33} ${x + sway} ${y + (end - y) * 0.67} ${x} ${end}`
  }
  const progress = useRoadProgress(svgRef, pathRef, d, 0)
  const taperOpacity = useTransform(progress, [0.95, 1], [0, 1])
  const centerX = Math.max(x + 60, size.w / 2)
  const mobileTaper: Point[] = [
    [x, mainEnd],
    [x, mainEnd + 70],
    [centerX, mainEnd + 45],
    [centerX, mainEnd + 130],
  ]

  return (
    <div ref={boxRef} aria-hidden="true" className={className}>
      {size.h > 0 && size.w > 0 && (
        <svg ref={svgRef} viewBox={`0 0 ${size.w} ${size.h}`} width={size.w} height={size.h} focusable="false" className="overflow-visible">
          <path ref={pathRef} d={d} fill="none" stroke="none" />
          <RoadLayers d={d} scale={scale} mask={mask} progress={progress} />
          <motion.g style={{ opacity: taperOpacity }}>
            {LAYERS.map((l) => (
              <path key={l.width} d={taperPath(l.width * scale, mobileTaper)} fill={l.color} />
            ))}
          </motion.g>
        </svg>
      )}
    </div>
  )
}

/**
 * The phone hero's road: enters from the left edge under the shop and tricycle, then sweeps smoothly
 * into the column road at `x` — matching desktop Hero B's curve instead of a hard 90° T-junction.
 */
export function HeroRoadPhone({ className, x = 46, scale = 0.48, delay = 0.55 }: { className?: string; x?: number; scale?: number; delay?: number }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const mask = useId().replace(/[^\w-]/g, '')
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const ro = new ResizeObserver(() => {
      const r = box.getBoundingClientRect()
      setSize({ w: Math.round(r.width), h: Math.round(r.height) })
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  // Runs straight under the shop & tricycle, loops right past the tricycle, then sweeps smoothly down into x.
  // Meet the wheels at the same breakpoints as the shop and tricycle.
  const y = size.w >= 768 ? 248 : 220
  const turnX = size.w >= 768 ? 360 : size.w >= 640 ? 290 : 224
  const d = `M-60 ${y}H${turnX - 46}C${turnX + 18} ${y} ${turnX + 20} ${y + 44} ${turnX - 38} ${y + 52}C${x + 36} ${y + 62} ${x} ${y + 62} ${x} ${size.h}`
  const progress = useRoadProgress(svgRef, pathRef, d, delay, Infinity)

  return (
    <div ref={boxRef} aria-hidden="true" className={className}>
      {size.w > 0 && (
        <svg ref={svgRef} viewBox={`0 0 ${size.w} ${size.h}`} width={size.w} height={size.h} focusable="false" className="overflow-visible">
          <path ref={pathRef} d={d} fill="none" stroke="none" />
          <RoadLayers d={d} scale={scale} mask={mask} progress={progress} />
        </svg>
      )}
    </div>
  )
}
