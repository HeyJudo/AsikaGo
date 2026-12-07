import { useId, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AlertCircle, Check, ChevronDown, ExternalLink, Info, Tag } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatCheckedDate } from '@/features/progress/documentHelpers'
import type { Requirement } from '@/lib/queries'
import { cn } from '@/lib/utils'

const SMOOTH_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.34 }
const SNAPPY_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.24 }

export interface DocumentRowProps {
  requirement: Requirement
  onToggle: (isPrepared: boolean) => void
  disabled?: boolean
  isError?: boolean
  hideSource?: boolean
  children?: ReactNode
}

export function DocumentRow({
  requirement,
  onToggle,
  disabled = false,
  isError = false,
  hideSource = false,
  children,
}: DocumentRowProps) {
  const errorId = useId()
  const reducedMotion = useReducedMotion()
  const showSourceButton = requirement.source !== null && !hideSource

  return (
    <li className="border-border/70 min-w-0 border-t py-1 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-1">
        <label className="group/check hover:bg-brand/5 active:bg-brand/10 -ml-2.5 flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-0.5 rounded-lg transition-colors duration-100">
          <span className="relative grid shrink-0 place-items-center self-start transition-transform duration-100 ease-out group-active/check:scale-90 motion-reduce:transition-none motion-reduce:group-active/check:scale-100">
            <input
              type="checkbox"
              checked={requirement.isPrepared}
              disabled={disabled}
              onChange={(event) => onToggle(event.target.checked)}
              aria-describedby={isError ? errorId : undefined}
              className="peer border-brand checked:bg-brand focus-visible:ring-brand m-2.5 size-6 cursor-pointer appearance-none rounded-md border-2 bg-white transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait"
            />
            <motion.span
              initial={false}
              animate={{
                opacity: requirement.isPrepared ? 1 : 0,
                scale: requirement.isPrepared ? 1 : 0.72,
                clipPath: requirement.isPrepared ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : requirement.isPrepared
                    ? {
                        clipPath: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                        scale: { type: 'spring', bounce: 0.18, duration: 0.28 },
                        opacity: { duration: 0.12 },
                      }
                    : { duration: 0.1, ease: 'easeOut' }
              }
              className="pointer-events-none absolute grid place-items-center"
              aria-hidden="true"
            >
              <Check className="size-4 text-white" strokeWidth={3} aria-hidden="true" />
            </motion.span>
          </span>
          <span className="min-w-0 flex-1 py-2.5 pr-1">
            <span className="text-navy block font-semibold leading-snug break-words">
              {requirement.name}
            </span>
            {requirement.description && (
              <span className="text-muted-foreground mt-0.5 block text-sm leading-normal break-words">
                {requirement.description}
              </span>
            )}
            {requirement.appliesTo && (
              <span className="bg-brand/10 text-brand mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                <Tag className="size-3" aria-hidden="true" />
                For {requirement.appliesTo} businesses
              </span>
            )}
          </span>
        </label>

        {showSourceButton && requirement.source && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Source for ${requirement.name}`}
                className="text-muted-foreground hover:bg-brand/10 hover:text-brand focus-visible:ring-brand -mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-[transform,background-color,color] duration-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-90 motion-reduce:transition-none"
              >
                <Info className="size-4" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="border-0 bg-transparent p-0 shadow-none data-[state=open]:animate-none data-[state=closed]:animate-none"
            >
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={reducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                className="bg-popover text-popover-foreground border-border origin-top-right rounded-xl border p-3.5 shadow-lg"
              >
                <p className="text-navy text-sm font-semibold leading-snug break-words">
                  {requirement.source.name}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Checked {formatCheckedDate(requirement.source.dateVerified)}
                </p>
                <a
                  href={requirement.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand hover:text-brand-dark mt-1 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-semibold underline underline-offset-2"
                >
                  View official source
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </motion.div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {children && <div className="ml-9 pb-2">{children}</div>}

      {isError && (
        <Alert id={errorId} variant="destructive" className="mb-2 ml-9 w-auto">
          <AlertCircle className="size-4" />
          <AlertDescription>We couldn't save this. Check your connection and try again.</AlertDescription>
        </Alert>
      )}
    </li>
  )
}

export function SharedSource({
  source,
  className,
}: {
  source: NonNullable<Requirement['source']>
  className?: string
}) {
  return (
    <div className={cn('text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs leading-relaxed', className)}>
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand hover:text-brand-dark -my-1.5 inline-flex min-h-11 items-center gap-1 py-1.5 font-medium underline underline-offset-2"
      >
        <span className="break-words">Source: {source.name}</span>
        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <span>(checked {formatCheckedDate(source.dateVerified)})</span>
    </div>
  )
}

export function StepReadyBadge({
  ready,
  total,
  className,
}: {
  ready: number
  total: number
  className?: string
}) {
  const reducedMotion = useReducedMotion()
  const allReady = total > 0 && ready >= total

  return (
    <motion.span
      initial={false}
      animate={{ scale: allReady && !reducedMotion ? [1, 1.05, 1] : 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap tabular-nums transition-colors duration-200',
        allReady
          ? 'border-gold/70 bg-gold/25 text-navy border'
          : ready > 0
            ? 'bg-brand/10 text-brand'
            : 'bg-cream-deep text-muted-foreground',
        className,
      )}
    >
      {allReady && (
        <motion.span
          initial={reducedMotion ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reducedMotion ? { duration: 0 } : SNAPPY_SPRING}
          className="inline-flex shrink-0"
          aria-hidden="true"
        >
          <Check className="size-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
        </motion.span>
      )}
      {ready} of {total} ready
    </motion.span>
  )
}

const MAX_SEGMENTS = 12

export function StepReadyBar({
  ready,
  total,
  className,
}: {
  ready: number
  total: number
  className?: string
}) {
  const reducedMotion = useReducedMotion()

  if (total <= 0) return null

  const clampedReady = Math.max(0, Math.min(ready, total))
  const ratio = clampedReady / total

  if (total > MAX_SEGMENTS) {
    return (
      <div
        className={cn('bg-cream-deep h-2 overflow-hidden rounded-full', className)}
        role="progressbar"
        aria-label="Documents ready for this step"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={clampedReady}
        aria-valuetext={`${clampedReady} of ${total} documents ready`}
      >
        <motion.div
          initial={false}
          animate={{ scaleX: ratio }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.38 }}
          className="bg-gold h-full w-full origin-left rounded-full"
        />
      </div>
    )
  }

  return (
    <div
      className={cn('flex gap-1.5', className)}
      role="progressbar"
      aria-label="Documents ready for this step"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={clampedReady}
      aria-valuetext={`${clampedReady} of ${total} documents ready`}
    >
      {Array.from({ length: total }, (_, index) => {
        const filled = index < clampedReady
        return (
          <span
            key={index}
            data-segment={filled ? 'filled' : 'empty'}
            className="bg-cream-deep h-2 flex-1 overflow-hidden rounded-full"
          >
            <motion.span
              initial={false}
              animate={{ scaleX: filled ? 1 : 0 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', bounce: 0, duration: 0.28 }
              }
              className="bg-gold block h-full w-full origin-left rounded-full"
            />
          </span>
        )
      })}
    </div>
  )
}

export interface DocumentFoldProps {
  label: string
  count: number
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

export function DocumentFold({
  label,
  count,
  defaultOpen = false,
  children,
  className,
}: DocumentFoldProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  const reducedMotion = useReducedMotion()

  return (
    <div className={cn('border-border/70 border-t', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="text-muted-foreground hover:text-navy hover:bg-brand/5 focus-visible:ring-brand -mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition-[transform,background-color,color] duration-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] motion-reduce:transition-none"
      >
        <span className="min-w-0 break-words">
          {label} ({count})
        </span>
        <motion.span
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reducedMotion ? { duration: 0 } : SMOOTH_SPRING}
          className="inline-flex shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          <ChevronDown className="size-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { height: 0, opacity: 0 }
            }
            transition={reducedMotion ? { duration: 0 } : SMOOTH_SPRING}
            className="overflow-hidden"
          >
            <motion.div
              initial={reducedMotion ? false : { y: -8 }}
              animate={{ y: 0 }}
              exit={reducedMotion ? undefined : { y: -6 }}
              transition={reducedMotion ? { duration: 0 } : SMOOTH_SPRING}
              className="pt-1"
            >
              {children}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
