import { useRef } from 'react'
import { useInView } from 'motion/react'
import { Piko } from './Piko.tsx'
import type { FaceReaction, IdleVariant } from './pikoMotion.ts'

// A guest banner or a long name can push Piko below the fold.
// Keep the reaction queued until the owner can see it. Without progress Piko just idles.
export function BusinessPiko({ reaction, idle = 0, className }: { reaction?: FaceReaction; idle?: IdleVariant; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const visible = useInView(ref, { once: true, amount: 0.6 })
  return (
    <span ref={ref} className={className}>
      <Piko board="face" cue={reaction} idle={idle} still={!visible} className="size-full" />
    </span>
  )
}
