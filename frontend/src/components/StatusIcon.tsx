import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react'
import { motion, useAnimation, useReducedMotion } from 'motion/react'
import type { JiggiconHandle } from 'jiggicons-react'
import Saved from 'jiggicons-react/icons/saved'

export type StepStatusKind = 'done' | 'next' | 'mayNotApply'

export interface StatusIconHandle {
  play(): void
}

export interface StatusIconProps {
  kind: StepStatusKind
  className?: string
  label?: string
}

const NEXT_ARROW_ANIMATE = {
  x: [0, 3, -0.5, 0],
  transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
}

const INFO_RING_ANIMATE = {
  scale: [1, 1.1, 0.96, 1],
  transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] as const },
}

const INFO_DOT_ANIMATE = {
  y: [0, -1.2, 0],
  transition: { duration: 0.36, delay: 0.06, ease: 'easeOut' as const },
}

export function runGuardedMotion(
  controls: { start(definition: 'animate'): Promise<unknown>; set(definition: 'initial'): void },
  genRef: { current: number },
): Promise<void> {
  const gen = ++genRef.current
  return controls.start('animate').then(() => {
    if (gen === genRef.current) {
      controls.set('initial')
    }
  })
}

export const StatusIcon = forwardRef<StatusIconHandle, StatusIconProps>(function StatusIcon(
  { kind, className, label },
  ref,
) {
  const savedRef = useRef<JiggiconHandle>(null)
  const playGenRef = useRef(0)
  const controls = useAnimation()
  const prefersReducedMotion = useReducedMotion()

  const play = useCallback(() => {
    if (kind === 'done') {
      savedRef.current?.play()
      return
    }
    if (prefersReducedMotion) return
    void runGuardedMotion(controls, playGenRef)
  }, [kind, controls, prefersReducedMotion])

  useImperativeHandle(ref, () => ({ play }), [play])

  if (kind === 'done') {
    return (
      <Saved
        ref={savedRef}
        variant="outline"
        animate="none"
        sound
        title={label}
        className={className}
      />
    )
  }

  const a11yProps = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const)

  if (kind === 'next') {
    return (
      <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        onClick={play}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') play()
        }}
        {...a11yProps}
      >
        <motion.g
          variants={{ initial: { x: 0 }, animate: NEXT_ARROW_ANIMATE }}
          initial="initial"
          animate={controls}
        >
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </motion.g>
      </motion.svg>
    )
  }

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      onClick={play}
      onMouseEnter={play}
      {...a11yProps}
    >
      <motion.g
        style={{ transformOrigin: '50% 50%' }}
        variants={{ initial: { scale: 1 }, animate: INFO_RING_ANIMATE }}
        initial="initial"
        animate={controls}
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <motion.path
          d="M12 8h.01"
          variants={{ initial: { y: 0 }, animate: INFO_DOT_ANIMATE }}
          initial="initial"
          animate={controls}
        />
      </motion.g>
    </motion.svg>
  )
})
