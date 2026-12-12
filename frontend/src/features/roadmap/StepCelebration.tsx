import { motion } from 'motion/react'
import { Piko } from '@/components/piko/Piko'
import type { RoadmapResponse } from '@/lib/queries'

// The Rive big cheer runs 175 frames at 60 fps (2.9 s), with a 0.1 s fade in and a 0.2 s fade out.
export const CELEBRATION_SECONDS = 3.2

// The step just saved counts as done whether or not the cached roadmap has caught up with it.
// No cached roadmap (the step page was opened directly): no screen-wide burst.
export function isLastStep(roadmap: RoadmapResponse | null | undefined, stepNumber: number) {
  return !!roadmap && roadmap.steps.every((s) => s.status === 'Completed' || Number(s.number) === stepNumber)
}

// Piko's own confetti colours (scene.rml). The burst fires when his confetti does, 1.5 s in.
const COLORS = ['#F1B132', '#2340D5', '#F58A93', '#14215B']
const BURST = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * 2 * Math.PI
  const reach = 30 + ((i * 7) % 5) * 5
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.8, color: COLORS[i % 4], spin: i % 2 ? 540 : -540 }
})

// Centred on the screen, because the "Mark this step as done" button sits far below the Done box.
// Takes no taps. The Done box's role="status" is what screen readers hear.
export function StepCelebration({ big, onEnd }: { big: boolean; onEnd: () => void }) {
  const s = CELEBRATION_SECONDS
  return (
    <motion.div
      data-celebration={big ? 'big' : 'cheer'}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 grid place-items-center overflow-hidden bg-cream/85 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: s, times: [0, 0.1 / s, (s - 0.2) / s, 1] }}
      onAnimationComplete={onEnd}
    >
      {big && BURST.map((p, i) => (
        <motion.span
          key={i}
          data-burst
          className="absolute top-1/2 left-1/2 h-4 w-2 rounded-full"
          style={{ backgroundColor: p.color }}
          initial={{ x: 0, y: 0, opacity: 0 }}
          animate={{ x: ['0vmax', `${p.x}vmax`], y: ['0vmax', `${p.y}vmax`, `${p.y + 25}vmax`], rotate: p.spin, opacity: [0, 1, 1, 0] }}
          transition={{ delay: 1.5, duration: 1.4, ease: 'easeOut', y: { delay: 1.5, duration: 1.4, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] } }}
        />
      ))}
      <Piko cue="bigCheer" className="h-auto w-[min(90vw,26rem)]" />
    </motion.div>
  )
}
