import { useEffect, useState } from 'react'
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

// One cheer per step done, never the same one twice in a row. The last step echoes the tagline
// "Guiding you up, from A to Biz."
export const CHEERS = ['Great!', 'Nice!', 'Awesome!', 'Amazing!', 'Good job!', 'Well done!', 'Nailed it!', 'One step closer!']
export const LAST_STEP_CHEER = 'You made it to Biz!'
export function pickCheer(big: boolean, previous?: string, random = Math.random) {
  if (big) return LAST_STEP_CHEER
  const pool = CHEERS.filter((c) => c !== previous)
  return pool[Math.floor(random() * pool.length)]
}
let lastCheer: string | undefined

// Piko's own confetti colours (scene.rml). Everything fires with his confetti, 1.5 s in, and lands
// before the overlay fades at 3.2 s. Only transforms and opacity animate, so it stays smooth.
const COLORS = ['#F1B132', '#2340D5', '#F58A93', '#14215B']
const SHAPES = ['h-5 w-2.5 rounded-sm', 'size-3.5 rounded-[3px]']
const burst = (n: number, unit: string, from: number, step: number) =>
  Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * 2 * Math.PI
    const reach = from + ((i * 7) % 5) * step
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.8, unit, i }
  })
// Regular steps: around Piko. Last step: out to the screen edges.
const CHEER_BURST = burst(30, 'vmin', 22, 4)
const BIG_BURST = burst(80, 'vmax', 25, 7)
const RAIN = Array.from({ length: 40 }, (_, i) => ({ left: (i * 37) % 100, delay: 1.2 + (i % 8) * 0.06, i }))

// Centred on the screen, because the "Mark this step as done" button sits far below the Done box.
// Takes no taps. The Done box's role="status" is what screen readers hear.
export function StepCelebration({ big, onEnd }: { big: boolean; onEnd: () => void }) {
  const s = CELEBRATION_SECONDS
  // Picked once per overlay; recorded in an effect so StrictMode's double render can't skip a pick.
  const [cheer] = useState(() => pickCheer(big, lastCheer))
  useEffect(() => { lastCheer = cheer }, [cheer])
  const pieces = big ? BIG_BURST : CHEER_BURST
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
      {big && RAIN.map((p) => (
        <motion.span
          key={`r${p.i}`}
          data-rain
          className={`absolute top-0 ${SHAPES[p.i % 2]}`}
          style={{ left: `${p.left}%`, backgroundColor: COLORS[p.i % 4] }}
          initial={{ y: '-5vh', opacity: 0 }}
          animate={{ y: ['-5vh', '105vh'], x: [0, p.i % 2 ? 24 : -24], rotate: p.i % 2 ? 720 : -720, opacity: [0, 1, 1] }}
          transition={{ delay: p.delay, duration: 1.5, ease: 'easeIn' }}
        />
      ))}
      <div className="flex flex-col items-center gap-2 px-6 text-center">
        <div className="relative">
          <Piko cue="bigCheer" className="h-auto w-[min(60vw,15rem)]" />
          {pieces.map((p) => (
            <motion.span
              key={p.i}
              data-burst
              className={`absolute top-1/2 left-1/2 ${SHAPES[p.i % 2]}`}
              style={{ backgroundColor: COLORS[p.i % 4] }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{
                x: ['0vmin', `${p.x}${p.unit}`],
                y: ['0vmin', `${p.y}${p.unit}`, `${p.y + (big ? 25 : 15)}${p.unit}`],
                rotate: p.i % 2 ? 540 : -540,
                opacity: [0, 1, 1, 0],
              }}
              transition={{ delay: 1.5, duration: 1.5, ease: 'easeOut', y: { delay: 1.5, duration: 1.5, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] } }}
            />
          ))}
        </div>
        <motion.p
          data-cheer
          className="relative z-10 rounded-full bg-cream px-5 py-1 text-navy text-2xl font-extrabold md:text-3xl"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.5, type: 'spring', bounce: 0.5, visualDuration: 0.35, opacity: { delay: 1.5, duration: 0.15 } }}
        >
          {cheer}
        </motion.p>
      </div>
    </motion.div>
  )
}
