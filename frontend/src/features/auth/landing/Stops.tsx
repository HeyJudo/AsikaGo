import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { Briefcase, Building2, Check, Store, User, Users } from 'lucide-react'
import { Piko } from '@/components/piko/Piko'
import { FACE_REACTIONS, type FaceReaction } from '@/components/piko/pikoMotion'
import { GuestLabel, SCROLL_MARGIN, SignInError, useSignIn } from '@/features/auth/SignInPanel'
import { cn } from '@/lib/utils'
import archSvg from './art/arch.svg'
import arch2Svg from './art/arch-2.svg'
import arch3Svg from './art/arch-3.svg'
import dtiSvg from './art/stop-dti.svg'
import barangaySvg from './art/stop-barangay.svg'
import cityhallSvg from './art/stop-cityhall.svg'
import birSvg from './art/stop-bir.svg'
import { StaticArt } from './LandingArt'

export const INK2 = 'text-[#4a5480]'
// Rises once as it scrolls in, from the road side. Ease-out, no bounce.
const EASE_OUT = [0.22, 1, 0.36, 1] as const
const rise = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '0px 0px -12% 0px' },
  transition: { duration: 0.7, ease: EASE_OUT },
}

export function StopHeading({ id, first, second, className }: { id: string; first: string; second: string; className?: string }) {
  return (
    <h2
      id={id}
      className={cn('text-navy text-[clamp(1.75rem,9vw,2.375rem)] leading-[1.05] font-bold tracking-[-0.022em] text-balance md:text-5xl xl:text-[56px]', className)}
    >
      {first} <span className="text-brand block">{second}</span>
    </h2>
  )
}

const BODY = cn('text-[1.0625rem] leading-[1.55] md:text-xl', INK2)

const ARCH_SVGS = { 1: archSvg, 2: arch2Svg, 3: arch3Svg } as const

/** A barangay gate over the road. Its medallion shows the step; it settles in with a soft spring as it scrolls into view. */
function Arch({ step, className }: { step: 1 | 2 | 3; className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.7 })
  return (
    <div ref={ref} className={className}>
      <motion.div
        initial={reduce ? false : { scale: 0.85, y: 12, opacity: 0 }}
        animate={inView ? { scale: 1, y: 0, opacity: 1 } : undefined}
        transition={{ type: 'spring', bounce: 0.4, duration: 0.6 }}
        className="origin-bottom"
      >
        <StaticArt src={ARCH_SVGS[step]} className="aspect-[400/290] w-full" />
      </motion.div>
    </div>
  )
}

function FormPreview() {
  const tile = 'flex min-h-[58px] items-center gap-2.5 rounded-[14px] px-4 text-[15px] font-semibold'
  return (
    <div aria-hidden="true" className="mt-2 overflow-hidden rounded-[28px] bg-white shadow-[0_16px_44px_#14215b1f]">
      <div className="bg-brand flex items-center justify-between max-[460px]:flex-col max-[460px]:items-start gap-2 px-5 py-4 md:px-7 md:py-[18px]">
        <div>
          <p className="text-[19px] font-bold text-white">Ang negosyo mo</p>
          <p className="text-sm text-[#c9d3ff]">Your business</p>
        </div>
        <span className="rounded-md bg-white/15 px-2 py-1 text-xs font-semibold text-white">Example</span>
      </div>
      <div className="text-navy flex flex-col gap-3 p-5 md:p-7">
        <p className="text-[15px] font-semibold">Business name</p>
        <div className="bg-cream-deep flex min-h-[54px] items-center gap-2.5 rounded-[14px] px-[18px] text-[17px] font-medium">
          <Store className="text-brand size-5" />
          Aling Nena's Sari-Sari
        </div>
        <p className="text-[15px] font-semibold">Business type</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className={cn(tile, 'bg-brand text-white')}>
            <User className="text-gold size-5" /> Sole proprietor
          </div>
          <div className={cn(tile, 'bg-cream-deep')}>
            <Users className="text-brand size-5" /> Partnership
          </div>
          <div className={cn(tile, 'bg-cream-deep max-sm:hidden')}>
            <Building2 className="text-brand size-5" /> Corporation
          </div>
          <div className={cn(tile, 'bg-cream-deep max-sm:hidden')}>
            <Briefcase className="text-brand size-5" /> One Person Corp.
          </div>
        </div>
        <div className="border-t border-navy/15 pt-3 text-sm text-center text-[#4a5480]">Next step · Save and continue</div>
      </div>
    </div>
  )
}

export function AnswerStop() {
  const reduce = useReducedMotion()
  return (
    <section aria-labelledby="answer-title" className="relative xl:contents">
      <Arch step={1} className="relative z-10 ml-[2px] w-[88px] xl:ml-0 xl:absolute xl:top-[1241px] xl:left-[140px] xl:w-[320px]" />
      <motion.div
        {...(reduce ? {} : rise)}
        id="how-it-works"
        className={cn('flex flex-col gap-5 pt-4 pr-5 pb-20 pl-[88px] md:pr-10 xl:absolute xl:top-[1000px] xl:left-[720px] xl:w-[620px] xl:p-0', SCROLL_MARGIN)}
      >
        <StopHeading id="answer-title" first="Answer a few" second="questions." />
        <p className={BODY}>Tell us your business type, what you sell, and how far along you are. Your answers save as you go.</p>
        <FormPreview />
      </motion.div>
    </section>
  )
}

// Sample roadmap. Desktop places each sign and badge where Pencil has it (badge box = marker - 8px, 76px).
const STOPS = [
  {
    who: 'DTI', what: 'Business name registration', status: 'Done', art: 'stop-dti', svg: dtiSvg, still: 2,
    card: 'bg-brand text-white', whatColor: 'text-[#d5dcff]', pill: 'bg-gold text-navy',
    desk: 'xl:left-[744px] xl:top-[2226px]', badge: 'xl:left-[1092px] xl:top-[2232px]',
  },
  {
    who: 'Barangay Hall', what: 'Barangay business clearance', status: "You're here", art: 'stop-barangay', svg: barangaySvg, still: 1,
    card: 'bg-gold text-navy', whatColor: 'text-[#5a4a1c]', pill: 'bg-navy text-white',
    desk: 'xl:left-[794px] xl:top-[2396px]', badge: 'xl:left-[1142px] xl:top-[2402px]',
  },
  {
    who: 'Pasig City Hall', what: "Mayor's permit", status: 'Up next', art: 'stop-cityhall', svg: cityhallSvg, still: 0,
    card: 'bg-brand text-white', whatColor: 'text-[#d5dcff]', pill: 'bg-white text-brand',
    desk: 'xl:left-[724px] xl:top-[2566px]', badge: 'xl:left-[1072px] xl:top-[2572px]',
  },
  {
    who: 'BIR', what: 'Tax registration', status: 'Later', art: 'stop-bir', svg: birSvg, still: 0,
    card: 'bg-[#e3e8fb] text-navy shadow-[0_6px_16px_#14215b14]', whatColor: INK2, pill: 'bg-white text-navy',
    desk: 'xl:left-[764px] xl:top-[2688px]', badge: 'xl:left-[1112px] xl:top-[2694px]',
  },
] as const

/**
 * One stop on the sample roadmap. The badge pulses while its row is mid-screen and gets its gold check once
 * the row has scrolled past; scrolling back undoes both. Reduced motion shows the sample's own states, still.
 */
function StopRow({ stop, index }: { stop: (typeof STOPS)[number]; index: number }) {
  const reduce = useReducedMotion()
  // On desktop the row is display: contents and has no box, so measure its sign.
  const signRef = useRef<HTMLDivElement>(null)
  const inView = useInView(signRef, { once: true, margin: '0px 0px -15% 0px' })
  const [state, setState] = useState(0)
  useEffect(() => {
    if (reduce) return
    let frame = 0
    const measure = () => {
      frame = 0
      const top = signRef.current?.getBoundingClientRect().top
      if (top === undefined) return
      const vh = window.innerHeight
      setState(top < vh * 0.38 ? 2 : top < vh * 0.72 ? 1 : 0)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [reduce])

  return (
    <li className="relative flex items-center xl:contents">
      <div className={cn('absolute top-1/2 -left-[68px] size-[52px] shrink-0 -translate-y-1/2 xl:translate-y-0 xl:size-[76px]', stop.badge)}>
        <StaticArt src={stop.svg} className="size-full" />
        <BadgeState state={reduce ? stop.still : state} reduce={!!reduce} />
      </div>
      <motion.div
        ref={signRef}
        initial={reduce ? false : { opacity: 0, x: 36 }}
        animate={inView ? { opacity: 1, x: 0 } : undefined}
        transition={{ type: 'spring', bounce: 0, duration: 0.6, delay: index * 0.06 }}
        className={cn(
          'flex w-full max-[480px]:flex-col max-[480px]:items-start items-center justify-between gap-3 rounded-2xl border-[3px] border-white px-[18px] py-3.5 shadow-[0_10px_24px_#14215b26] xl:absolute xl:block xl:w-[310px]',
          stop.card,
          stop.desk,
        )}
      >
        <div>
          <p className="text-lg leading-snug font-bold">{stop.who}</p>
          <p className={cn('text-[15px] leading-snug', stop.whatColor)}>{stop.what}</p>
        </div>
        <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[13px] font-semibold xl:mt-2', stop.pill)}>
          {stop.status}
          {stop.still === 2 && <Check className="size-3.5" aria-hidden="true" />}
        </span>
      </motion.div>
    </li>
  )
}

function BadgeState({ state, reduce }: { state: number; reduce: boolean }) {
  return (
    <>
      {state === 1 && (
        <motion.span
          aria-hidden="true"
          className="border-gold absolute inset-0 rounded-full border-4"
          initial={false}
          animate={reduce ? { opacity: 1 } : { scale: [1, 1.25], opacity: [0.9, 0] }}
          transition={reduce ? undefined : { duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <AnimatePresence>
        {state === 2 && (
          <motion.span
            aria-hidden="true"
            className="bg-gold text-navy absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-white xl:size-8"
            initial={reduce ? false : { scale: 0 }}
            animate={{ scale: 1 }}
            exit={reduce ? undefined : { scale: 0 }}
            transition={{ type: 'spring', bounce: 0.5, duration: 0.45 }}
          >
            <Check className="size-3.5 xl:size-[18px]" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </>
  )
}

export function RoadmapStop() {
  const reduce = useReducedMotion()
  return (
    <section aria-labelledby="roadmap-title" className="relative xl:contents">
      <Arch step={2} className="relative z-10 ml-[2px] w-[88px] xl:ml-0 xl:absolute xl:top-[1911px] xl:left-[950px] xl:w-[320px]" />
      <motion.div {...(reduce ? {} : rise)} className="flex flex-col gap-5 pt-4 pr-5 pl-[88px] md:pr-10 xl:absolute xl:top-[1990px] xl:left-[120px] xl:w-[560px] xl:p-0">
        <StopHeading id="roadmap-title" first="Get your roadmap," second="in order." />
        <p className={BODY}>Only the permits your business needs, in the order Pasig City asks for them. Each stop tells you where to go and what to bring.</p>
        <p className={cn('text-[15px] italic max-xl:hidden', INK2)}>This is a sample. Your roadmap depends on your business.</p>
      </motion.div>
      <ol aria-label="Sample roadmap" className="relative flex flex-col gap-3.5 pt-8 pr-5 pl-[88px] md:pr-10 xl:contents">
        {STOPS.map((s, i) => (
          <StopRow key={s.who} stop={s} index={i} />
        ))}
      </ol>
      <p className={cn('pt-3 pr-5 pb-20 pl-[88px] text-[15px] italic xl:hidden', INK2)}>This is a sample. Yours depends on your business.</p>
    </section>
  )
}

/** Navy band the road runs under. Piko's big face looks around; a tap gets a new reaction, never the same twice. */
export function AskBand() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const [picked, setCue] = useState<FaceReaction | undefined>(undefined)
  // Greets once the band scrolls in; after that, each tap picks the next reaction.
  const cue = picked ?? (inView ? 'greet' : undefined)
  const next = useRef(0)
  const react = () => {
    let pick: FaceReaction = FACE_REACTIONS[next.current % FACE_REACTIONS.length]
    if (pick === cue) pick = FACE_REACTIONS[++next.current % FACE_REACTIONS.length]
    next.current++
    setCue(pick)
  }

  return (
    <section
      aria-labelledby="band-title"
      className="bg-navy relative z-10 overflow-hidden xl:absolute xl:top-[2840px] xl:left-[calc(50%-50vw)] xl:h-[600px] xl:w-screen"
    >
      <div className="relative flex h-full flex-col xl:ml-[calc(50%-720px)] xl:block xl:w-[1440px]">
        <div className="px-5 pt-14 md:px-10 xl:absolute xl:top-[150px] xl:left-[780px] xl:w-[560px] xl:p-0">
          <h2 id="band-title" className="text-[2.5rem] leading-[1.05] font-bold tracking-[-0.023em] text-white xl:text-[64px]">
            Stuck on a step?
          </h2>
          <p className="text-gold mt-3.5 text-[1.75rem] leading-[1.1] font-bold tracking-[-0.018em] xl:text-[44px]">Tanong mo lang kay Piko.</p>
          <p className="mt-3.5 text-[1.0625rem] leading-[1.55] text-[#c9cfe6] md:text-xl">
            Type or talk to Piko in English or Filipino. He answers in plain words.
          </p>
        </div>
        <motion.div
          ref={ref}
          initial={reduce ? false : { y: 60, opacity: 0 }}
          animate={inView ? { y: 0, opacity: 1 } : undefined}
          transition={{ type: 'spring', bounce: 0, duration: 0.9 }}
          className="relative mx-auto mt-2 mb-6 size-[260px] sm:size-[310px] xl:absolute xl:top-[10px] xl:left-[110px] xl:m-0 xl:size-[580px]"
        >
          <button
            type="button"
            onClick={react}
            aria-label="Say hi to Piko in the help section"
            className="focus-visible:outline-gold size-full cursor-pointer rounded-full outline-offset-[-6px] focus-visible:outline-4"
          >
            <Piko board="face" cue={cue} className="size-full" />
          </button>
        </motion.div>
      </div>
    </section>
  )
}

const CHAT = [
  { me: true, text: "Pang-Pasig lang ba 'to?" },
  { me: false, text: "For now, yes. Roadmaps follow Pasig City's process, but you can look around from anywhere." },
  { me: true, text: 'Kailangan ko ba ng account?' },
  { me: false, text: 'Hindi! Start as a guest. Sign in with Google later to keep your progress on any device.' },
] as const

function ChatPreview() {
  const { pending, error, run } = useSignIn()
  const reduce = useReducedMotion()
  return (
    <div className="mt-2 flex flex-col gap-3 rounded-[28px] bg-white p-4 shadow-[0_14px_40px_#14215b14] md:p-6">
      <div className="bg-brand flex items-center gap-3 rounded-[18px] px-4 py-3">
        <span className="ring-gold size-12 shrink-0 overflow-hidden rounded-full bg-[#e3e8fb] ring-[3px]">
          <Piko board="face" still className="size-full" />
        </span>
        <div>
          <p className="text-[17px] font-bold text-white">Piko</p>
          <p className="text-sm text-[#c9d3ff]">Example chat</p>
        </div>
      </div>
      <motion.div
        initial={reduce ? false : 'hidden'}
        whileInView={reduce ? undefined : 'show'}
        viewport={{ once: true, margin: '0px 0px -15% 0px' }}
        variants={{ show: { transition: { staggerChildren: 0.45, delayChildren: 0.2 } } }}
        className="flex flex-col gap-3"
      >
        {CHAT.map((m) => (
          <motion.p
            key={m.text}
            variants={{
              hidden: { opacity: 0, y: 12, scale: 0.97 },
              show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', bounce: 0, duration: 0.45 } },
            }}
            className={cn(
              'max-w-[85%] px-[18px] py-3 text-base leading-[1.45]',
              m.me ? 'bg-brand origin-bottom-right self-end rounded-[20px_20px_6px_20px] text-white' : 'bg-cream-deep text-navy origin-bottom-left self-start rounded-[20px_20px_20px_6px]',
            )}
          >
            {m.text}
          </motion.p>
        ))}
      </motion.div>
      <button
        type="button"
        disabled={pending !== null}
        onClick={() => void run('guest')}
        className="bg-gold text-navy inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-2 font-semibold outline-none focus-visible:ring-4 focus-visible:ring-navy focus-visible:ring-offset-2 disabled:opacity-60"
      >
        <GuestLabel pending={pending === 'guest'}>Try Piko as a guest</GuestLabel>
      </button>
      <SignInError message={error} />
    </div>
  )
}

export function AskStop() {
  const reduce = useReducedMotion()
  return (
    <section aria-labelledby="ask-title" className="relative xl:contents">
      <Arch step={3} className="relative z-10 ml-[2px] w-[88px] pt-10 xl:ml-0 xl:absolute xl:top-[3561px] xl:left-[140px] xl:w-[320px] xl:pt-0" />
      <motion.div
        {...(reduce ? {} : rise)}
        id="faq"
        className={cn('flex flex-col gap-5 pt-4 pr-5 pb-16 pl-[88px] md:pr-10 xl:absolute xl:top-[3560px] xl:left-[720px] xl:w-[620px] xl:p-0', SCROLL_MARGIN)}
      >
        <StopHeading id="ask-title" first="Ask Piko" second="anything." />
        <p className={BODY}>Ask about a form, a fee, or what to bring, the way you'd ask a friend who's done it before.</p>
        <ChatPreview />
      </motion.div>
    </section>
  )
}
