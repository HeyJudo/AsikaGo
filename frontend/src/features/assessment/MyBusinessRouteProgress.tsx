import { Link } from 'react-router'
import { ArrowRight, Check, MapIcon, Plus } from 'lucide-react'
import { BusinessPiko } from '@/components/piko/BusinessPiko'
import { EMPTY_LINE, ERROR_LINE, LOADING_LINE, useCompanion } from '@/components/piko/pikoCompanion'
import type { RoadmapResponse } from '@/lib/queries'
import { useStrings } from '@/lib/language'
import { myBusinessStrings } from './myBusinessStrings'

type Props = {
  roadmap: RoadmapResponse | null | undefined
  status: string
  isPending: boolean
  isError: boolean
  isFetching: boolean
  onRetry: () => void
}

export function MyBusinessRouteProgress({ roadmap, status, isPending, isError, isFetching, onRetry }: Props) {
  const s = useStrings(myBusinessStrings)
  const hasSteps = !!roadmap?.steps.length
  const allDone = hasSteps && roadmap.nextStepNumber === null
  const nextStep = roadmap?.nextStepNumber == null ? undefined
    : roadmap.steps.find(step => Number(step.number) === Number(roadmap.nextStepNumber))
  const showLink = hasSteps || (!isPending && (!isError || roadmap !== undefined))
  const heading = allDone ? s.allDone : status
  const piko = useCompanion(
    hasSteps ? { done: Number(roadmap.completedSteps) || 0, total: roadmap.steps.length, allDone, step: nextStep?.name } : undefined,
    isPending ? LOADING_LINE : isError && roadmap === undefined ? ERROR_LINE : EMPTY_LINE,
  )

  return (
    <section aria-label={s.progressRegion} className="mx-auto w-full max-w-[38rem] min-w-0 rounded-3xl border bg-white p-5 pb-2 shadow-sm @lg:p-7 @lg:pb-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b pb-4">
        {hasSteps && (
          <p
            role="progressbar"
            aria-label={s.stepsDone}
            aria-valuemin={0}
            aria-valuemax={roadmap.steps.length}
            aria-valuenow={Number(roadmap.completedSteps)}
            aria-valuetext={s.stepsDoneText(roadmap.completedSteps, roadmap.steps.length)}
            className="text-brand text-4xl font-bold tracking-tight tabular-nums @lg:text-5xl"
          >
            {roadmap.completedSteps}/{roadmap.steps.length}
          </p>
        )}
        <div className="min-w-36 flex-1">
          <h2 className="text-base font-bold @lg:text-lg">
            {heading}
          </h2>
          {hasSteps && <p className="text-muted-foreground text-sm">{s.percent(roadmap.progressPercent)}</p>}
          {!hasSteps && isPending && <p role="status" className="text-sm">{s.loading}</p>}
        </div>
      </div>

      {/* min-h-16 holds a two-line bubble, so the panel does not jump when the line changes after loading. */}
      <div className="my-5 flex min-h-16 items-center gap-3">
        <BusinessPiko reaction={piko.reaction} idle={piko.idle} className="size-14 shrink-0 @lg:size-16" />
        <p className="bg-cream relative rounded-2xl rounded-bl-sm px-4 py-3 text-sm font-medium text-pretty wrap-anywhere before:absolute before:bottom-0 before:-left-2 before:border-4 before:border-transparent before:border-r-cream before:border-b-cream">
          {piko.text}
        </p>
      </div>

      {nextStep && (
        <h3 className="mb-4 text-xl leading-tight font-bold tracking-tight wrap-anywhere @lg:text-2xl">
          <span className="text-brand mb-1.5 block text-xs font-bold tracking-widest uppercase">{s.next(nextStep.number)}</span>
          {nextStep.name}
        </h3>
      )}
      {showLink && (
        <Link to={nextStep ? `/roadmap/steps/${nextStep.number}` : '/roadmap'}
          aria-label={nextStep ? s.requirementsFor(nextStep.name) : undefined}
          className="bg-gold text-navy flex min-h-13 items-center justify-between gap-3 rounded-2xl px-5 py-3 font-semibold transition-colors hover:bg-gold/80">
          {nextStep ? s.requirements : hasSteps ? s.seeRoadmap : s.yourRoadmap}
          <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
      )}
      {isError && (
        <div className="mt-3">
          <p role="alert" className="text-destructive text-sm">
            {roadmap !== undefined ? s.refreshError : s.loadError}
          </p>
          <button type="button" disabled={isFetching} onClick={onRetry} className="min-h-11 font-semibold underline">
            {isFetching ? s.retrying : s.retry}
          </button>
        </div>
      )}
      <details className="group mt-1 text-sm">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold">
          {s.details}
          <Plus aria-hidden="true" className="size-5 group-open:rotate-45" />
        </summary>
        <div className="space-y-2 border-t py-3">
          <p className="flex items-center gap-2"><Check aria-hidden="true" className="size-4" /> {s.pointA}</p>
          <p className="flex items-center gap-2">
            {allDone && <Check aria-hidden="true" className="size-4" />}
            {s.destination}
          </p>
          {nextStep && (
            <Link to="/roadmap" className="text-brand flex min-h-11 items-center gap-2 font-semibold">
              <MapIcon className="size-5 shrink-0" aria-hidden="true" /> {s.viewRoadmap}
            </Link>
          )}
        </div>
      </details>
    </section>
  )
}
