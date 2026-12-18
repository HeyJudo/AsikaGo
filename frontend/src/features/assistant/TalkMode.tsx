import { useId, useLayoutEffect, useRef } from 'react'
import { AudioLines, CircleCheck, LoaderCircle, Mic, PhoneOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatClock } from '@/features/assessment/descriptionAudio'
import type { TalkState } from './talkSession'

const phases = {
  connecting: [LoaderCircle, 'Connecting…', 'Allow the mic if your browser asks.'],
  listening: [Mic, 'Listening…', 'Talk in English, Tagalog, or Taglish.'],
  speaking: [AudioLines, 'Speaking…', 'Start talking any time to cut in.'],
  quiet: [Mic, 'Still there?', 'Talk mode closes in 5 seconds if it stays quiet.'],
} as const

export function TalkAnnouncement({ state }: { state: TalkState }) {
  if (state.phase === 'ended') return null
  return <>
    <span>{phases[state.phase][1]}</span>
    <span>{state.saving ? 'Saving your document…' : state.notice}</span>
  </>
}

export function TalkView({ state, confirm, stop }: {
  state: TalkState; confirm: (yes: boolean) => void; stop: () => void
}) {
  const promptId = useId()
  const cancel = useRef<HTMLButtonElement>(null)
  const end = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (state.prompt) cancel.current?.focus()
  }, [state.prompt])

  function answer(yes: boolean) {
    confirm(yes)
    end.current?.focus()
  }

  if (state.phase === 'ended') return null
  const [Icon, title, hint] = phases[state.phase]
  return <section aria-label="Talk mode" className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto bg-navy p-5 text-center text-white">
    <div className={`flex w-full items-center gap-3 text-sm font-semibold tabular-nums ${state.left <= 30 ? 'text-gold' : ''}`}>
      <span>{formatClock(state.left)} left</span>
      <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
        <span className="block h-full rounded-full bg-gold" style={{ width: `${state.left / 180 * 100}%` }} />
      </span>
    </div>
    <div className="my-auto grid justify-items-center gap-4 py-4">
      <div aria-hidden="true" className={`relative grid size-24 place-items-center rounded-full bg-gold text-navy ring-8 ring-gold/15 ${state.phase === 'quiet' || state.phase === 'connecting' ? 'opacity-65' : ''}`}>
        {state.phase === 'speaking' && <>
          <span className="absolute inset-0 rounded-full border-2 border-gold/60 motion-safe:animate-ping motion-safe:[animation-duration:1.6s]" />
          <span className="absolute inset-0 rounded-full border-2 border-gold/60 motion-safe:animate-ping motion-safe:[animation-delay:-0.8s] motion-safe:[animation-duration:1.6s]" />
        </>}
        <Icon className={`size-10 ${state.phase === 'connecting' ? 'motion-safe:animate-spin' : ''}`} />
      </div>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-sm">{hint}</p>
    </div>
    {state.prompt && <div role="group" aria-labelledby={promptId} className="w-full rounded-2xl bg-white p-4 text-navy">
      <p id={promptId} className="font-semibold">Mark {state.prompt.name} as prepared?</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button ref={cancel} variant="outline" className="min-h-11" onClick={() => answer(false)}>Cancel</Button>
        <Button className="min-h-11" onClick={() => answer(true)}>Mark as prepared</Button>
      </div>
    </div>}
    {state.checked.length > 0 && <ul aria-label="Done in this talk" className="space-y-1 text-sm">
      {state.checked.map((name, index) => <li key={index} className="flex items-center gap-2"><CircleCheck className="size-4 text-gold" />Checked off: {name}</li>)}
    </ul>}
    <p className={state.notice.startsWith('Checked off:') && !state.saving ? 'sr-only' : 'text-sm'}>
      {state.saving ? 'Saving your document…' : state.notice}
    </p>
    <Button ref={end} className="min-h-12 w-full rounded-full bg-red-700 text-white hover:bg-red-800" onClick={stop}><PhoneOff />End talk</Button>
    <p className="text-xs">Up to 3 minutes. We don’t record your voice.</p>
  </section>
}
