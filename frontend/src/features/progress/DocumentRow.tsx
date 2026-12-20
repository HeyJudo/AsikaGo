import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AlertCircle, Check, ChevronDown, Download, ExternalLink, Eye, Info, Link2, ListChecks } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DocumentSampleDialog } from '@/features/progress/samples/DocumentSampleDialog'
import { type SampleKind, sampleKindFor, sampleViewFor } from '@/features/progress/samples/documentSamples'
import { documentStrings, formatDocDate } from '@/features/progress/strings'
import { useLanguage, useStrings } from '@/lib/language'
import { SMOOTH_SPRING } from '@/lib/motion'
import type { Requirement } from '@/lib/queries'
import { cn } from '@/lib/utils'

const SNAPPY_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.24 }

export interface DocumentRowProps {
  requirement: Requirement
  onToggle: (isPrepared: boolean) => void
  disabled?: boolean
  isError?: boolean
  hideSource?: boolean
  // D35: only conditional documents (mayNotApply) offer "Doesn't apply to me".
  onNotApplicable?: (reason: string | null) => void
  notApplicablePending?: boolean
  notApplicableError?: boolean
  children?: ReactNode
}

function ReusePill({ steps }: { steps: readonly number[] }) {
  const s = useStrings(documentStrings)
  return (
    <span className="bg-cream-deep text-muted-foreground inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs">
      <Link2 className="size-3 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">{s.alsoNeededIn(steps)}</span>
    </span>
  )
}

function SampleButton({ kind, name }: { kind: SampleKind; name: string }) {
  const s = useStrings(documentStrings)
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const checklist = sampleViewFor(kind) === 'checklist'
  const Icon = checklist ? ListChecks : Eye
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={checklist ? s.whatToCheckAria(name) : s.seeSampleAria(name)}
        onClick={() => setOpen(true)}
        className="text-brand hover:text-brand-dark focus-visible:ring-brand -ml-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md px-1 text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {checklist ? s.whatToCheck : s.seeSample}
      </button>
      <DocumentSampleDialog kind={kind} name={name} open={open} onOpenChange={setOpen} returnFocusTo={buttonRef} />
    </>
  )
}

export function DocumentRow({
  requirement,
  onToggle,
  disabled = false,
  isError = false,
  hideSource = false,
  onNotApplicable,
  notApplicablePending = false,
  notApplicableError = false,
  children,
}: DocumentRowProps) {
  const s = useStrings(documentStrings)
  const { lang } = useLanguage()
  const errorId = useId()
  const reducedMotion = useReducedMotion()
  // The saved data reaches this row a few frames after a tap. Show the tapped value until then, or the
  // box flips back first. Once the data catches up, or the save fails, the data decides again.
  const [tapped, setTapped] = useState<boolean | null>(null)
  if (tapped === requirement.isPrepared) setTapped(null)
  useEffect(() => {
    if (isError) setTapped(null)
  }, [isError])
  const checked = tapped ?? requirement.isPrepared
  const showSourceButton = requirement.source !== null && !hideSource
  const notApplicableReason = requirement.notApplicableReason ?? null
  const alsoNeeded = (requirement.alsoNeededInSteps ?? []).map(Number)
  const sampleKind = sampleKindFor(requirement.name)

  return (
    <li className="border-border/70 min-w-0 border-t py-1 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-1">
        <label className="group/check hover:bg-brand/5 active:bg-brand/10 -ml-2.5 flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-0.5 rounded-lg transition-colors duration-100">
          <span className="relative grid shrink-0 place-items-center self-start transition-transform duration-100 ease-out group-active/check:scale-90 motion-reduce:transition-none motion-reduce:group-active/check:scale-100">
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={(event) => {
                setTapped(event.target.checked)
                onToggle(event.target.checked)
              }}
              aria-describedby={isError ? errorId : undefined}
              className="peer border-brand checked:bg-brand focus-visible:ring-brand m-2.5 size-6 cursor-pointer appearance-none rounded-md border-2 bg-white transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait"
            />
            <motion.span
              initial={false}
              animate={{
                opacity: checked ? 1 : 0,
                scale: checked ? 1 : 0.72,
                clipPath: checked ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : checked
                    ? {
                        clipPath: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                        scale: { type: 'spring', bounce: 0, duration: 0.28 },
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
            <span
              className={cn(
                'block font-semibold leading-snug break-words',
                notApplicableReason ? 'text-muted-foreground' : 'text-navy',
              )}
            >
              {requirement.name}
            </span>
            {requirement.description && (
              <span className="text-muted-foreground mt-0.5 block text-sm leading-normal break-words">
                {requirement.description}
              </span>
            )}
          </span>
        </label>

        {showSourceButton && requirement.source && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={s.sourceFor(requirement.name)}
                className="text-muted-foreground hover:bg-brand/10 hover:text-brand focus-visible:ring-brand -mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-[transform,background-color,color] duration-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100"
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
                  {s.checkedOn(formatDocDate(lang, requirement.source.dateVerified))}
                </p>
                <a
                  href={requirement.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand hover:text-brand-dark mt-1 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-semibold underline underline-offset-2"
                >
                  {s.viewSource}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">{s.newTab}</span>
                </a>
              </motion.div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {(alsoNeeded.length > 0 || sampleKind) && (
        <div className="ml-9 flex flex-wrap items-center gap-x-3 gap-y-0.5 pb-0.5">
          {alsoNeeded.length > 0 && <ReusePill steps={alsoNeeded} />}
          {sampleKind && <SampleButton kind={sampleKind} name={requirement.name} />}
        </div>
      )}

      {requirement.formUrl && (
        <a
          href={requirement.formUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand hover:text-brand-dark focus-visible:ring-brand ml-9 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <Download className="size-4 shrink-0" aria-hidden="true" />
          {s.downloadForm}
          <span className="sr-only">{s.forNameNewTab(requirement.name)}</span>
        </a>
      )}

      {onNotApplicable && requirement.mayNotApply && (notApplicableReason || !checked) && (
        <NotApplicableControl
          key={notApplicableReason ?? 'applies'}
          name={requirement.name}
          reason={notApplicableReason}
          pending={notApplicablePending}
          isError={notApplicableError}
          onSave={onNotApplicable}
        />
      )}

      {children && <div className="ml-9 pb-2">{children}</div>}

      {isError && (
        <Alert id={errorId} variant="destructive" className="mb-2 ml-9 w-auto">
          <AlertCircle className="size-4" />
          <AlertDescription>{s.saveError}</AlertDescription>
        </Alert>
      )}
    </li>
  )
}

// D35. The form stays open until the saved reason arrives; the key above resets it then.
function NotApplicableControl({
  name,
  reason,
  pending,
  isError,
  onSave,
}: {
  name: string
  reason: string | null
  pending: boolean
  isError: boolean
  onSave: (reason: string | null) => void
}) {
  const s = useStrings(documentStrings)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const inputId = useId()
  const linkClass =
    'text-brand hover:text-brand-dark focus-visible:ring-brand -ml-1 inline-flex min-h-11 cursor-pointer items-center rounded-md px-1 text-sm font-semibold underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60'
  const error = isError && (
    <Alert variant="destructive" className="mt-1 w-auto">
      <AlertCircle className="size-4" />
      <AlertDescription>{s.saveError}</AlertDescription>
    </Alert>
  )

  if (reason) {
    return (
      <div className="ml-9 pb-2">
        <p className="text-muted-foreground text-sm leading-normal break-words">
          <span className="text-navy font-semibold">{s.doesntApplyLabel}</span> {reason}
        </p>
        <button type="button" disabled={pending} onClick={() => onSave(null)} className={linkClass}>
          {s.itApplies}
        </button>
        {error}
      </div>
    )
  }

  if (!open) {
    return (
      <div className="ml-9 -mt-1 pb-1">
        <button type="button" onClick={() => setOpen(true)} className={linkClass} aria-label={s.doesntApplyAria(name)}>
          {s.doesntApplyQuestion}
        </button>
      </div>
    )
  }

  const trimmed = draft.trim()
  return (
    <form
      className="ml-9 flex flex-col gap-2 pb-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed) onSave(trimmed)
      }}
    >
      <Label htmlFor={inputId} className="text-navy text-sm font-semibold">
        {s.whyDoesntApply}
      </Label>
      <Input
        id={inputId}
        value={draft}
        maxLength={200}
        autoFocus
        placeholder={s.placeholder}
        onChange={(event) => setDraft(event.target.value)}
        className="h-11 bg-white"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={!trimmed || pending}
          aria-busy={pending}
          className="bg-brand hover:bg-brand-dark h-11 rounded-full px-5 font-semibold text-white"
        >
          {pending ? s.saving : s.saveDoesntApply}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={() => setOpen(false)}
          className="text-navy h-11 rounded-full px-5 font-semibold"
        >
          {s.cancel}
        </Button>
      </div>
      {error}
    </form>
  )
}

export function SharedSource({
  source,
  className,
}: {
  source: NonNullable<Requirement['source']>
  className?: string
}) {
  const s = useStrings(documentStrings)
  const { lang } = useLanguage()
  return (
    <div className={cn('text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs leading-relaxed', className)}>
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand hover:text-brand-dark -my-1.5 inline-flex min-h-11 items-center gap-1 py-1.5 font-medium underline underline-offset-2"
      >
        <span className="break-words">{s.sourceLine(source.name)}</span>
        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
        <span className="sr-only">{s.newTab}</span>
      </a>
      <span>{s.checkedParen(formatDocDate(lang, source.dateVerified))}</span>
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
        className="text-muted-foreground hover:text-navy hover:bg-brand/5 focus-visible:ring-brand -mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition-[transform,background-color,color] duration-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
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
