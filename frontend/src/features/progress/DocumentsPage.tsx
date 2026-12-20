import { useId, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProgressBar } from '@/components/Motion'
import { StatusIcon } from '@/components/StatusIcon'
import { Centered, FullPageError, FullPageLoader } from '@/components/PageStates'
import { DocumentFold, DocumentRow, SharedSource } from '@/features/progress/DocumentRow'
import { DocumentPhotos } from '@/features/progress/DocumentPhotos'
import {
  type DocumentBucket,
  computeDocumentsSummary,
  computeStepDocumentCounts,
  getSharedSource,
  groupDocumentSteps,
  partitionDocuments,
  splitStepStandardDocs,
} from '@/features/progress/documentHelpers'
import { NoProfileState } from '@/features/roadmap/RoadmapPage'
import { GuestBanner } from '@/features/auth/GuestBanner'
import { documentStrings } from '@/features/progress/strings'
import { useStrings } from '@/lib/language'
import { CONTENT_FADE, SMOOTH_SPRING } from '@/lib/motion'
import { type Documents, type Requirement, useDocuments, useSetNotApplicable, useSetRequirementPrepared } from '@/lib/queries'

type DocumentStep = Documents['steps'][number]

function EmptyIllustration() {
  return (
    <svg className="h-auto w-64 max-w-full drop-shadow-sm" viewBox="0 0 260 150" aria-hidden="true">
      <rect x="4" y="4" width="252" height="142" rx="18" fill="#fff" stroke="var(--border)" />
      <path
        d="M36 112 C 84 112, 92 52, 140 56 S 196 40, 222 38"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="3"
        strokeDasharray="7 6"
        strokeLinecap="round"
        opacity=".5"
      />
      <circle cx="36" cy="112" r="14" fill="var(--navy)" />
      <text x="36" y="117" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff">A</text>
      <rect x="200" y="24" width="44" height="28" rx="14" fill="var(--brand)" />
      <text x="222" y="43" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">Biz</text>
      <ellipse cx="130" cy="106" rx="26" ry="3.5" fill="var(--navy)" opacity=".15" />
      <rect x="108" y="45" width="44" height="54" rx="7" fill="#fff" stroke="var(--navy)" strokeWidth="2.5" />
      <rect x="120" y="39" width="20" height="10" rx="3" fill="var(--navy)" />
      <text x="130" y="85" textAnchor="middle" fontSize="30" fontWeight="800" fill="var(--brand)">?</text>
    </svg>
  )
}

function DocumentsPageRow({
  req,
  hideSource,
  onBeforeToggle,
}: {
  req: Requirement
  hideSource: boolean
  onBeforeToggle?: (req: Requirement) => void
}) {
  const { mutate, isError } = useSetRequirementPrepared(req.id)
  const notApplicable = useSetNotApplicable(req.id)

  return (
    <DocumentRow
      requirement={req}
      isError={isError}
      hideSource={hideSource}
      onToggle={(isPrepared) => {
        onBeforeToggle?.(req)
        mutate(isPrepared)
      }}
      onNotApplicable={(reason) => notApplicable.mutate(reason)}
      notApplicablePending={notApplicable.isPending}
      notApplicableError={notApplicable.isError}
    >
      {req.allowsPhoto && !req.notApplicableReason && <DocumentPhotos requirement={req} queryKey={['roadmap-documents']} />}
    </DocumentRow>
  )
}

function StepSubtitle({ step }: { step: DocumentStep }) {
  const s = useStrings(documentStrings)
  const { missing, ready, total, notApplicable } = computeStepDocumentCounts(step.requirements)

  if (total === 0) {
    return (
      <p className="text-muted-foreground mt-0.5 text-sm font-medium">
        {notApplicable > 0 ? s.doesntApplyToYou : s.onlyForSome}
      </p>
    )
  }

  if (missing === 0) {
    return (
      <p className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm font-medium">
        <span className="text-brand inline-flex items-center gap-1 font-semibold">
          <Check className="size-3.5" strokeWidth={2.75} aria-hidden="true" />
          {s.allReady}
        </span>
        <span aria-hidden="true">·</span>
        <span>{s.readyOf(ready, total)}</span>
      </p>
    )
  }

  return (
    <p className="text-muted-foreground mt-0.5 text-sm font-medium">
      <span className="text-navy font-semibold">{s.missing(missing)}</span> · {s.readyOf(ready, total)}
    </p>
  )
}

function StepDocumentsContent({ step }: { step: DocumentStep }) {
  const s = useStrings(documentStrings)
  const num = Number(step.number)
  const sharedSource = getSharedSource(step.requirements)
  const { standard, someBusinesses, notApplicable } = partitionDocuments(step.requirements)

  // Only pin a document's slot after a local toggle on this visit so fresher refetched data
  // updates the missing/Ready split, while tapping a checkbox never jumps the row away mid-tap.
  const [localBuckets, setLocalBuckets] = useState<Readonly<Record<string, DocumentBucket>>>({})

  const pinRowBeforeToggle = (req: Requirement) => {
    setLocalBuckets((prev) =>
      req.id in prev ? prev : { ...prev, [req.id]: req.isPrepared ? 'ready' : 'missing' },
    )
  }

  const { directDocs, foldedReadyDocs } = splitStepStandardDocs(standard, localBuckets)

  return (
    <div>
      {sharedSource && <SharedSource source={sharedSource} className="mb-2" />}

      {directDocs.length > 0 && (
        <ul className="flex list-none flex-col">
          {directDocs.map((req) => (
            <DocumentsPageRow
              key={req.id}
              req={req}
              hideSource={sharedSource !== null}
              onBeforeToggle={pinRowBeforeToggle}
            />
          ))}
        </ul>
      )}

      {foldedReadyDocs.length > 0 && (
        <DocumentFold
          label={s.ready}
          count={foldedReadyDocs.length}
          className={directDocs.length > 0 ? 'mt-1.5' : 'border-t-0'}
        >
          <ul className="flex list-none flex-col">
            {foldedReadyDocs.map((req) => (
              <DocumentsPageRow
                key={req.id}
                req={req}
                hideSource={sharedSource !== null}
                onBeforeToggle={pinRowBeforeToggle}
              />
            ))}
          </ul>
        </DocumentFold>
      )}

      {notApplicable.length > 0 && (
        <DocumentFold
          label={s.doesntApplyToYou}
          count={notApplicable.length}
          className={directDocs.length > 0 || foldedReadyDocs.length > 0 ? 'mt-1' : 'border-t-0'}
        >
          <ul className="flex list-none flex-col">
            {notApplicable.map((req) => (
              <DocumentsPageRow key={req.id} req={req} hideSource={sharedSource !== null} />
            ))}
          </ul>
        </DocumentFold>
      )}

      {someBusinesses.length > 0 && (
        <DocumentFold
          label={s.onlyForSome}
          count={someBusinesses.length}
          className={directDocs.length > 0 || foldedReadyDocs.length > 0 ? 'mt-1' : 'border-t-0'}
        >
          <ul className="flex list-none flex-col">
            {someBusinesses.map((req) => (
              <DocumentsPageRow key={req.id} req={req} hideSource={sharedSource !== null} />
            ))}
          </ul>
        </DocumentFold>
      )}

      <Link
        to={`/roadmap/steps/${num}`}
        className="bg-brand hover:bg-brand-dark focus-visible:ring-brand mt-3.5 inline-flex min-h-11 items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-white shadow-xs transition-[transform,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        {s.openStep(num)}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  )
}

function ComingUpRow({ step }: { step: DocumentStep }) {
  const s = useStrings(documentStrings)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const reducedMotion = useReducedMotion()
  const num = Number(step.number)
  const { missing, total, notApplicable } = computeStepDocumentCounts(step.requirements)
  const statusText = total === 0
    ? notApplicable > 0 ? s.doesntApplyShort : s.optional
    : missing === 0 ? s.allReady : s.missing(missing)

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="hover:bg-brand/5 focus-visible:ring-brand flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-[transform,background-color] duration-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 md:px-5"
      >
        <span className="bg-cream-deep text-navy grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums">
          {num}
        </span>
        <span className="text-navy min-w-0 flex-1 text-sm font-semibold leading-snug break-words sm:text-base">
          {step.name}
        </span>
        <span className="text-muted-foreground shrink-0 text-xs font-medium whitespace-nowrap tabular-nums">
          {statusText}
        </span>
        <motion.span
          initial={false}
          animate={{ rotate: open ? 90 : 0 }}
          transition={reducedMotion ? { duration: 0 } : SMOOTH_SPRING}
          className="text-muted-foreground inline-flex shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          <ChevronRight className="size-4" />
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
              className="px-4 pb-4 pt-1 md:px-5 md:pb-5"
            >
              <div className="mb-2.5">
                <StepSubtitle step={step} />
              </div>
              <StepDocumentsContent step={step} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function DoneStepRow({ step }: { step: DocumentStep }) {
  const s = useStrings(documentStrings)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const reducedMotion = useReducedMotion()
  const num = Number(step.number)
  const { ready, total } = computeStepDocumentCounts(step.requirements)

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="hover:bg-navy/5 focus-visible:ring-brand -mx-2 flex min-h-11 w-[calc(100%+1rem)] cursor-pointer items-center gap-1.5 sm:gap-2.5 rounded-xl px-2 py-2.5 text-left transition-[transform,background-color] duration-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        <span className="sr-only">
          {s.stepDoneSr(num, step.name, ready, total)}
        </span>
        <StatusIcon kind="done" className="text-brand size-4 shrink-0" />
        <span className="text-navy line-clamp-2 min-w-0 flex-1 text-sm font-medium" aria-hidden="true">
          {s.stepLine(num, step.name)}
        </span>
        <span
          className="text-muted-foreground shrink-0 self-start text-xs leading-5 font-medium whitespace-nowrap tabular-nums"
          aria-hidden="true"
        >
          {s.readyOf(ready, total)}
        </span>
        <motion.span
          initial={false}
          animate={{ rotate: open ? 90 : 0 }}
          transition={reducedMotion ? { duration: 0 } : SMOOTH_SPRING}
          className="text-muted-foreground inline-flex shrink-0 items-center justify-center"
          aria-hidden="true"
        >
          <ChevronRight className="size-4" />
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
              className="border-border/80 mt-1 mb-3 rounded-xl border bg-white p-4"
            >
              <div className="mb-2.5">
                <StepSubtitle step={step} />
              </div>
              <StepDocumentsContent step={step} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function DocumentsView({ docs }: { docs: Documents }) {
  const s = useStrings(documentStrings)
  const summary = computeDocumentsSummary(docs.steps)
  const readyPercent = summary.total === 0 ? 0 : (summary.ready / summary.total) * 100
  const { nextStep, comingUpSteps, doneSteps } = groupDocumentSteps(docs.steps)

  return (
    <div className={`${CONTENT_FADE} bg-cream min-h-[calc(100svh-4rem)] px-4 py-3 pb-12 md:px-8 md:py-6 md:pb-16`}>
      <div className="mx-auto max-w-2xl">
        <Link
          to="/roadmap"
          className="text-brand hover:bg-brand/10 -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="size-4.5" aria-hidden="true" />
          {s.myRoadmap}
        </Link>

        <h1 className="text-navy mt-1 text-2xl font-extrabold tracking-tight break-words md:text-3xl">
          {s.allDocuments}
        </h1>

        {/* Summary card: flat white, gold progress bar is the only gold on screen */}
        <section className="border-border/80 mt-3 rounded-2xl border bg-white px-4 py-3.5 md:px-5 md:py-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-navy text-base font-bold">
              {s.readyOf(summary.ready, summary.total)}
            </span>
            <span className="text-navy text-base font-extrabold tabular-nums">
              {summary.percent}%
            </span>
          </div>
          <ProgressBar
            percent={readyPercent}
            className="mt-2.5 h-2.5"
            role="progressbar"
            aria-label={s.documentsReady}
            aria-valuemin={0}
            aria-valuemax={summary.total}
            aria-valuenow={summary.ready}
            aria-valuetext={s.documentsReadyText(summary.ready, summary.total)}
          />
          {summary.uncheckedSomeBusinesses > 0 && (
            <p className="text-muted-foreground mt-2 flex items-center gap-1.5 text-xs font-medium">
              <StatusIcon kind="mayNotApply" className="text-brand size-3.5 shrink-0" />
              <span>{s.plusOnlyForSome(summary.uncheckedSomeBusinesses)}</span>
            </p>
          )}
        </section>

        {/* Next card: the only raised (white, shadow) card on screen */}
        {nextStep && (
          <section className="mt-6" aria-labelledby="documents-next-heading">
            <h2
              id="documents-next-heading"
              className="text-muted-foreground mb-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase"
            >
              <StatusIcon kind="next" className="text-brand size-3.5 shrink-0" />
              {s.next}
            </h2>
            <div className="ring-border/70 rounded-2xl bg-white p-4 shadow-md shadow-navy/8 ring-1 md:p-6">
              <div className="mb-3 flex items-start gap-3">
                <span className="bg-brand mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white tabular-nums">
                  {Number(nextStep.number)}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-navy text-lg font-bold leading-snug break-words">
                    {nextStep.name}
                  </h3>
                  <StepSubtitle step={nextStep} />
                </div>
              </div>
              <StepDocumentsContent key={Number(nextStep.number)} step={nextStep} />
            </div>
          </section>
        )}

        {/* Placed below the Next card so a new guest sees summary + Next missing docs on the first 360px screen */}
        {nextStep && (
          <div className="mt-6 empty:hidden">
            <GuestBanner />
          </div>
        )}

        {/* Coming up: one flat white card, rows split by hairlines */}
        {comingUpSteps.length > 0 && (
          <section className="mt-7" aria-labelledby="documents-coming-up-heading">
            <h2
              id="documents-coming-up-heading"
              className="text-muted-foreground mb-2.5 text-xs font-bold tracking-wider uppercase"
            >
              {s.comingUp}
            </h2>
            <div className="border-border/80 divide-border/70 divide-y overflow-hidden rounded-2xl border bg-white">
              {comingUpSteps.map((step) => (
                <ComingUpRow key={Number(step.number)} step={step} />
              ))}
            </div>
          </section>
        )}

        {/* Done: plain rows on the cream page background */}
        {doneSteps.length > 0 && (
          <section className="mt-7" aria-labelledby="documents-done-heading">
            <h2
              id="documents-done-heading"
              className="text-muted-foreground mb-1.5 text-xs font-bold tracking-wider uppercase"
            >
              {s.done}
            </h2>
            <div className="divide-border/60 divide-y">
              {doneSteps.map((step) => (
                <DoneStepRow key={Number(step.number)} step={step} />
              ))}
            </div>
          </section>
        )}

        {/* When every step is done, Done rows sit directly under the summary and GuestBanner sits below */}
        {!nextStep && (
          <div className="mt-6 empty:hidden">
            <GuestBanner />
          </div>
        )}
      </div>
    </div>
  )
}

export function DocumentsPage() {
  const s = useStrings(documentStrings)
  const { data: docs, isPending, isError, refetch } = useDocuments()

  if (isPending) {
    return <FullPageLoader label={s.loading} />
  }

  if (isError) {
    return <FullPageError onRetry={() => void refetch()} />
  }

  if (!docs) {
    return <NoProfileState />
  }

  const hasRequirements = docs.steps.some((step) => step.requirements.length > 0)

  if (!hasRequirements) {
    return (
      <Centered>
        <EmptyIllustration />
        <h1 className="text-navy text-xl font-bold">{s.nothingYet}</h1>
        <Button asChild className="h-11 rounded-full px-6 font-semibold">
          <Link to="/roadmap">{s.backToRoadmap}</Link>
        </Button>
      </Centered>
    )
  }

  return <DocumentsView docs={docs} />
}
