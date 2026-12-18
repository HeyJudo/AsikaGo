import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Dialog } from 'radix-ui'
import { ArrowUp, AudioLines, CloudOff, Clock, LoaderCircle, MessageCircleQuestion, Mic, RotateCw, Scissors, Square, Volume2, X } from 'lucide-react'
import { useAuth } from '@/app/AuthProvider'
import { Button } from '@/components/ui/button'
import { GoogleButton } from '@/components/GoogleButton'
import { Piko } from '@/components/piko/Piko'
import { useLinkGoogle } from '@/features/auth/useLinkGoogle'
import { formatClock } from '@/features/assessment/descriptionAudio'
import { useDescriptionMic } from '@/features/assessment/useDescriptionMic'
import { useReadAloud } from './useReadAloud'
import { TalkAnnouncement, TalkView } from './TalkMode'
import { useTalkMode } from './useTalkMode'
import { ApiError } from '@/lib/api'
import { CONTENT_FADE } from '@/lib/motion'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { answerParts, askButtonVisible, chatError, coversControl, chatHistory, readAssistantStream, type ChatTurn } from './chat'

// Piko's head on the brand tint: the blue sits opposite his tan coat, so he still reads at 28 px.
export function ChatPiko({ className, streaming = false, older = false }: { className?: string; streaming?: boolean; older?: boolean }) {
  return (
    <span className={cn('block shrink-0 overflow-hidden bg-brand/10', className)}>
      <Piko board="face" mood={streaming ? 2 : 0} still={older} className="size-full" />
    </span>
  )
}

// offset* give the button's resting spot: they ignore the translate that hides it.
function buttonCoversControl(button: HTMLElement | null) {
  if (!button) return false
  const rest = { left: button.offsetLeft, top: button.offsetTop, width: button.offsetWidth, height: button.offsetHeight }
  return Array.from(document.querySelectorAll<HTMLElement>('a, button, input, select, textarea, [role="button"]')).some((el) => {
    if (button.contains(el) || !el.offsetParent) return false
    const { left, top, width, height } = el.getBoundingClientRect()
    return coversControl(rest, { left, top, width, height })
  })
}

function ChatGuestSave() {
  const { pathname } = useLocation()
  const { link, pending, error } = useLinkGoogle(pathname)
  return (
    <div className="border-b bg-white px-4 py-3 lg:hidden">
      <p className="text-navy mb-2 text-xs font-semibold">Save your roadmap so you don’t lose it.</p>
      <GoogleButton onClick={() => void link()} disabled={pending}>Save with Google</GoogleButton>
      {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
    </div>
  )
}

export function AskChat({ children, className, stepNumber = null, inlineTrigger = false }: {
  children: ReactNode
  className?: string
  stepNumber?: number | null
  inlineTrigger?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [desktop, setDesktop] = useState(false)
  const { user } = useAuth()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const request = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const counterId = useId()
  const busy = turns.at(-1)?.status === 'streaming'
  const mic = useDescriptionMic(open ? user?.id ?? null : null)
  const playback = useReadAloud()
  const talk = useTalkMode(open, stepNumber)
  const talking = !!talk.state && talk.state.phase !== 'ended'
  // The "Talk ended" card sits after the last turn that existed when Talk started, so later turns land below it.
  const [talkAt, setTalkAt] = useState(0)
  const wasTalking = useRef(false)
  const wasRecordingOrWriting = useRef(false)
  const endedCard = talk.state?.ended ? (
    <li key="talk-ended"><div role="status" className="space-y-1 rounded-xl border bg-white p-3 text-sm text-navy">
      <p className="font-semibold">{talk.state.ended}</p>
      <p>You checked off {talk.state.checked.length} {talk.state.checked.length === 1 ? 'document' : 'documents'}.</p>
      {talk.state.saving ? <p>Saving your document…</p> : talk.state.notice && <p>{talk.state.notice}</p>}
    </div></li>
  ) : null

  useLayoutEffect(() => {
    const input = inputRef.current
    if (open && input && !mic.busy) {
      input.style.height = 'auto'
      input.style.height = `${Math.min(input.scrollHeight, 120)}px`
      if (wasRecordingOrWriting.current || wasTalking.current) {
        input.focus()
        input.setSelectionRange(input.value.length, input.value.length)
      }
    }
    wasRecordingOrWriting.current = mic.busy
    wasTalking.current = talking
  }, [draft, open, mic.busy, talking])

  useEffect(() => () => { request.current?.abort() }, [])
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = () => setDesktop(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const [showButton, setShowButton] = useState(true)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (inlineTrigger) return
    let last = window.scrollY
    let scrollVisible = true
    let settle: ReturnType<typeof setTimeout> | undefined
    const update = () => {
      const y = window.scrollY
      const page = { scrollHeight: document.documentElement.scrollHeight, viewport: window.innerHeight }
      scrollVisible = askButtonVisible(scrollVisible, last, y, page)
      last = y
      setShowButton(scrollVisible && !buttonCoversControl(buttonRef.current))
    }
    // Content loading in or folding open moves controls under the button without a scroll, and so do
    // in-view animations that are still running when the scroll stops: check again once they settle.
    const onScroll = () => {
      update()
      clearTimeout(settle)
      settle = setTimeout(update, 300)
    }
    const resize = new ResizeObserver(update)
    resize.observe(document.body)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      clearTimeout(settle)
      resize.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', update)
    }
  }, [inlineTrigger])
  useLayoutEffect(() => {
    if (follow.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [turns, open, desktop, talk.state?.ended, talk.state?.saving])

  function changeOpen(value: boolean) {
    if (!value) {
      talk.stop()
      mic.cancel()
      playback.stop()
      request.current?.abort()
      request.current = null
    } else {
      // Cleared on open, not on close, so the conversation doesn't vanish while the sheet slides away.
      setTurns([])
      setDraft('')
      setAnnouncement('')
      follow.current = true
    }
    setOpen(value)
  }

  async function send(question: string, retryIndex?: number) {
    question = question.trim()
    // The form stays on screen while the sheet slides away, so Enter could still reach here.
    if (!open || talking || request.current || mic.busy || !question || question.length > 1000) return
    talk.clearNotice()
    // A retry replaces its turn in place, so the card moves above it to stay in time order.
    if (retryIndex !== undefined) setTalkAt((at) => Math.min(at, retryIndex))
    mic.cancel()
    playback.stop()
    const controller = new AbortController()
    request.current = controller
    const index = retryIndex ?? turns.length
    const history = retryIndex === undefined ? chatHistory(turns) : turns[index].history
    const turn: ChatTurn = { question, history, answer: '', status: 'streaming' }
    setTurns((previous) => retryIndex === undefined ? [...previous, turn] : previous.map((item, i) => i === index ? turn : item))
    if (retryIndex === undefined) {
      setDraft('')
      if (inputRef.current) inputRef.current.style.height = ''
    }
    follow.current = true
    inputRef.current?.focus()
    setAnnouncement('Answering…')
    let answer = ''
    function update(patch: Partial<ChatTurn>) {
      if (!controller.signal.aborted) {
        setTurns((previous) => previous.map((item, i) => i === index ? { ...item, ...patch } : item))
      }
    }

    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      if (controller.signal.aborted) return
      if (error || !session) throw new ApiError(401, '')
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/assistant/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ question, stepNumber, history }),
        signal: controller.signal,
      })
      if (!response.ok) throw new ApiError(response.status, '')
      if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
        throw new Error('Expected an assistant stream')
      }
      const { incomplete } = await readAssistantStream(response.body, (text) => {
        answer += text
        update({ answer })
      })
      if (controller.signal.aborted) return
      update({ status: incomplete ? 'incomplete' : 'complete' })
      setAnnouncement(answer + (incomplete ? ' The answer was cut short. Try asking a shorter question.' : ''))
    } catch (error) {
      if (controller.signal.aborted) return
      const failure = chatError(error instanceof ApiError ? error.status : 0, !!answer.trim())
      update({ status: 'error', error: failure })
      setAnnouncement(`${failure.title} ${failure.message}`)
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  const examples = stepNumber === null ? [
    'Ano pa ang kulang ko?', 'Which step needs a barangay clearance?', 'Saan ako kukuha ng business permit?',
  ] : [
    'Ano ang dadalhin ko dito?', 'Saan ko gagawin ang step na ito?', 'Ano ang kailangan kong tapusin muna?',
  ]

  const trigger = (
    <Dialog.Trigger asChild>
      <Button ref={buttonRef} className={cn(
        'gap-3 rounded-full font-bold text-navy focus-visible:ring-navy',
        inlineTrigger
          ? 'min-h-11 border bg-white px-4 hover:bg-cream-deep'
          : 'fixed right-4 bottom-4 z-30 h-13 bg-gold pl-2 pr-5 shadow-xl ring-4 ring-white/70 hover:bg-gold/90 md:right-6 md:bottom-6 motion-safe:transition-[translate,opacity] motion-safe:duration-200',
        !inlineTrigger && !showButton && 'pointer-events-none translate-y-[calc(100%+2rem)] opacity-0 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100',
        open && 'hidden')}>
        {inlineTrigger ? <MessageCircleQuestion aria-hidden="true" /> : <span className="grid size-9 place-items-center rounded-full bg-navy text-gold"><MessageCircleQuestion className="size-5" aria-hidden="true" /></span>}
        Ask a question
      </Button>
    </Dialog.Trigger>
  )

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen} modal={!desktop}>
      <div className={cn(className, CONTENT_FADE, 'bg-cream', !inlineTrigger && 'pb-24 md:pb-24', open && 'lg:mr-[400px]')}>
        {children}
        {inlineTrigger && <div className="mx-auto mt-5 flex max-w-[1120px] justify-end">{trigger}</div>}
      </div>
      {!inlineTrigger && trigger}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-navy/45 duration-200 data-[state=closed]:pointer-events-none! motion-safe:data-[state=closed]:animate-out data-[state=closed]:fade-out motion-safe:data-[state=open]:animate-in data-[state=open]:fade-in lg:hidden" />
        <Dialog.Content aria-modal={desktop ? undefined : true}
          onOpenAutoFocus={(event) => { event.preventDefault(); inputRef.current?.focus() }}
          onInteractOutside={(event) => { if (desktop) event.preventDefault() }}
          onEscapeKeyDown={event => {
            if (talking) {
              event.preventDefault()
              talk.stop()
            } else if (mic.phase !== 'idle') {
              event.preventDefault()
              mic.cancel()
              inputRef.current?.focus()
            }
          }}
          onKeyDownCapture={(event) => {
            // Radix loops Tab even for non-modal dialogs; let desktop Tab reach the page.
            if (desktop && event.key === 'Tab') event.stopPropagation()
          }}
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-3xl border bg-white shadow-2xl outline-none lg:top-20 lg:right-0 lg:left-auto lg:h-[calc(100dvh-5rem)] lg:w-[400px] lg:rounded-none',
            // Slides up as a sheet, and in from its own edge as the desktop side panel. Closing never blocks a tap behind it.
            'ease-out data-[state=closed]:pointer-events-none! data-[state=closed]:duration-200 data-[state=open]:duration-300 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=open]:animate-in',
            'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom lg:data-[state=closed]:slide-out-to-right lg:data-[state=closed]:slide-out-to-bottom-0 lg:data-[state=open]:slide-in-from-right lg:data-[state=open]:slide-in-from-bottom-0',
          )}>
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-cream-deep lg:hidden" aria-hidden="true" />
          <div className="flex shrink-0 items-start gap-3 border-b p-4 text-navy">
            <ChatPiko className={cn('size-10 rounded-xl', talk.eligible && 'hidden lg:block')} />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-bold">Ask about your roadmap</Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-muted-foreground">Answers come only from your roadmap.</Dialog.Description>
              {stepNumber !== null && <p className="mt-2 inline-block rounded-full bg-brand/8 px-3 py-1 text-xs text-brand">Asking about <b>Step {stepNumber}</b></p>}
            </div>
            {talk.eligible && <Button role="switch" aria-label="Talk mode" aria-checked={talking}
              disabled={!open || busy || mic.phase !== 'idle' || (!talking && talk.state?.saving)}
              variant="outline" className={cn('min-h-11 shrink-0 rounded-full px-3', talking && 'bg-navy text-white')}
              onClick={() => {
                if (talking) talk.stop()
                else { playback.stop(); mic.cancel(); setTalkAt(turns.length); setAnnouncement(''); talk.start() }
              }}>
              <AudioLines aria-hidden="true" />Talk
              <span aria-hidden="true" className={cn('flex h-4 w-6 rounded-full bg-navy/20 p-0.5', talking && 'justify-end bg-gold')}>
                <span className="size-3 rounded-full bg-white" />
              </span>
            </Button>}
            <Dialog.Close asChild><Button variant="ghost" aria-label="Close chat" className="size-11 shrink-0 rounded-full"><X aria-hidden="true" /></Button></Dialog.Close>
          </div>
          {user?.is_anonymous && <ChatGuestSave />}
          <p className="sr-only" role="status" aria-live="polite" aria-atomic={!talking}>
            {talking && talk.state ? <TalkAnnouncement state={talk.state} /> : announcement}
          </p>
          {talking && talk.state ? <TalkView state={talk.state} confirm={talk.confirm} stop={talk.stop} /> : <>
          <div ref={listRef} role="region" aria-label="Conversation" tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-cream p-4 outline-navy focus-visible:outline-2 focus-visible:-outline-offset-2"
            onScroll={(event) => {
              const el = event.currentTarget
              follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
            }}>
            {turns.length === 0 && (
              <div className="flex flex-col gap-3 py-4 text-navy">
                <h3 className="text-lg font-bold">Ask me about your steps, documents, and offices.</h3>
                <p className="text-sm">Type in English, Tagalog, or Taglish.</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide">Try asking</p>
                {examples.map((example) => (
                  <Button key={example} variant="outline" className="h-auto min-h-11 justify-start rounded-xl bg-white px-4 py-3 text-left whitespace-normal"
                    disabled={mic.busy} onClick={() => void send(example)}>{example}</Button>
                ))}
              </div>
            )}
            <ol className="flex flex-col gap-5">
              {turns.map((turn, index) => {
                const error = turn.error
                const ErrorIcon = error?.action === 'refresh' ? RotateCw : error?.action === 'retry' ? CloudOff : Clock
                return (
                  <Fragment key={index}>
                  {index === talkAt && endedCard}
                  <li className="flex min-w-0 flex-col gap-3 text-sm">
                    <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-navy px-4 py-3 whitespace-pre-wrap break-words text-white">
                      <span className="sr-only">You: </span>{turn.question}
                    </p>
                    <div className="flex min-w-0 items-start gap-2">
                      <ChatPiko older={index !== turns.length - 1} streaming={turn.status === 'streaming'} className="mt-1 size-7 rounded-full" />
                      <div className="min-w-0 flex-1 space-y-3">
                        {(turn.answer.trim() || turn.status === 'streaming') && (
                          <div className="rounded-2xl rounded-bl-md border border-cream-deep bg-white px-4 py-3 text-navy">
                            <p className="whitespace-pre-line break-words"><span className="sr-only">Assistant: </span>
                              {answerParts(turn.answer).map((part, i) => part.href ? (
                                <a key={i} href={part.href} {...(part.href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                  className="break-all font-semibold text-brand underline underline-offset-2 hover:text-navy focus-visible:outline-2 focus-visible:outline-navy">{part.text}</a>
                              ) : part.text)}
                              {turn.status === 'streaming' && <span aria-hidden="true" className="ml-1 inline-block h-4 w-0.5 animate-pulse bg-gold motion-reduce:animate-none" />}
                            </p>
                            {turn.status === 'streaming' && <p aria-hidden="true" className="mt-2 animate-pulse text-xs text-brand motion-reduce:animate-none">● ● ● Answering…</p>}
                          </div>
                        )}
                        {turn.status === 'incomplete' && (
                          <p className="flex gap-2 rounded-xl border border-gold/70 bg-gold/18 p-3 text-navy">
                            <Scissors className="size-4 shrink-0" aria-hidden="true" />
                            The answer was cut short. Try asking a shorter question.
                          </p>
                        )}
                        {turn.status === 'complete' && playback.supported && (
                          <>
                            <Button type="button" variant="ghost" className="min-h-11 text-brand" disabled={!open || mic.phase !== 'idle'}
                              aria-pressed={playback.reading === index} onClick={() => playback.toggle(index, turn.answer)}>
                              {playback.reading === index ? (
                                <><Square />Stop reading
                                  <span aria-hidden="true" className="flex items-center gap-0.5 motion-safe:animate-pulse [&>span]:w-1 [&>span]:rounded-full [&>span]:bg-gold">
                                    <span className="h-2" /><span className="h-4" /><span className="h-3" />
                                  </span>
                                </>
                              ) : <><Volume2 />Read aloud</>}
                            </Button>
                            {playback.failed === index && <p role="status" className="text-xs text-muted-foreground">Couldn’t read this answer aloud. Try again.</p>}
                          </>
                        )}
                        {error && (
                          <div className="rounded-2xl border bg-white p-4 text-navy">
                            <p className="flex items-start gap-2 font-bold"><ErrorIcon className="size-5 shrink-0" aria-hidden="true" />{error.title}</p>
                            <p className="mt-2">{error.message}</p>
                            {index === turns.length - 1 && error.action && (
                              <Button variant="outline" disabled={mic.busy} className="mt-3 min-h-11 rounded-full border-navy px-4" onClick={() => {
                                if (error.action === 'refresh') window.location.reload()
                                else void send(turn.question, index)
                              }}>{error.action === 'refresh' ? 'Refresh the page' : 'Try again'}</Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                  </Fragment>
                )
              })}
              {talkAt >= turns.length && endedCard}
            </ol>
          </div>
          <form className="shrink-0 border-t bg-white p-4" onSubmit={(event) => { event.preventDefault(); void send(draft) }}>
            <div className="flex items-end gap-2">
              {mic.phase === 'recording' ? (
                <>
                  <Button type="button" variant="outline" className="size-12 shrink-0 rounded-full" aria-label="Cancel recording" onClick={mic.cancel}><X /></Button>
                  <div className="flex min-h-12 min-w-0 flex-1 flex-wrap items-center justify-center gap-x-2 rounded-3xl bg-navy px-2 text-sm font-semibold text-white">
                    <span aria-hidden="true" className="size-2 rounded-full bg-red-400 motion-safe:animate-pulse" />
                    Recording… <span className="text-xs tabular-nums">{formatClock(mic.seconds)} of 1:00</span>
                  </div>
                  <Button autoFocus type="button" className="size-12 shrink-0 rounded-full bg-red-700 text-white" aria-label="Stop recording" onClick={mic.stop}><Square /></Button>
                </>
              ) : (
                <>
                  <label className="sr-only" htmlFor={`${counterId}-question`}>Your question</label>
                  <textarea ref={inputRef} id={`${counterId}-question`} rows={1} maxLength={1000}
                    aria-describedby={`${counterId} ${counterId}-hint`} readOnly={busy || mic.busy} aria-disabled={busy || mic.busy}
                    placeholder={mic.phase === 'writing' ? 'Writing down what you said…' : busy ? 'Wait for the answer to finish…' : 'Type your question…'}
                    className="h-12 max-h-30 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border-2 border-cream-deep bg-cream px-3 py-3 text-base text-navy outline-none focus:border-navy focus:bg-white focus:ring-3 focus:ring-gold/50 aria-disabled:opacity-60"
                    value={draft} onChange={(event) => {
                      mic.cancel()
                      talk.clearNotice()
                      setDraft(event.target.value)
                    }} onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        void send(draft)
                      }
                    }} />
                  {mic.supported && (mic.phase === 'writing' ? (
                    <Button autoFocus type="button" variant="outline" className="relative size-12 shrink-0 rounded-full" aria-label="Cancel transcription" onClick={mic.cancel}>
                      <LoaderCircle aria-hidden="true" className="absolute size-8 text-brand motion-safe:animate-spin" /><X />
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" aria-label="Speak your question" className="size-12 shrink-0 rounded-full border-2 bg-white"
                      disabled={busy || mic.phase === 'permission' || draft.length >= 1000}
                      onClick={() => {
                        playback.stop()
                        talk.clearNotice()
                        void mic.start(draft, setDraft, 'Check the text, then send.')
                      }}><Mic /></Button>
                  ))}
                  <Button type="submit" aria-label="Send question" disabled={busy || mic.busy || !draft.trim()} className="size-12 shrink-0 rounded-full bg-navy text-white hover:bg-navy/90">
                    <ArrowUp className="size-5" aria-hidden="true" />
                  </Button>
                </>
              )}
            </div>
            <div className="mt-2 flex justify-between gap-2 text-xs text-muted-foreground">
              <p id={`${counterId}-hint`} role="status">
                {mic.phase === 'writing' ? 'Writing down what you said…'
                  : mic.phase === 'permission' ? 'Waiting for mic permission…' : (!talk.state?.ended && talk.state?.notice) || mic.notice || 'Check with the office if you’re unsure.'}
              </p><p id={counterId} className="shrink-0">{draft.length} / 1000</p>
            </div>
          </form>
          </>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
