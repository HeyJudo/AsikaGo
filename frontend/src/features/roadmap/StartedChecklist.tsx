import { useId, useMemo, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { AlertCircle, Check } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  buildHaveOptions,
  EMPTY_HAVE,
  firstMissingStep,
  HAVE_GROUP_LABELS,
  haveStepNumbers,
  toggleHave,
  type HaveGroup,
  type HaveOption,
} from '@/features/roadmap/startedChecklistHelpers'
import { SMOOTH_SPRING } from '@/lib/motion'
import { type RoadmapResponse, useMarkStepsDone } from '@/lib/queries'
import { cn } from '@/lib/utils'

type RoadmapStep = RoadmapResponse['steps'][number]

export function StartedChecklist({
  steps,
  onComplete,
  onSkip,
  onPartialError,
}: {
  steps: RoadmapStep[]
  onComplete: () => void
  onSkip: () => void
  onPartialError: () => void
}) {
  const headingId = useId()
  const reducedMotion = useReducedMotion()
  const options = useMemo(() => buildHaveOptions(steps, new Date().getFullYear()), [steps])
  const [have, setHave] = useState(EMPTY_HAVE)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { mutateAsync: markStepsDone, isPending } = useMarkStepsDone()
  const chosenSteps = haveStepNumbers(options, have.selected)
  const startStep = chosenSteps.length > 0 ? firstMissingStep(steps, chosenSteps) : null
  const groups = (['registration', 'city', 'bir'] as HaveGroup[])
    .map((group) => ({ group, items: options.filter((o) => o.group === group) }))
    .filter((g) => g.items.length > 0)

  function toggle(key: string) {
    setErrorMessage(null)
    setHave((prev) => toggleHave(prev, options, key))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (chosenSteps.length === 0 || isPending) return
    setErrorMessage(null)

    const { succeeded, failed } = await markStepsDone(chosenSteps)
    if (failed.length === 0) {
      onComplete()
      return
    }

    if (succeeded.length === 0) {
      setErrorMessage("We couldn't save this. Check your connection and try again.")
      return
    }

    onPartialError()
    // Keep only the documents whose steps failed, so a retry sends just those.
    const failedSet = new Set(failed)
    const retry = options.filter((o) => have.selected.has(o.key) && o.stepNumbers.some((n) => failedSet.has(n)))
    setHave({ selected: new Set(retry.map((o) => o.key)), implied: new Set() })
    const savedLabel = succeeded.length === 1 ? '1 step' : `${succeeded.length} steps`
    setErrorMessage(`We saved ${savedLabel}, but couldn't save the rest. Try again.`)
  }

  return (
    <motion.section
      aria-labelledby={headingId}
      initial={false}
      animate={{ height: 'auto', opacity: 1 }}
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0 } }
          : { height: 0, opacity: 0, transition: SMOOTH_SPRING }
      }
      className="overflow-hidden"
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="border-brand/30 rounded-2xl border bg-white p-4 shadow-sm md:p-6"
      >
        <h2 id={headingId} className="text-navy text-lg font-bold leading-snug md:text-xl">
          Which of these do you already have?
        </h2>
        <p className="text-muted-foreground mt-1 text-sm leading-normal">
          Tick what you already finished so we can start you at your next step.
        </p>

        <div className="mt-4 flex flex-col gap-4">
          {groups.map(({ group, items }) => (
            <fieldset key={group} disabled={isPending} className="min-w-0">
              <legend className="text-brand mb-1 text-xs font-semibold tracking-wide uppercase">
                {HAVE_GROUP_LABELS[group]}
              </legend>
              <ul className="grid list-none grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-x-3">
                {items.map((option) => (
                  <HaveItem
                    key={option.key}
                    option={option}
                    checked={have.selected.has(option.key)}
                    disabled={isPending}
                    reducedMotion={!!reducedMotion}
                    onToggle={() => toggle(option.key)}
                  />
                ))}
              </ul>
            </fieldset>
          ))}
        </div>

        {have.implied.size > 0 && (
          <p className="bg-gold/15 text-navy mt-3 rounded-lg px-3 py-2 text-sm leading-normal">
            A business permit needs these too, so we ticked them. Untick any you don't have.
          </p>
        )}

        {errorMessage && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="size-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Button
            type="submit"
            disabled={chosenSteps.length === 0 || isPending}
            aria-busy={isPending}
            className="bg-brand hover:bg-brand-dark h-11 w-full rounded-full px-6 font-semibold text-white sm:w-auto"
          >
            {isPending ? 'Saving…' : 'Mark these as done'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onSkip}
            className="border-brand/30 text-navy hover:bg-brand/5 h-11 w-full rounded-full bg-white px-6 font-semibold sm:w-auto"
          >
            None yet
          </Button>
          {chosenSteps.length > 0 && !isPending && (
            <span aria-live="polite" className="text-navy text-center text-sm font-medium sm:ml-auto sm:text-left">
              {startStep ? `You'll start at Step ${startStep.number}: ${startStep.name}` : "That's every step."}
            </span>
          )}
        </div>
      </form>
    </motion.section>
  )
}

function HaveItem({
  option,
  checked,
  disabled,
  reducedMotion,
  onToggle,
}: {
  option: HaveOption
  checked: boolean
  disabled: boolean
  reducedMotion: boolean
  onToggle: () => void
}) {
  return (
    <li className="min-w-0">
      <label
        className={cn(
          'group/check -mx-2 flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border px-2 py-2 transition-colors duration-100 sm:mx-0 sm:px-2.5',
          checked ? 'border-brand/30 bg-brand/6' : 'hover:bg-brand/5 active:bg-brand/10 border-transparent',
          disabled && 'cursor-wait opacity-70',
        )}
      >
        <span className="relative mt-0.5 grid shrink-0 place-items-center transition-transform duration-100 ease-out group-active/check:scale-90 motion-reduce:transition-none motion-reduce:group-active/check:scale-100">
          <input
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={onToggle}
            className="border-brand checked:bg-brand focus-visible:ring-brand size-5 cursor-pointer appearance-none rounded-[5px] border-2 bg-white transition-colors duration-150 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait"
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
            <Check className="size-3.5 text-white" strokeWidth={3} aria-hidden="true" />
          </motion.span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-navy block text-sm font-semibold leading-snug break-words">{option.label}</span>
          {option.hint && (
            <span className="text-muted-foreground mt-0.5 block text-xs leading-normal">{option.hint}</span>
          )}
        </span>
      </label>
    </li>
  )
}
