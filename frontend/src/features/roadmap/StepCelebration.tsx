import { motion } from 'motion/react'
import { Piko } from '@/components/piko/Piko'
import type { RoadmapResponse } from '@/lib/queries'

// The Rive cheers run 66 and 175 frames at 60 fps (1.1 s and 2.9 s). Each gets a 0.1 s fade in and a 0.2 s fade out.
export const CELEBRATION_SECONDS = { cheer: 1.4, big: 3.2 }

// The step just saved counts as done whether or not the cached roadmap has caught up with it.
// No cached roadmap (the step page was opened directly): play the normal cheer.
export function isLastStep(roadmap: RoadmapResponse | null | undefined, stepNumber: number) {
  return !!roadmap && roadmap.steps.every((s) => s.status === 'Completed' || Number(s.number) === stepNumber)
}

// Centred on the screen, because the "Mark this step as done" button sits far below the Done box.
// Takes no taps. The Done box's role="status" is what screen readers hear.
export function StepCelebration({ big, onEnd }: { big: boolean; onEnd: () => void }) {
  const seconds = CELEBRATION_SECONDS[big ? 'big' : 'cheer']
  return (
    <motion.div
      data-celebration={big ? 'big' : 'cheer'}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 grid place-items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: seconds, times: [0, 0.1 / seconds, (seconds - 0.2) / seconds, 1] }}
      onAnimationComplete={onEnd}
    >
      <Piko cue={big ? 'bigCheer' : 'cheer'} className="h-64 w-auto drop-shadow-lg" />
    </motion.div>
  )
}
