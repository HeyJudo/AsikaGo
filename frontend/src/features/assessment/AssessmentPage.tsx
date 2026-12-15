import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CircleHelp,
  ClipboardList,
  Compass,
  FileCheck2,
  Loader2,
  Info,
  Lock,
  Mic,
  MicOff,
  MapPinned,
  Route,
  ShoppingBag,
  Sparkles,
  Store,
  User,
  UserRoundCheck,
  Users,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useAuth } from '@/app/AuthProvider'
import { ApiError, apiFetch } from '@/lib/api'
import { useAssessmentOptions, useBusinessProfile, type BusinessProfile } from '@/lib/queries'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Piko } from '@/components/piko/Piko'
import { RadioGroup } from '@/components/ui/radio-group'
import { ChoiceCard } from './ChoiceCard'
import { NOT_SURE, NotSureHelper, answerOwner, helperAfterPick, type HelperAnswer } from './NotSureHelper'
import { RouteProgress } from './RouteProgress'
import { draftKey, parseDraft } from './draft'
import { applySuggestions, EMPTY_SUGGESTIONS, extractionNextAction, readSuggestions, suggestionNotice, type SuggestedField, type Suggestions } from './extraction'
import { describeRoadmapChange } from './roadmapChange'
import { DESCRIPTION_LIMIT, RECORD_SECONDS } from './descriptionAudio'
import { useDescriptionMic } from './useDescriptionMic'
import { formatTime } from '@/voice-precheck/helpers'

type Field = 'businessName' | 'businessType' | 'categoryId' | 'registrationStatus'
type Values = Record<Field, string>

const STEPS = ['intro', 'describe', 'name', 'type', 'category', 'status', 'review'] as const
type Step = (typeof STEPS)[number]

const PROGRESS_LABELS = ['Name', 'Type', 'Category', 'Status', 'Review']

// Exact wording must match US-001-BE-03 validation messages
const ERROR_MESSAGES = {
  businessType: 'Please choose a business type.',
  categoryId: 'Please choose a business category.',
  registrationStatus: 'Please tell us where you are in the process.',
  businessName: 'Business name must be 100 characters or less.',
} as const

const FIELD_STEP: Record<Field, Step> = {
  businessName: 'name',
  businessType: 'type',
  categoryId: 'category',
  registrationStatus: 'status',
}
const FIELD_ORDER: Field[] = ['businessName', 'businessType', 'categoryId', 'registrationStatus']

// Wireframe copy, keyed by the exact API strings; unknown values fall back to the raw name
const TYPE_DESCRIPTIONS: Record<string, string> = {
  'Sole Proprietorship': 'You own the business alone. Most small businesses and sari-sari stores start here.',
  Partnership: 'Two or more people run the business together and share profits and responsibilities.',
  Corporation: 'A separate legal entity owned by shareholders. Common for larger or investor-backed businesses.',
  'One Person Corporation':
    'Like a corporation, but owned by a single person. Gives you limited liability without needing co-founders.',
}

const TYPE_ICONS: Record<string, LucideIcon> = {
  'Sole Proprietorship': User,
  Partnership: Users,
  Corporation: Building2,
  'One Person Corporation': UserRoundCheck,
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Food and Beverage': UtensilsCrossed,
  Retail: ShoppingBag,
  Services: Wrench,
}

const STATUS_COPY: Record<string, { label: string; description: string; icon: LucideIcon }> = {
  Planning: { label: "Planning — I haven't started yet", description: 'I want to know what I need before I begin.', icon: Compass },
  Started: {
    label: "Started — I've done some papers already",
    description: "For example, I've registered my business name or got my barangay clearance.",
    icon: FileCheck2,
  },
}

const INTRO_ROWS = [
  { icon: ClipboardList, text: 'Tell us about your business' },
  { icon: MapPinned, text: "We match Pasig City's permits" },
  { icon: Route, text: 'Get your step-by-step roadmap' },
]

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-destructive">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  )
}

function firstFocusable(root: HTMLElement | null) {
  return root?.querySelector<HTMLElement>('input, textarea, [role="radio"]') ?? null
}

// No exit animation: with mode="wait" it delayed every new screen. The enter slide still shows direction.
const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.2, ease: 'easeOut' as const } },
}

// One screen. On mount focuses the first field (after a failed step) or the heading (screen readers announce it).
// Piko speaks from the left, the way onboarding flows like Duolingo's put the guide beside the question.
function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div data-piko-bubble className="relative min-w-0 rounded-2xl border border-cream-deep bg-white px-4 py-3 shadow-sm shadow-navy/5 before:absolute before:top-1/2 before:-left-[7px] before:size-3 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-cream-deep before:bg-white">
      {children}
    </div>
  )
}

function StepFrame({
  title,
  dir,
  focusField,
  lead,
  piko,
  children,
}: {
  title: string
  dir: number
  focusField: boolean
  lead?: React.ReactNode
  piko?: 0 | 1 | 2
  children: React.ReactNode
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const target = focusField ? firstFocusable(rootRef.current) : null
    ;(target ?? headingRef.current)?.focus()
  }, [focusField])

  return (
    <motion.div ref={rootRef} custom={dir} variants={slide} initial="enter" animate="center">
      {lead}
      {piko === undefined ? (
        <h1 ref={headingRef} tabIndex={-1} className="mb-2 text-2xl font-bold text-navy outline-none">
          {title}
        </h1>
      ) : (
        <div className="mb-3 flex items-center gap-3">
          <Piko mood={piko} className="h-22 w-auto shrink-0 sm:h-26" />
          <Bubble>
            <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold text-balance text-navy outline-none sm:text-2xl">
              {title}
            </h1>
          </Bubble>
        </div>
      )}
      {children}
    </motion.div>
  )
}

const BUTTON_PRIMARY = 'h-12 flex-1 rounded-xl bg-navy text-[15px] font-bold text-white hover:bg-navy/90'

function Actions({ sticky = false, children }: { sticky?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={
        sticky
          ? 'sticky bottom-0 z-10 -mx-1 mt-8 flex flex-col-reverse gap-3 border-t border-cream-deep bg-white px-1 pt-3 pb-4 sm:static sm:z-auto sm:mx-0 sm:flex-row sm:border-t-0 sm:bg-transparent sm:p-0'
          : 'mt-8 flex flex-col-reverse gap-3 sm:flex-row'
      }
    >
      {children}
    </div>
  )
}

function Tap({ children }: { children: React.ReactNode }) {
  return (
    <motion.div className="flex flex-1" whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
      {children}
    </motion.div>
  )
}

export function AssessmentPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const { data: options, isLoading: optionsLoading, isError: optionsError, refetch: refetchOptions } = useAssessmentOptions()
  const { data: profile, isLoading: profileLoading, isError: profileError, refetch: refetchProfile } = useBusinessProfile()

  const { user } = useAuth()
  const key = draftKey(user?.id ?? 'none')
  // A refresh mid-onboarding restores the answers so Back shows them (S7-UX-07). It wins over the saved profile.
  const [restored] = useState(() => parseDraft(sessionStorage.getItem(key)))
  const [values, setValues] = useState<Values>(
    restored?.values ?? { businessName: '', businessType: '', categoryId: '', registrationStatus: '' },
  )

  const [prefilled, setPrefilled] = useState(!!restored)
  const [description, setDescription] = useState(restored?.description ?? '')
  const [descriptionError, setDescriptionError] = useState(false)
  const [extractionUnclear, setExtractionUnclear] = useState(false)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const [extracting, setExtracting] = useState(false)
  const [suggestions, setSuggestions] = useState<Suggestions>(EMPTY_SUGGESTIONS)
  const [extractionAttempted, setExtractionAttempted] = useState(false)
  const manual = useRef<Partial<Record<SuggestedField, boolean>>>({})
  const extraction = useRef<{ controller: AbortController; timer: ReturnType<typeof setTimeout> } | null>(null)
  if (profile && !prefilled) {
    setPrefilled(true)
    setValues({
      businessName: profile.businessName || '',
      businessType: profile.businessType || '',
      categoryId: profile.categoryId || '',
      registrationStatus: profile.registrationStatus || '',
    })
  }

  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [saveNetworkError, setSaveNetworkError] = useState(false)
  const [confirmingRoadmapChange, setConfirmingRoadmapChange] = useState(false)
  const [focusField, setFocusField] = useState(false)
  const returnToReview = useRef(false)

  // Kept across a refresh only: leaving the page (or saving, which navigates away) drops the draft.
  useEffect(() => {
    if (profileLoading) return
    sessionStorage.setItem(key, JSON.stringify({ values, description }))
    return () => sessionStorage.removeItem(key)
  }, [key, profileLoading, values, description])

  const isLoading = optionsLoading || profileLoading
  const isError = optionsError || profileError
  const ready = !isLoading && !isError && !!options

  // Resolve the step: URL param, defaulted by saved profile, clamped to the first unanswered required step
  const requested = params.get('step')
  const requestedStep = STEPS.find((s) => s === requested)
  let step: Step = requestedStep ?? (profile ? 'review' : 'intro')
  if (profile && (step === 'intro' || step === 'describe')) step = 'review'
  const missing = !values.businessType ? 'type' : !values.categoryId ? 'category' : !values.registrationStatus ? 'status' : null
  if (missing && STEPS.indexOf(step) > STEPS.indexOf(missing)) step = missing
  const stepIndex = STEPS.indexOf(step)
  const mic = useDescriptionMic(ready && step === 'describe' ? key : null)

  useEffect(() => {
    const box = descriptionRef.current
    if (box && mic.notice) {
      box.focus()
      box.setSelectionRange(box.value.length, box.value.length)
    }
  }, [mic.notice])

  useEffect(() => {
    return () => {
      const active = extraction.current
      extraction.current = null
      if (active) {
        clearTimeout(active.timer)
        active.controller.abort()
      }
    }
  }, [step])

  const urlOutOfSync = requested !== step && !(requested === null && step === 'intro')
  useEffect(() => {
    if (ready && urlOutOfSync) setParams({ step }, { replace: true })
  }, [ready, urlOutOfSync, step, setParams])

  // "Not sure" helper on the type step: null = closed. Leaving the step closes it.
  const [helper, setHelper] = useState<HelperAnswer | null>(null)
  // The "Not sure" card shows as picked while the helper is open and no real type is set
  const notSurePicked = !!helper && !values.businessType

  // Direction of travel, derived while rendering
  const [travel, setTravel] = useState({ index: stepIndex, dir: 1 })
  if (travel.index !== stepIndex) {
    setTravel({ index: stepIndex, dir: stepIndex > travel.index ? 1 : -1 })
    setHelper(null)
    setExtracting(false)
    setExtractionUnclear(false)
  }

  function go(to: Step, replace = false) {
    setFocusField(false)
    if (to === 'review') returnToReview.current = false
    setParams({ step: to }, { replace })
  }

  function next() {
    go(returnToReview.current ? 'review' : STEPS[stepIndex + 1])
  }

  function edit(to: Step) {
    returnToReview.current = true
    go(to)
  }

  function clearError(field: Field) {
    setErrors((prev) => {
      if (!(field in prev)) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setSaveNetworkError(false)
  }

  function setValue(field: Field, value: string) {
    if (field === 'businessType' || field === 'categoryId') manual.current[field] = true
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  // Opening "Not sure" is not an answer, so a later extraction may still fill the type.
  function openTypeHelper() {
    manual.current.businessType = false
    setValues((prev) => ({ ...prev, businessType: '' }))
    setHelper('ask')
    clearError('businessType')
  }

  function finishExtraction(result: Suggestions, attempted: boolean) {
    returnToReview.current = false
    setSuggestions(result)
    setExtractionAttempted(attempted)
    setValues((prev) => applySuggestions(prev, result, manual.current))
    clearError('businessType')
    clearError('categoryId')
    setExtracting(false)
    go('name')
  }

  function skipDescription() {
    mic.cancel()
    const active = extraction.current
    extraction.current = null
    if (active) {
      clearTimeout(active.timer)
      active.controller.abort()
    }
    setDescriptionError(false)
    setExtractionUnclear(false)
    finishExtraction(EMPTY_SUGGESTIONS, false)
  }

  function extractDescription(event: React.FormEvent) {
    event.preventDefault()
    if (extraction.current || mic.busy || !options) return
    mic.cancel()
    if (!description.trim()) {
      setDescriptionError(true)
      setExtractionUnclear(false)
      descriptionRef.current?.focus()
      return
    }
    setDescriptionError(false)
    setExtractionUnclear(false)
    setExtracting(true)
    const controller = new AbortController()
    const finish = (result: Suggestions, outcome: 'succeeded' | 'failed') => {
      if (extraction.current?.controller !== controller) return
      clearTimeout(extraction.current.timer)
      extraction.current = null
      if (extractionNextAction(result, outcome) === 'stay') {
        setExtracting(false)
        setExtractionUnclear(true)
        descriptionRef.current?.focus()
        return
      }
      finishExtraction(result, true)
    }
    const timer = setTimeout(() => {
      controller.abort()
      finish(EMPTY_SUGGESTIONS, 'failed')
    }, 20_000)
    extraction.current = { controller, timer }
    void apiFetch<unknown>('/api/assistant/extract', {
      method: 'POST',
      body: JSON.stringify({ description }),
      signal: controller.signal,
    }).then(
      (result) => finish(readSuggestions(result, options), 'succeeded'),
      () => finish(EMPTY_SUGGESTIONS, 'failed'),
    )
  }

  function suggestionHint(field: SuggestedField) {
    const notice = suggestionNotice(values[field], suggestions[field], extractionAttempted)
    if (notice === 'suggested') {
      return (
        <p className="mt-4 flex items-center gap-3 rounded-xl border-2 border-gold bg-gold/20 px-3 py-2.5 text-sm text-navy">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-gold">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <span><strong>Suggested from your description.</strong> You can change it.</span>
        </p>
      )
    }
    if (notice !== 'fallback') return null
    return (
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-cream-deep bg-cream px-3 py-2.5 text-sm text-navy">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <Info className="size-4" aria-hidden="true" />
        </span>
        <div>
          <p>We couldn't tell from your description. Please choose below.</p>
          {field === 'businessType' && (
            <button
              type="button"
              className="flex min-h-11 items-center gap-1.5 rounded text-left font-semibold text-brand focus-visible:outline-2 focus-visible:outline-navy"
              onClick={() => {
                openTypeHelper()
                requestAnimationFrame(() => document.getElementById('helper-q')?.focus())
              }}
            >
              <CircleHelp className="size-4 shrink-0" aria-hidden="true" />
              Not sure? Answer one question
            </button>
          )}
        </div>
      </div>
    )
  }

  function fieldError(field: Field, v: Values) {
    if (field === 'businessName') return v.businessName.length > 100 ? ERROR_MESSAGES.businessName : undefined
    return v[field] ? undefined : ERROR_MESSAGES[field]
  }

  // Show errors and send the user to the earliest step that has one
  function showErrors(errs: Partial<Record<Field, string>>) {
    setErrors(errs)
    const first = FIELD_ORDER.find((f) => errs[f])
    if (!first) return
    if (FIELD_STEP[first] === step) {
      firstFocusable(document.getElementById('assessment-card'))?.focus()
    } else {
      go(FIELD_STEP[first])
      setFocusField(true)
    }
  }

  // Maps a 400 response to field errors; returns true if at least one was mapped.
  function showServerErrors(err: unknown): boolean {
    if (!(err instanceof ApiError) || err.status !== 400) return false
    try {
      const body = JSON.parse(err.body) as { errors?: Record<string, string[]> }
      const serverErrors: Partial<Record<Field, string>> = {}
      for (const [field, messages] of Object.entries(body.errors ?? {})) {
        if (messages[0] && field in FIELD_STEP) serverErrors[field as Field] = messages[0]
      }
      if (Object.keys(serverErrors).length === 0) return false
      showErrors(serverErrors)
      return true
    } catch {
      return false // unparseable 400 body
    }
  }

  const saveMutation = useMutation({
    mutationFn: (payload: Values) =>
      apiFetch<BusinessProfile>('/api/business-profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (saved) => {
      // Seed the cache so My Business doesn't see the stale null profile and bounce back
      queryClient.setQueryData(['business-profile'], saved)
      // A changed profile can change the roadmap, so refetch it instead of showing the cached one
      queryClient.removeQueries({ queryKey: ['roadmap'] })
      queryClient.removeQueries({ queryKey: ['roadmap-step'] })
      queryClient.removeQueries({ queryKey: ['roadmap-documents'] })
      void navigate('/roadmap')
    },
    onError: (err) => {
      if (!showServerErrors(err)) setSaveNetworkError(true)
    },
  })

  function validateStep(field: Field) {
    const message = fieldError(field, values)
    if (message) showErrors({ [field]: message })
    return !message
  }

  const roadmapChange = options ? describeRoadmapChange(profile, values, options.categories) : null

  function save() {
    setSaveNetworkError(false)
    const errs: Partial<Record<Field, string>> = {}
    for (const f of FIELD_ORDER) {
      const message = fieldError(f, values)
      if (message) errs[f] = message
    }
    if (Object.keys(errs).length > 0) return showErrors(errs)
    if (roadmapChange) {
      setConfirmingRoadmapChange(true)
      return
    }
    saveMutation.mutate(values)
  }

  function confirmSave() {
    setSaveNetworkError(false)
    setConfirmingRoadmapChange(false)
    saveMutation.mutate(values)
  }

  const submitStep = (field: Field) => (e: React.FormEvent) => {
    e.preventDefault()
    if (validateStep(field)) next()
  }

  function choiceGroup(field: Field, label: string, children: React.ReactNode, cols = 'sm:grid-cols-2') {
    return (
      <>
        <RadioGroup
          className={`mt-6 grid grid-cols-1 gap-3 ${cols}`}
          value={field === 'businessType' && notSurePicked ? NOT_SURE : values[field]}
          onClickCapture={(event) => {
            // Radix does not fire onValueChange when the already selected card is clicked.
            const card = (event.target as HTMLElement).closest('[role="radio"]')
            if ((field === 'businessType' || field === 'categoryId') && card && card.getAttribute('value') !== NOT_SURE) manual.current[field] = true
          }}
          onValueChange={(value) => {
            if (value === NOT_SURE) {
              openTypeHelper()
            } else {
              setValue(field, value)
              setHelper(helperAfterPick(helper))
            }
            clearError(field)
          }}
          aria-label={label}
          aria-invalid={!!errors[field]}
          aria-describedby={errors[field] ? `${field}-error` : undefined}
        >
          {children}
        </RadioGroup>
        {errors[field] && <FieldError id={`${field}-error`} message={errors[field]} />}
      </>
    )
  }

  const nextButton = (
    <Tap>
      <Button type="submit" className={BUTTON_PRIMARY}>
        Next
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </Tap>
  )

  function renderStep() {
    if (!options) return null
    const categoryName = options.categories.find((c) => c.id === values.categoryId)?.name
    const reviewRows: { label: string; value: string; to?: Step; muted?: boolean }[] = [
      { label: 'Business name', value: values.businessName || 'Not set (optional)', to: 'name', muted: !values.businessName },
      { label: 'Business type', value: values.businessType, to: 'type' },
      { label: 'Category', value: categoryName ?? '', to: 'category' },
      { label: 'City', value: 'Pasig City' },
      { label: 'Status', value: STATUS_COPY[values.registrationStatus]?.label ?? values.registrationStatus, to: 'status' },
    ]

    switch (step) {
      case 'intro':
        return (
          <StepFrame
            key={step} title="Let's map your route." dir={travel.dir} focusField={false}
            lead={
              <div className="mb-4 flex items-center gap-3">
                <Piko className="h-32 w-auto shrink-0 sm:h-40" />
                <Bubble><p className="text-base font-bold text-navy">Hi, I'm Piko.</p></Bubble>
              </div>
            }
          >
            <p className="mb-6 text-muted-foreground text-sm">
              Answer 4 quick questions and we'll build your Pasig City registration roadmap.
            </p>
            <ul className="space-y-3">
              {INTRO_ROWS.map(({ icon: Icon, text }, i) => (
                <motion.li
                  key={text}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 + i * 0.08 }}
                  className="flex items-center gap-3 rounded-2xl bg-cream p-3 text-sm font-medium text-navy"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  {text}
                </motion.li>
              ))}
            </ul>
            <p className="mt-4 text-center text-xs text-muted-foreground">About 1 minute · Pasig City only</p>
            <Actions>
              <Tap>
                <Button type="button" className={BUTTON_PRIMARY} onClick={() => go('describe')}>
                  Let's go
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </Tap>
            </Actions>
          </StepFrame>
        )

      case 'describe':
        return (
          <StepFrame
            key={step} title="Tell us about your business." dir={travel.dir} focusField={false} piko={extracting ? 2 : 1}
            lead={
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-block rounded-full bg-cream-deep px-2.5 py-1 text-xs font-semibold text-navy">Optional · saves you time</span>
                <button
                  type="button"
                  onClick={skipDescription}
                  className="inline-flex min-h-11 items-center rounded-lg px-1 text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-navy"
                >
                  Skip, I'll choose myself
                </button>
              </div>
            }
          >
            <form onSubmit={extractDescription} noValidate>
              <p id="describe-help" className="text-sm text-muted-foreground">
                {mic.supported ? 'Write or say it' : 'Write it'} in your own words, in English, Tagalog, or Taglish. We'll use it to fill in your business type and category. You can change them after.
              </p>
              <p className="mt-4 text-sm font-semibold text-navy">A good description says:</p>
              <ul className="mt-2 flex flex-wrap gap-2 text-[13px] font-semibold text-navy">
                <li className="flex items-center gap-1.5 rounded-full border border-cream-deep bg-cream px-3 py-1.5">
                  <ShoppingBag className="size-4 text-brand" aria-hidden="true" />What you sell or do
                </li>
                <li className="flex items-center gap-1.5 rounded-full border border-cream-deep bg-cream px-3 py-1.5">
                  <Users className="size-4 text-brand" aria-hidden="true" />Who owns it
                </li>
              </ul>
              <label htmlFor="describe" className="mt-5 mb-2 block text-sm font-semibold text-navy">What does your business do, and who owns it?</label>
              {mic.supported && (
                <div className="mb-3">
                  {mic.busy ? (
                    <div className="rounded-xl bg-navy p-3 text-white">
                      {mic.phase === 'recording' ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span aria-hidden="true" className="size-2 rounded-full bg-red-400 motion-safe:animate-pulse" />
                            <strong>Recording…</strong>
                            <span className="text-xs tabular-nums">{formatTime(mic.seconds)} of 1:00</span>
                            <Button autoFocus type="button" variant="secondary" className="ml-auto min-h-11 bg-white text-navy" onClick={mic.stop}>Stop</Button>
                          </div>
                          <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-white/25">
                            <div className="h-full bg-gold" style={{ width: `${100 * mic.seconds / RECORD_SECONDS}%` }} />
                          </div>
                        </>
                      ) : (
                        <><strong>Writing down what you said…</strong><p className="text-sm">This takes a few seconds.</p></>
                      )}
                    </div>
                  ) : (
                    <Button type="button" variant="outline" className="min-h-12 w-full rounded-xl border-2 border-navy bg-white font-bold text-navy md:w-auto"
                      disabled={extracting || mic.phase === 'permission' || description.length >= DESCRIPTION_LIMIT}
                      onClick={() => {
                        setDescriptionError(false)
                        setExtractionUnclear(false)
                        void mic.start(description, setDescription)
                      }}>
                      <span className="grid size-7 place-items-center rounded-full bg-gold"><Mic aria-hidden="true" /></span>
                      {mic.phase === 'permission' ? 'Waiting for mic permission…' : mic.added ? 'Speak again' : 'Speak instead'}
                    </Button>
                  )}
                  <span role="status" className="sr-only">
                    {mic.phase === 'recording' ? 'Recording. Tap Stop when you’re done.' : mic.phase === 'writing' ? 'Writing down what you said.' : mic.review ? 'Added what you said to the box.' : ''}
                  </span>
                </div>
              )}
              <textarea
                ref={descriptionRef} id="describe" rows={5} maxLength={DESCRIPTION_LIMIT} value={description} readOnly={extracting || mic.busy}
                onChange={(event) => {
                  mic.cancel()
                  setDescription(event.target.value)
                  setDescriptionError(false)
                  setExtractionUnclear(false)
                }}
                placeholder="e.g. Nagtitinda ako ng lutong ulam sa harap ng bahay namin. Ako lang ang may-ari."
                aria-invalid={descriptionError}
                aria-describedby={`describe-help describe-count${mic.notice ? ' describe-mic-note' : ''}${descriptionError ? ' describe-error' : ''}${extractionUnclear ? ' describe-unclear' : ''}`}
                className={`min-h-38 w-full resize-y rounded-2xl border-2 bg-cream px-3.5 py-3 text-base text-navy transition-colors focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 ${descriptionError ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20' : 'border-cream-deep focus-visible:border-navy focus-visible:ring-gold/45'} ${extracting ? 'opacity-75' : ''}`}
              />
              {mic.notice && (
                <p id="describe-mic-note" className={mic.review ? 'mt-2 rounded-xl bg-gold/20 p-2 text-sm text-navy' : 'mt-2 flex items-center gap-2 text-sm text-muted-foreground'}>
                  {!mic.review && <MicOff className="size-4 shrink-0" aria-hidden="true" />}{mic.notice}
                </p>
              )}
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-cream-deep" aria-hidden="true">
                <div className="h-full bg-gold" style={{ width: `${description.length / 10}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
                <p className="flex min-w-0 flex-1 items-start gap-1.5 rounded-lg bg-brand/6 px-2.5 py-1 text-xs text-navy">
                  <Lock className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden="true" />
                  AI uses your description to suggest answers. We don’t add it to your business profile or save your recording.
                </p>
                <span id="describe-count" className={`shrink-0 text-xs tabular-nums ${description.length === 1000 ? 'font-bold text-navy' : 'text-muted-foreground'}`}>
                  {description.length} / 1000
                </span>
              </div>
              {descriptionError && (
                <p id="describe-error" role="alert" className="mt-3 flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/6 px-3 py-2 text-sm font-medium text-destructive">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive text-white">
                    <AlertCircle className="size-4" aria-hidden="true" />
                  </span>
                  Write a few words about your business, or skip this.
                </p>
              )}
              {extractionUnclear && (
                <p id="describe-unclear" role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-cream-deep bg-cream px-3 py-2.5 text-sm text-navy">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-brand">
                    <Info className="size-4" aria-hidden="true" />
                  </span>
                  We couldn't tell your business type or category from that. Add what you sell and who owns it, or skip.
                </p>
              )}
              <div role="status">
                {extracting && (
                  <div className="relative mt-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-cream-deep bg-cream p-4 text-navy">
                    <span className="flex size-10 shrink-0 overflow-hidden rounded-xl bg-brand/10">
                      <Piko board="face" mood={2} className="size-10" />
                    </span>
                    <p className="text-sm">
                      <strong>Reading what you wrote…</strong>
                      <span className="block text-[13px] text-muted-foreground">This takes a few seconds.</span>
                    </p>
                    <div className="absolute bottom-0 left-0 h-[3px] w-1/3 bg-gold motion-safe:animate-[reading-sweep_1.4s_linear_infinite]" aria-hidden="true" />
                  </div>
                )}
              </div>
              <Actions>
                <Button type="button" variant="secondary" className="h-12 min-h-12 flex-1 rounded-xl text-[15px]" onClick={skipDescription}>
                  Skip, I'll choose myself
                </Button>
                <Button type="submit" disabled={extracting || mic.busy} className={`${BUTTON_PRIMARY} min-h-12 focus-visible:ring-navy/40`}>
                  Fill in my answers<ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </Actions>
            </form>
          </StepFrame>
        )

      case 'name':
        return (
          <StepFrame key={step} title="What's your business called?" dir={travel.dir} focusField={focusField} piko={1}>
            <form onSubmit={submitStep('businessName')} noValidate>
              <p id="businessName-help" className="text-sm text-muted-foreground">
                You can use your own name if you haven't picked one yet. This won't be your official registered name.
              </p>
              <Input
                id="businessName"
                aria-label="Business name (optional)"
                className="mt-6 h-12 rounded-xl bg-white text-base"
                placeholder="e.g. Maria's Karinderya, Juan's Bakery…"
                autoComplete="organization"
                value={values.businessName}
                onChange={(e) => {
                  setValue('businessName', e.target.value)
                  if (e.target.value.length <= 100) clearError('businessName')
                }}
                aria-describedby={errors.businessName ? 'businessName-help businessName-error' : 'businessName-help'}
                aria-invalid={!!errors.businessName}
              />
              {errors.businessName && <FieldError id="businessName-error" message={errors.businessName} />}
              <Actions>
                <Tap>
                  <Button type="button" variant="secondary" className="h-12 flex-1 rounded-xl text-[15px]" onClick={next}>
                    Skip for now
                  </Button>
                </Tap>
                {nextButton}
              </Actions>
            </form>
          </StepFrame>
        )

      case 'type':
        return (
          <StepFrame key={step} title="What type of business is it?" dir={travel.dir} focusField={focusField} piko={1}>
            <form onSubmit={submitStep('businessType')} noValidate>
              <p className="text-sm text-muted-foreground">Choose the structure that best fits how you run your business.</p>
              {suggestionHint('businessType')}
              {choiceGroup(
                'businessType',
                'Business type',
                <>
                  {options.businessTypes.map((type, i) => (
                    <ChoiceCard
                      key={type}
                      value={type}
                      id={`type-${type}`}
                      icon={TYPE_ICONS[type] ?? User}
                      title={type}
                      description={TYPE_DESCRIPTIONS[type]}
                      tag={suggestions.businessType === type ? 'Suggested' : undefined}
                      selected={values.businessType === type}
                      index={i}
                      invalid={!!errors.businessType}
                    />
                  ))}
                  <ChoiceCard
                    value={NOT_SURE}
                    id="type-not-sure"
                    icon={CircleHelp}
                    title="Not sure"
                    description="Answer one question and we'll help you pick."
                    selected={notSurePicked}
                    index={options.businessTypes.length}
                    invalid={!!errors.businessType}
                    notSure
                  />
                </>,
              )}
              {helper && (
                <NotSureHelper
                  answer={helper}
                  onAnswer={(answer) => {
                    setHelper(answer)
                    setValue('businessType', answerOwner(answer, values.businessType))
                    clearError('businessType')
                  }}
                />
              )}
              <Actions sticky>{nextButton}</Actions>
            </form>
          </StepFrame>
        )

      case 'category':
        return (
          <StepFrame key={step} title="What does your business do?" dir={travel.dir} focusField={focusField} piko={1}>
            <form onSubmit={submitStep('categoryId')} noValidate>
              <p className="text-sm text-muted-foreground">
                Pick the category that best describes what your business does. This helps us find the right permits for you.
              </p>
              {suggestionHint('categoryId')}
              {choiceGroup(
                'categoryId',
                'Business category',
                options.categories.map((cat, i) => (
                  <ChoiceCard
                    key={cat.id}
                    value={cat.id}
                    id={`category-${cat.id}`}
                    icon={CATEGORY_ICONS[cat.name] ?? Store}
                    title={cat.name}
                    description={cat.description ?? undefined}
                    tag={suggestions.categoryId === cat.id ? 'Suggested' : undefined}
                    selected={values.categoryId === cat.id}
                    index={i}
                    invalid={!!errors.categoryId}
                  />
                )),
              )}
              <Actions sticky>{nextButton}</Actions>
            </form>
          </StepFrame>
        )

      case 'status':
        return (
          <StepFrame key={step} title="Where are you in the process?" dir={travel.dir} focusField={focusField} piko={1}>
            <form onSubmit={submitStep('registrationStatus')} noValidate>
              <p className="text-sm text-muted-foreground">
                Already done some steps? You can mark them as done on your roadmap.
              </p>
              {choiceGroup(
                'registrationStatus',
                'Registration status',
                options.registrationStatuses.map((status, i) => {
                  const copy = STATUS_COPY[status]
                  return (
                    <ChoiceCard
                      key={status}
                      value={status}
                      id={`status-${status}`}
                      icon={copy?.icon ?? Compass}
                      title={copy?.label ?? status}
                      description={copy?.description}
                      selected={values.registrationStatus === status}
                      index={i}
                      invalid={!!errors.registrationStatus}
                    />
                  )
                }),
                'sm:grid-cols-1',
              )}
              <Actions sticky>{nextButton}</Actions>
            </form>
          </StepFrame>
        )

      case 'review':
        return (
          <StepFrame key={step} title="Here's your route." dir={travel.dir} focusField={false}>
            {saveNetworkError && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>We couldn't save your answers.</AlertTitle>
                <AlertDescription className="mt-2 flex flex-col items-start gap-3">
                  Something went wrong on our end. Your answers are still here — don't refresh the page.
                  <Button variant="outline" className="h-11" onClick={confirmSave} disabled={saveMutation.isPending}>
                    Try again
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            <p className="text-sm text-muted-foreground">Check your answers before we build your roadmap.</p>
            <dl className="mt-4 divide-y divide-border rounded-2xl border bg-cream/50 px-4">
              {reviewRows.map((row, i) => (
                <motion.div
                  key={row.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.05 }}
                  className="flex min-h-14 items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-brand">{row.label}</dt>
                    <dd className={`break-words text-[15px] ${row.muted ? 'text-muted-foreground' : 'font-medium text-navy'}`}>
                      {row.value}
                    </dd>
                  </div>
                  {row.to && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11 shrink-0 px-3 text-brand"
                      aria-label={`Edit ${row.label.toLowerCase()}`}
                      onClick={() => edit(row.to!)}
                    >
                      Edit
                    </Button>
                  )}
                </motion.div>
              ))}
            </dl>
            <motion.div className="mt-6" whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
              <Button
                type="button"
                onClick={save}
                disabled={saveMutation.isPending}
                className="h-12 w-full rounded-xl bg-navy text-[15px] font-bold text-white hover:bg-navy/90"
              >
                {saveMutation.isPending ? (
                  <>
                    Saving…
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Save and continue
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </motion.div>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              <strong>Pasig City only</strong> for now. You can change your answers later.
            </p>
            <AlertDialog
              open={confirmingRoadmapChange && roadmapChange !== null}
              onOpenChange={setConfirmingRoadmapChange}
            >
              <AlertDialogContent className="max-w-md">
                <AlertDialogTitle className="text-lg font-bold">
                  {roadmapChange?.title}
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="text-muted-foreground mt-2 space-y-2.5 text-sm leading-relaxed">
                    <p>{roadmapChange?.summary}</p>
                    <ul className="text-navy list-disc space-y-1 pl-5">
                      {roadmapChange?.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </AlertDialogDescription>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AlertDialogCancel className="border-border text-navy hover:bg-cream inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border bg-white px-5 text-sm font-semibold">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={confirmSave}
                    className="bg-navy hover:bg-navy/90 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-sm font-semibold text-white"
                  >
                    Update roadmap
                  </AlertDialogAction>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </StepFrame>
        )
    }
  }

  return (
    <div className="flex flex-col items-center px-3 py-6 sm:px-4 sm:py-10">
      <motion.div
        id="assessment-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-[640px] rounded-3xl bg-white p-5 shadow-lg shadow-navy/10 sm:p-8"
      >
        {isLoading && (
          <>
            <h1 className="sr-only">Business assessment</h1>
            <p className="animate-pulse py-10 text-center text-sm text-muted-foreground">Loading form…</p>
          </>
        )}

        {isError && (
          <>
            <h1 className="sr-only">Business assessment</h1>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Couldn't load the form</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col items-start gap-3">
                Something went wrong while fetching form data.
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    void refetchOptions()
                    void refetchProfile()
                  }}
                >
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          </>
        )}

        {ready && (
          <>
            {step !== 'intro' && step !== 'describe' && <RouteProgress labels={PROGRESS_LABELS} current={stepIndex - 2} />}
            <div className="-mx-1 overflow-x-clip px-1 pb-1">
              <AnimatePresence mode="wait" custom={travel.dir}>
                {renderStep()}
              </AnimatePresence>
            </div>
          </>
        )}
      </motion.div>
    </div>
  )
}
