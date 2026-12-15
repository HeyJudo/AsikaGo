import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import './landing-art.css'

/**
 * Static decorative SVG artwork in a caller-sized box (give it a width and aspect ratio so nothing shifts).
 */
export function StaticArt({ src, className, imgClassName }: { src: string; className?: string; imgClassName?: string }) {
  return (
    <div aria-hidden="true" className={cn('relative', className)}>
      <img src={src} alt="" draggable={false} className={cn('pointer-events-none absolute inset-0 size-full object-contain', imgClassName)} />
    </div>
  )
}

/**
 * Inline decorative SVG driven by GPU-composited CSS keyframes (D44).
 * Pauses off-screen via IntersectionObserver, optionally rests after `playFor` ms, and freezes under reduced motion.
 */
export function AnimatedSvg({
  svg,
  artClass,
  playFor,
  className,
}: {
  svg: string
  artClass: string
  /** Ambient loops: rest after this many ms on screen, and play again the next time they scroll in. */
  playFor?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el || reduce) return
    let timer = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer)
        if (entry.isIntersecting) {
          setPaused(false)
          if (playFor) timer = window.setTimeout(() => setPaused(true), playFor)
        } else {
          setPaused(true)
        }
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(el)
    return () => {
      clearTimeout(timer)
      io.disconnect()
    }
  }, [playFor, reduce])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-paused={reduce || paused ? 'true' : 'false'}
      className={cn('landing-svg relative', artClass, className)}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
