import type { ReactNode } from 'react'

const NAVY = '#14215b'
const GOLD = '#f1b132'

export function SampleSvg({ label, viewBox, children }: { label: string; viewBox: string; children: ReactNode }) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={viewBox}
      className="mx-auto block h-auto w-full max-w-[22rem]"
      fontFamily="Poppins, sans-serif"
    >
      {children}
    </svg>
  )
}

export function SampleMark({ x, y, size = 52 }: { x: number; y: number; size?: number }) {
  return (
    <text
      x={x}
      y={y}
      transform={`rotate(-28 ${x} ${y})`}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={size}
      fontWeight={800}
      letterSpacing={3}
      fill={NAVY}
      fillOpacity={0.14}
      stroke={NAVY}
      strokeOpacity={0.4}
      strokeWidth={1.2}
      aria-hidden="true"
    >
      SAMPLE
    </text>
  )
}

export function Marker({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={9} fill={GOLD} stroke="#fff" strokeWidth={1.5} />
      <text x={x} y={y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={800} fill={NAVY}>
        {n}
      </text>
    </g>
  )
}

export function Placeholder({ x, y, w, h, rx = 3, label }: { x: number; y: number; w: number; h: number; rx?: number; label?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill="#e7e9f3" stroke="#aeb4d0" strokeWidth={0.8} strokeDasharray="3 2" />
      {label && (
        <text x={x + w / 2} y={y + h / 2} textAnchor="middle" dominantBaseline="central" fontSize={7} fontWeight={600} fill="#6b7299">
          {label}
        </text>
      )}
    </g>
  )
}

export function Lines({ x, y, widths, gap = 7, color = '#cfd3e4' }: { x: number; y: number; widths: number[]; gap?: number; color?: string }) {
  return (
    <g>
      {widths.map((width, i) => (
        <rect key={i} x={x} y={y + i * gap} width={width} height={2.6} rx={1.3} fill={color} />
      ))}
    </g>
  )
}
