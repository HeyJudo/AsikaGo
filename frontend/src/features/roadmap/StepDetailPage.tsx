import { createElement, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { useReducedMotion } from 'motion/react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  ClipboardList,
  Info,
  ListChecks,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ProgressBar } from '@/components/Motion'
import { StatusIcon, type StatusIconHandle } from '@/components/StatusIcon'
import { FullPageError, FullPageLoader } from '@/components/PageStates'
import { DocumentFold, DocumentRow, SharedSource } from '@/features/progress/DocumentRow'
import { DocumentPhotos } from '@/features/progress/DocumentPhotos'
import {
  computeStepDocumentCounts,
  getSharedSource,
  partitionDocuments,
} from '@/features/progress/documentHelpers'
import { isLastStep, StepCelebration } from '@/features/roadmap/StepCelebration'
import { StepNotFound } from '@/features/roadmap/StepNotFound'
import { isOnlineOnly, WhereToGo } from '@/features/roadmap/WhereToGo'
import { stepIcon, useStepIconTrigger } from '@/features/roadmap/stepIcons'
import { GuestBanner } from '@/features/auth/GuestBanner'
import { AskChat } from '@/features/assistant/AskChat'
import { formatDocDate } from '@/features/progress/strings'
import { stepStrings } from '@/features/roadmap/stepStrings'
import { buzz } from '@/lib/feedback'
import { useLanguage, useStrings } from '@/lib/language'
import { type Requirement, type RoadmapResponse, useRoadmapStep, useSetNotApplicable, useUpdateRequirement, useUpdateStepStatus } from '@/lib/queries'

export function onMarkDone(
  done: boolean,
  deps: { play(): void; buzz(): void; update(v: boolean): void },
): void {
  if (done) {
    deps.play()
    deps.buzz()
  }
  deps.update(done)
}

function StepDocumentRow({
  req,
  stepNumber,
  hideSource,
}: {
  req: Requirement
  stepNumber: number
  hideSource: boolean
}) {
  const { mutate, isError } = useUpdateRequirement(stepNumber)
  const notApplicable = useSetNotApplicable(req.id)
  const isPending = useIsMutating({
    mutationKey: ['prepare-requirement', stepNumber],
    predicate: (mutation) => (mutation.state.variables as { requirementId: string }).requirementId === req.id,
  }) > 0

  return (
    <DocumentRow
      requirement={req}
      disabled={isPending}
      isError={isError}
      hideSource={hideSource}
      onToggle={(isPrepared) => mutate({ requirementId: req.id, isPrepared })}
      onNotApplicable={(reason) => notApplicable.mutate(reason)}
      notApplicablePending={notApplicable.isPending}
      notApplicableError={notApplicable.isError}
    >
      {req.allowsPhoto && !req.notApplicableReason && <DocumentPhotos requirement={req} queryKey={['roadmap-step', stepNumber]} />}
    </DocumentRow>
  )
}

export function StepDetailPage() {
  const { number } = useParams<{ number: string }>()
  const stepNumber = Number(number)

  if (!Number.isInteger(stepNumber) || stepNumber < 1) {
    return <StepNotFound />
  }

  return <StepDetailContent key={stepNumber} number={stepNumber} />
}

function StepDetailContent({ number }: { number: number }) {
  const s = useStrings(stepStrings)
  const { lang } = useLanguage()
  const { data: step, isLoading, isError, refetch } = useRoadmapStep(number)
  const { mutate: updateStatus, isPending, isError: saveError } = useUpdateStepStatus(number)
  const doneRef = useRef<StatusIconHandle>(null)
  const { active: iconActive, handlers: iconHandlers } = useStepIconTrigger()
  const reducedMotion = useReducedMotion()
  const [celebrating, setCelebrating] = useState<null | 'cheer' | 'big'>(null)
  // Which card's button saved last, so a save error shows once, next to that button.
  const [savedFrom, setSavedFrom] = useState<'top' | 'bottom'>('bottom')
  const queryClient = useQueryClient()

  if (isLoading) {
    return <FullPageLoader label={s.loading} />
  }

  if (isError) {
    return <FullPageError onRetry={refetch} />
  }

  if (!step) {
    return <StepNotFound />
  }

  const done = step.status === 'Completed'
  const docCounts = computeStepDocumentCounts(step.requirements)
  const sharedSource = getSharedSource(step.requirements)
  const {
    standard: standardRequirements,
    someBusinesses: someBusinessesRequirements,
    notApplicable: notApplicableRequirements,
  } = partitionDocuments(step.requirements)

  function markNotDone(from: 'top' | 'bottom') {
    setSavedFrom(from)
    onMarkDone(false, {
      play: () => doneRef.current?.play(),
      buzz,
      update: (value) => {
        setCelebrating(null)
        updateStatus(value)
      },
    })
  }

  const saveErrorAlert = (
    <Alert variant="destructive" className="mt-3">
      <AlertCircle className="size-4" />
      <AlertDescription>{s.saveError}</AlertDescription>
    </Alert>
  )

  return (
    <AskChat stepNumber={Number(step.number)} className="bg-cream min-h-[calc(100svh-4rem)] px-6 py-4 md:px-8 md:py-6">
      {done && celebrating && <StepCelebration big={celebrating === 'big'} onEnd={() => setCelebrating(null)} />}
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Link
          to="/roadmap"
          className="text-brand hover:bg-brand/10 -ml-2 inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-full px-2 text-sm font-semibold"
        >
          <ArrowLeft className="size-4.5" />
          {s.myRoadmap}
        </Link>

        <GuestBanner />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-gold text-navy inline-block rounded-full px-3 py-0.5 text-sm font-bold">
              {s.stepOf(step.number, step.totalSteps)}
            </span>
            {done && (
              <span className="bg-gold text-navy inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold">
                <StatusIcon kind="done" className="size-3.5 shrink-0" />
                {s.done}
              </span>
            )}
            {step.status === 'InProgress' && (
              <span className="bg-brand/10 text-brand inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold">
                <span className="border-brand size-2 rounded-full border-2 border-r-transparent" aria-hidden="true" />
                {s.inProgress(docCounts.ready, docCounts.total)}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-start gap-3">
            <span
              className="bg-brand/10 text-brand mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl"
              {...iconHandlers}
            >
              {createElement(stepIcon(step.stepId), {
                className: 'size-7 shrink-0',
                animate: iconActive,
                'aria-hidden': true,
              })}
            </span>
            <h1 className="text-navy min-w-0 break-words text-3xl font-extrabold md:text-4xl">
              {step.name}
            </h1>
          </div>
        </div>

        {/* Done-box: shown when the step is completed */}
        {done && (
          <div
            role="status"
            className="border-gold/70 bg-gold/20 flex flex-col items-start gap-3 rounded-2xl border p-3.5 font-semibold leading-relaxed text-navy md:flex-row md:items-center md:justify-between md:p-4"
          >
            <p className="flex items-center gap-2.5">
              <span className="bg-gold grid size-8 shrink-0 place-items-center rounded-full">
                <StatusIcon kind="done" className="text-navy size-4.5" />
              </span>
              {s.markedDone(step.completedAt ? formatDocDate(lang, step.completedAt) : null)}
            </p>
            <Button
              variant="outline"
              className="border-brand text-brand hover:bg-brand/5 h-11 shrink-0 rounded-full bg-white px-6 font-semibold"
              disabled={isPending}
              onClick={() => markNotDone('top')}
            >
              {s.markNotDone}
            </Button>
          </div>
        )}
        {done && saveError && savedFrom === 'top' && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription>{s.saveError}</AlertDescription>
          </Alert>
        )}

        {step.conditionNote && (
          <div
            className="border-gold/70 bg-gold/20 flex gap-2.5 rounded-2xl border p-3.5 font-medium leading-relaxed text-navy"
            role="note"
          >
            <StatusIcon kind="mayNotApply" className="text-brand mt-0.5 size-5 shrink-0" />
            <p>{step.conditionNote}</p>
          </div>
        )}

        <section className="border-border rounded-2xl border bg-white p-4 shadow-sm md:p-6">
          <h2 className="text-navy mb-3 flex items-center gap-2.5 text-lg font-bold">
            <Info className="text-brand size-5" />
            {s.whyYouNeedThis}
          </h2>
          <p className="leading-relaxed text-navy break-words">{step.description}</p>
        </section>

        <section className="border-border rounded-2xl border bg-white p-4 shadow-sm md:p-6">
          <h2 className="text-navy mb-3 flex items-center gap-2.5 text-lg font-bold">
            <ListChecks className="text-brand size-5" />
            {s.whatToDo}
          </h2>
          <ol className="flex flex-col gap-3 list-none">
            {step.actions.map((action, index) => (
              <li key={index} className="flex min-w-0 gap-3 leading-normal text-navy break-words">
                <span className="bg-brand grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white">
                  {index + 1}
                </span>
                <span className="pt-0.5">{action}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-brand rounded-2xl border-2 bg-white p-4 shadow-lg shadow-brand/15 md:p-6">
          <h2 className="text-navy mb-2 flex items-center gap-2.5 text-xl font-bold">
            <ClipboardList className="text-brand size-5" />
            {s.whatToBring}
            <span className="text-brand ml-auto whitespace-nowrap text-sm font-medium">
              {docCounts.total === 0 && docCounts.notApplicable > 0
                ? s.doesntApplyToYou
                : s.readyOf(docCounts.ready, docCounts.total)}
            </span>
          </h2>
          {step.requirements.length > 0 && (
            <ProgressBar
              percent={docCounts.total === 0 ? 0 : (docCounts.ready / docCounts.total) * 100}
              className="mb-3 h-2.5"
              role="progressbar"
              aria-label={s.documentsReady}
              aria-valuemin={0}
              aria-valuemax={docCounts.total}
              aria-valuenow={docCounts.ready}
              aria-valuetext={s.documentsReadyText(docCounts.ready, docCounts.total)}
            />
          )}
          {docCounts.uncheckedSomeBusinesses > 0 && (
            <p className="text-muted-foreground -mt-1 mb-3 flex items-center gap-1.5 text-xs font-medium">
              <StatusIcon kind="mayNotApply" className="text-brand size-3.5 shrink-0" />
              <span>{s.plusOnlyForSome(docCounts.uncheckedSomeBusinesses)}</span>
            </p>
          )}
          {sharedSource && <SharedSource source={sharedSource} className="mb-3" />}
          {step.requirements.length === 0 && (
            <p className="text-muted-foreground">{s.nothingToBring}</p>
          )}
          {standardRequirements.length > 0 && (
            <ul className="flex flex-col list-none">
              {standardRequirements.map((req) => (
                <StepDocumentRow
                  key={req.id}
                  req={req}
                  stepNumber={number}
                  hideSource={sharedSource !== null}
                />
              ))}
            </ul>
          )}
          {notApplicableRequirements.length > 0 && (
            <DocumentFold
              label={s.doesntApplyToYou}
              count={notApplicableRequirements.length}
              className={standardRequirements.length > 0 ? 'mt-2' : 'border-t-0'}
            >
              <ul className="flex flex-col list-none">
                {notApplicableRequirements.map((req) => (
                  <StepDocumentRow
                    key={req.id}
                    req={req}
                    stepNumber={number}
                    hideSource={sharedSource !== null}
                  />
                ))}
              </ul>
            </DocumentFold>
          )}
          {someBusinessesRequirements.length > 0 && (
            <DocumentFold
              label={s.onlyForSome}
              count={someBusinessesRequirements.length}
              className={standardRequirements.length > 0 ? 'mt-2' : 'border-t-0'}
            >
              <ul className="flex flex-col list-none">
                {someBusinessesRequirements.map((req) => (
                  <StepDocumentRow
                    key={req.id}
                    req={req}
                    stepNumber={number}
                    hideSource={sharedSource !== null}
                  />
                ))}
              </ul>
            </DocumentFold>
          )}
        </section>

        <WhereToGo offices={step.offices} agency={step.agency} />

        {/* Bottom card: mark done, or undo where the user tapped (S7-UX-14) */}
        {done ? (
          <section className="border-gold/70 bg-gold/20 rounded-2xl border p-4 shadow-sm md:p-6">
            <h2 className="text-navy mb-2 flex items-center gap-2.5 text-lg font-bold">
              <StatusIcon kind="done" className="text-brand size-5 shrink-0" />
              {s.stepMarkedDone}
            </h2>
            <p className="text-navy mb-3 leading-relaxed">{s.undoHint}</p>
            <Button
              variant="outline"
              className="border-brand text-brand hover:bg-brand/5 h-11 w-full rounded-full bg-white px-6 font-semibold md:w-auto"
              disabled={isPending}
              aria-busy={isPending}
              onClick={() => markNotDone('bottom')}
            >
              {isPending ? s.saving : s.markNotDone}
            </Button>
            {saveError && savedFrom === 'bottom' && saveErrorAlert}
          </section>
        ) : (
          <section className="border-border rounded-2xl border bg-white p-4 shadow-sm md:p-6">
            <h2 className="text-navy mb-2 flex items-center gap-2.5 text-lg font-bold">
              <CircleCheck className="text-brand size-5" />
              {s.doneWithStep}
            </h2>
            <p className="text-navy mb-3 leading-relaxed">
              {isOnlineOnly(step.offices)
                ? s.markDoneOnline
                : s.markDoneOffice}
            </p>
            <Button
              className="bg-brand hover:bg-brand-dark h-11 w-full rounded-full px-6 font-semibold text-white md:w-auto"
              disabled={isPending}
              aria-busy={isPending}
              onClick={() =>
                onMarkDone(true, {
                  play: () => doneRef.current?.play(),
                  buzz,
                  // Celebrate a saved step only, never a failed save.
                  update: (value) => updateStatus(value, {
                    onSuccess: () => {
                      if (reducedMotion) return
                      const roadmap = queryClient.getQueryData<RoadmapResponse | null>(['roadmap'])
                      setCelebrating(isLastStep(roadmap, Number(step.number)) ? 'big' : 'cheer')
                    },
                  }),
                })
              }
            >
              <StatusIcon ref={doneRef} kind="done" className="size-4 shrink-0" />
              {isPending ? s.saving : s.markThisDone}
            </Button>
            {saveError && saveErrorAlert}
          </section>
        )}

        <nav
          className="mt-2 flex flex-col gap-3 md:flex-row-reverse md:justify-between"
          aria-label={s.stepsNav}
        >
          {step.nextNumber ? (
            <Button
              asChild
              className={done
                ? 'bg-brand hover:bg-brand-dark h-11 rounded-full px-6 font-semibold text-white'
                : 'border-brand text-brand hover:bg-brand/5 h-11 rounded-full border bg-white px-6 font-semibold'
              }
              variant={done ? 'default' : 'outline'}
            >
              <Link to={`/roadmap/steps/${step.nextNumber}`}>
                {s.seeStep(step.nextNumber)}
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              className={done
                ? 'bg-brand hover:bg-brand-dark h-11 rounded-full px-6 font-semibold text-white'
                : 'border-brand text-brand hover:bg-brand/5 h-11 rounded-full border bg-white px-6 font-semibold'
              }
              variant={done ? 'default' : 'outline'}
            >
              <Link to="/roadmap">{s.backToRoadmap}</Link>
            </Button>
          )}

          {step.previousNumber && (
            <Button
              asChild
              variant="outline"
              className="border-brand text-brand hover:bg-brand/5 h-11 rounded-full bg-white px-6 font-semibold"
            >
              <Link to={`/roadmap/steps/${step.previousNumber}`}>
                <ArrowLeft className="mr-1 size-4" />
                {s.backToStep(step.previousNumber)}
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </AskChat>
  )
}
