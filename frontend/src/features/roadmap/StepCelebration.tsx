import { motion } from 'motion/react'

const EASE_OUT = [0.22, 1, 0.36, 1] as const

// Centred on the screen, because the "Mark this step as done" button sits far below the Done box.
// Takes no taps. The Done box's role="status" is what screen readers hear.
export function StepCelebration({ onEnd }: { onEnd: () => void }) {
  return (
    <motion.div
      data-celebration
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 grid place-items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 0.8, times: [0, 0.1, 0.75, 1] }}
      onAnimationComplete={onEnd}
    >
      <svg viewBox="-100 -100 200 200" className="size-52 drop-shadow-lg">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 36})`}>
            <motion.path
              d="M0 -62 V-50"
              strokeWidth={6}
              strokeLinecap="round"
              className={i % 2 ? 'stroke-brand' : 'stroke-gold'}
              initial={{ y: 22 }}
              animate={{ y: -26 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            />
          </g>
        ))}
        <motion.g initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
          <circle r={44} strokeWidth={5} className="fill-gold stroke-white" />
          <motion.path
            d="M-18 1 L-5 14 L19 -12"
            fill="none"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-navy"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, delay: 0.12, ease: EASE_OUT }}
          />
        </motion.g>
      </svg>
    </motion.div>
  )
}
