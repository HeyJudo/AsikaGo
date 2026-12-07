import { useCallback, useEffect, useRef, useState, type ComponentType, type PointerEvent } from 'react'
import { BadgeCheck } from '@/components/animate-ui/icons/badge-check'
import { Building2 } from '@/components/animate-ui/icons/building-2'
import { ClipboardList } from '@/components/animate-ui/icons/clipboard-list'
import { FileText } from '@/components/animate-ui/icons/file-text'
import { Flame } from '@/components/animate-ui/icons/flame'
import { House } from '@/components/animate-ui/icons/house'
import { Landmark } from '@/components/animate-ui/icons/landmark'
import { Map as MapIcon } from '@/components/animate-ui/icons/map'
import { Receipt } from '@/components/animate-ui/icons/receipt'
import { ShieldCheck } from '@/components/animate-ui/icons/shield-check'
import { Store } from '@/components/animate-ui/icons/store'
import { Wallet } from '@/components/animate-ui/icons/wallet'

export type StepIconComponent = ComponentType<{
  className?: string
  animate?: boolean
  animateOnTap?: boolean
  animateOnHover?: boolean
  strokeWidth?: number
  'aria-hidden'?: boolean | 'true' | 'false'
}>

export const FALLBACK_STEP_ICON: StepIconComponent = ClipboardList

const STEP_ICONS: Record<string, StepIconComponent> = {
  '44444444-4444-4444-4444-00000000001a': Store,
  '44444444-4444-4444-4444-00000000001b': Building2,
  '44444444-4444-4444-4444-000000000002': House,
  '44444444-4444-4444-4444-000000000003': MapIcon,
  '44444444-4444-4444-4444-000000000004': Flame,
  '44444444-4444-4444-4444-000000000005': FileText,
  '44444444-4444-4444-4444-000000000006': Receipt,
  '44444444-4444-4444-4444-000000000007': Wallet,
  '44444444-4444-4444-4444-000000000008': ShieldCheck,
  '44444444-4444-4444-4444-000000000009': BadgeCheck,
  '44444444-4444-4444-4444-00000000010a': Landmark,
  '44444444-4444-4444-4444-00000000010b': Landmark,
}

export function stepIcon(stepId: string): StepIconComponent {
  return STEP_ICONS[stepId.toLowerCase()] ?? FALLBACK_STEP_ICON
}

const TAP_ANIMATION_MS = 550

export function useStepIconTrigger() {
  const [active, setActive] = useState(false)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = useCallback(() => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTimer, [clearTimer])

  const reset = useCallback(() => {
    clearTimer()
    setActive(false)
  }, [clearTimer])

  const onPointerEnter = useCallback(
    (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        clearTimer()
        setActive(true)
      }
    },
    [clearTimer],
  )

  const onPointerLeave = useCallback(
    (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        reset()
      }
    },
    [reset],
  )

  const onPointerDown = useCallback(
    (e: PointerEvent) => {
      clearTimer()
      setActive(true)
      if (e.pointerType === 'touch') {
        resetTimerRef.current = setTimeout(() => {
          resetTimerRef.current = null
          setActive(false)
        }, TAP_ANIMATION_MS)
      }
    },
    [clearTimer],
  )

  return {
    active,
    handlers: {
      onPointerEnter,
      onPointerLeave,
      onPointerDown,
      onPointerCancel: reset,
    },
  }
}
