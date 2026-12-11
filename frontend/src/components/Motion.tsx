import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { motion, useInView } from 'motion/react'
import { BAR_SPRING, SMOOTH_SPRING } from '@/lib/motion'
import { cn } from '@/lib/utils'

// App.tsx turns all motion components instant when the device has reduce motion set,
// so nothing here needs its own check.

// Paints at its value, then slides to each new one. A change made off screen waits until the bar
// is in view: on a phone the roadmap's bar sits below the first screen, and the fill would be missed.
export function ProgressBar({ percent, className, ...props }: ComponentProps<'div'> & { percent: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.5 })
  const [shown, setShown] = useState(percent)
  if (inView && shown !== percent) setShown(percent)

  return (
    <div ref={ref} className={cn('bg-cream-deep overflow-hidden rounded-full', className)} {...props}>
      <motion.div
        initial={false}
        animate={{ x: `${shown - 100}%` }}
        transition={BAR_SPRING}
        className="bg-gold h-full rounded-full"
      />
    </div>
  )
}

// Content stays mounted while closed (a loaded map keeps its place). inert takes it out of the
// tab order and away from screen readers at once, before the height has finished moving.
export function FoldPanel({
  id,
  open,
  className,
  children,
}: {
  id?: string
  open: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <motion.div
      id={id}
      inert={!open}
      initial={false}
      animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
      transition={SMOOTH_SPRING}
      className={cn('overflow-hidden', className)}
    >
      {children}
    </motion.div>
  )
}
