import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { animate, motion, useReducedMotion } from 'motion/react'
import { MapPin } from 'lucide-react'
import { useAuth } from '@/app/AuthProvider'
import { FullPageLoader } from '@/components/PageStates'
import { SignedInRedirect } from '@/components/ProtectedRoute'
import { Piko } from '@/components/piko/Piko'
import type { FaceReaction } from '@/components/piko/pikoMotion'
import { GuestLabel, SignInError, useSignIn } from '@/features/auth/SignInPanel'
import { cn } from '@/lib/utils'
import logoNavy from '@/assets/logo-navy.png'
import { Finish } from './landing/Finish'
import { HeroRiver } from './landing/HeroRiver'
import { AnimatedSvg } from './landing/LandingArt'
import { ColumnRoad, DesktopRoad, HeroRoadPhone } from './landing/Road'
import { AnswerStop, AskBand, AskStop, INK2, RoadmapStop } from './landing/Stops'
import { TricyclePiko, type TrikeExpression } from './landing/TricyclePiko'
import sariSariRaw from './landing/art/town-sari-sari.svg?raw'

const EASE_OUT = [0.22, 1, 0.36, 1] as const
// Buttons step up on hover and press in on click.
const PRESS =
  'transition-[translate,scale,background-color] duration-150 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] motion-reduce:transition-none'
const NAV_LINK =
  'text-navy decoration-gold inline-flex min-h-11 items-center gap-2 rounded-md text-[17px] font-medium underline-offset-[6px] outline-none hover:underline hover:decoration-2 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2'

// Hero timeline, in seconds: headline, sub, buttons, road, tricycle drives in, bubble.
const T = { line1: 0.1, line2: 0.18, sub: 0.3, buttons: 0.4, road: 0.55, drive: 1, driveFor: 1.4, bubble: 2.5 }

function LandingNav() {
  // Piko's face in the nav reacts each time the pointer comes over "Ask Piko".
  const [cue, setCue] = useState<FaceReaction | undefined>(undefined)
  return (
    <header className="relative z-30 mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-2 whitespace-nowrap px-5 max-[390px]:px-3 md:h-[88px] md:px-10 xl:px-[120px]">
      <Link to="/" className="flex min-h-11 items-center gap-2.5 max-[390px]:gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 md:gap-3">
        <img src={logoNavy} alt="AsikaGo" className="h-6 w-auto max-[390px]:h-[clamp(16px,5vw,20px)] sm:h-7 md:h-9" />
        <span className="text-brand rounded-full bg-[#e3e8fb] px-2.5 max-[390px]:px-1.5 py-1 text-xs font-semibold sm:px-3 sm:py-1.5 sm:text-sm">Pasig City</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-9">
        <Link to="/#how-it-works" className={cn(NAV_LINK, 'max-lg:hidden')}>
          How it works
        </Link>
        <Link
          to="/#faq"
          className={cn(NAV_LINK, 'text-brand font-semibold max-lg:hidden')}
          onPointerEnter={() => setCue((c) => (c === 'curious' ? 'nod' : 'curious'))}
          onFocus={() => setCue((c) => (c === 'curious' ? 'nod' : 'curious'))}
        >
          <span className="ring-gold size-[30px] overflow-hidden rounded-full bg-[#e3e8fb] ring-2">
            <Piko board="face" cue={cue} className="size-full" />
          </span>
          Ask Piko
        </Link>
        <Link to="/sign-in" className={cn(NAV_LINK, 'max-md:border-navy max-md:rounded-full max-md:border-2 max-md:px-4 max-[390px]:px-2.5 max-md:font-semibold')}>
          Sign in
        </Link>
        <Link
          to="/sign-in"
          className={cn(
            'bg-gold text-navy inline-flex min-h-11 items-center rounded-full px-[26px] py-3.5 text-[17px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-navy focus-visible:ring-offset-4 max-md:hidden',
            PRESS,
          )}
        >
          Start My Roadmap
        </Link>
      </nav>
    </header>
  )
}

const rise = (delay: number, reduce: boolean | null) =>
  reduce
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.7, ease: EASE_OUT, delay },
      }

/** The river behind the hero: drifting water lines, bobbing ferry, gliding birds.
 *  Anchored to stage x=440 on desktop so its quay stays joined to the road bend on wide screens,
 *  with a matching right-edge bleed carrying the river and seawall cleanly to ultrawide viewports. */
function River() {
  return (
    <>
      <HeroRiver className="pointer-events-none absolute top-[14px] left-[calc(100%-395px)] h-[240px] w-[462px] sm:top-[-10px] sm:left-[calc(100%-520px)] sm:h-[312px] sm:w-[600px] md:top-[-58px] md:left-[calc(100%-640px)] md:h-[400px] md:w-[770px] xl:top-[380px] xl:left-[440px] xl:h-[520px] xl:w-[1000px]" />
      {/* Ultrawide (>1440px) seamless right continuation of the river water, far bank, and stone seawall. */}
      <div aria-hidden="true" className="pointer-events-none absolute top-[380px] left-[1438px] hidden h-[520px] w-[50vw] xl:block">
        <div className="absolute top-[250px] left-0 h-[6px] w-full bg-[#ede7da]" />
        <div className="absolute top-[256px] left-0 h-[4px] w-full bg-[#d8cebc]" />
        <div className="absolute top-[260px] left-0 h-[126px] w-full bg-[#2340d5]" />
        <div className="absolute top-[260px] left-0 h-[12px] w-full bg-[#1c35b8]" />
        <div className="absolute top-[298px] left-0 h-[52px] w-full bg-[#2a48de]" />
        <div className="absolute top-[386px] left-0 h-[13px] w-full bg-[#f1ece0]" />
        <div className="absolute top-[388px] left-0 h-[3px] w-full bg-[#faf7f0]/75" />
        <div className="absolute top-[399px] left-0 h-[8px] w-full bg-[#dfd5c3]" />
        <div className="absolute top-[407px] left-0 h-[2px] w-full bg-[#d2c5b0]" />
        <div className="absolute top-[409px] left-0 h-[15px] w-full bg-[#f1ece0]" />
      </div>
    </>
  )
}

const TRIKE_EXPRESSIONS: readonly Exclude<TrikeExpression, 'neutral'>[] = ['laugh', 'wink', 'surprise']

/**
 * Piko's tricycle drives in along the road and stops in front of the shop, then honks.
 * Pointer tracks Piko's eyes; hover perks ears and tail; click/Enter hops and cycles expressions.
 */
function Tricycle({ onArrive }: { onArrive: () => void }) {
  const reduce = useReducedMotion()
  const body = useRef<HTMLDivElement>(null)
  const [driving, setDriving] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [expression, setExpression] = useState<TrikeExpression>('neutral')
  const [flash, setFlash] = useState(false)
  const nextExpr = useRef(0)
  const exprTimer = useRef(0)
  const flashTimer = useRef(0)

  useEffect(() => {
    if (reduce) onArrive()
    return () => {
      clearTimeout(exprTimer.current)
      clearTimeout(flashTimer.current)
    }
  }, [reduce, onArrive])

  const triggerFlash = () => {
    setFlash(true)
    clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(false), 380)
  }

  const react = () => {
    if (reduce) return
    if (body.current) {
      animate(body.current, { y: [0, -18, 0], rotate: [0, -4, 0] }, { duration: 0.45, ease: 'easeOut' })
    }
    const pick = TRIKE_EXPRESSIONS[nextExpr.current % TRIKE_EXPRESSIONS.length]
    nextExpr.current++
    setExpression(pick)
    if (pick === 'laugh' || pick === 'surprise') triggerFlash()
    clearTimeout(exprTimer.current)
    exprTimer.current = window.setTimeout(() => setExpression('neutral'), 1300)
  }

  const toot = () => {
    if (reduce || !body.current) return
    animate(body.current, { scaleY: [1, 0.94, 1.03, 1], scaleX: [1, 1.04, 0.98, 1] }, { duration: 0.4 })
    triggerFlash()
  }

  return (
    <motion.div
      initial={reduce ? false : { x: '-100vw', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{
        x: { delay: T.drive, duration: T.driveFor, ease: [0.25, 0.9, 0.3, 1] },
        opacity: { delay: T.drive, duration: 0.12 },
      }}
      onAnimationStart={() => !reduce && setDriving(true)}
      onAnimationComplete={() => {
        if (reduce) return
        setDriving(false)
        toot()
        onArrive()
      }}
      className="absolute top-[132px] left-[272px] h-[179px] w-[170px]"
    >
      <button
        type="button"
        aria-label="Say hi to Piko on the tricycle"
        onClick={react}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="focus-visible:outline-navy focus-visible:ring-4 focus-visible:ring-white group size-full cursor-pointer rounded-3xl outline-offset-4 focus-visible:outline-4"
      >
        <div
          ref={body}
          className="size-full origin-bottom transition-[translate,rotate] duration-200 ease-out group-hover:-translate-y-1 group-hover:-rotate-2 motion-reduce:transition-none"
        >
          <TricyclePiko driving={driving} hovered={hovered} expression={expression} headlightFlash={flash} className="size-full" />
        </div>
      </button>
    </motion.div>
  )
}

function Hero() {
  const reduce = useReducedMotion()
  const { pending, error, run } = useSignIn()
  const [arrived, setArrived] = useState(false)
  const arrive = useCallback(() => setArrived(true), [])

  return (
    <section aria-labelledby="hero-title" className="relative xl:contents">
      <div className="relative z-20 flex flex-col gap-5 px-5 pt-4 md:px-10 md:gap-[26px] xl:absolute xl:top-[128px] xl:left-[120px] xl:w-[800px] xl:p-0">
        <h1 id="hero-title" className="text-[clamp(1.65rem,8.5vw,2.125rem)] leading-[1.08] font-bold tracking-[-0.023em] sm:text-[2.5rem] md:text-[clamp(2.75rem,5.7vw,3.25rem)] xl:text-[56px] xl:whitespace-nowrap">
          <motion.span {...rise(T.line1, reduce)} className="text-navy block">
            Tara na, asikaso na.
          </motion.span>
          <motion.span {...rise(T.line2, reduce)} className="text-brand block">
            Ayusin natin ang permits mo.
          </motion.span>
        </h1>
        <motion.p {...rise(T.sub, reduce)} className={cn('max-w-[600px] text-lg leading-normal md:text-[21px]', INK2)}>
          I-register ang negosyo mo sa Pasig, step by step. Puwede mong subukan as a guest.
        </motion.p>
        <motion.div {...rise(T.buttons, reduce)} className="flex flex-col gap-3.5 sm:flex-row">
          <Link
            to="/sign-in"
            className={cn(
              'bg-gold text-navy inline-flex min-h-14 items-center justify-center rounded-full px-8 py-[18px] text-lg font-semibold outline-none focus-visible:ring-4 focus-visible:ring-navy focus-visible:ring-offset-4 md:text-[19px]',
              PRESS,
            )}
          >
            Start My Roadmap
          </Link>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => void run('guest')}
            className={cn(
              'border-2 border-brand bg-cream text-brand hover:bg-[#e3e8fb] inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-4 text-lg font-semibold outline-none focus-visible:ring-4 focus-visible:ring-navy focus-visible:ring-offset-4 disabled:opacity-60 md:text-[19px]',
              PRESS,
            )}
          >
            <GuestLabel pending={pending === 'guest'}>Continue as Guest</GuestLabel>
          </button>
        </motion.div>
        {error && (
          <div className="max-w-md">
            <SignInError message={error} />
          </div>
        )}
      </div>

      {/* The scene. Phone/tablet: full Hero B composition (shop, tricycle, ferry, river & curving road) under the copy. Desktop: on the 1440 stage. */}
      <div className="relative mt-4 h-[325px] overflow-x-clip sm:h-[360px] xl:contents">
        <River />
        <HeroRoadPhone x={46} scale={0.48} className="absolute inset-0 xl:hidden" />
        {/* Shop and tricycle in one box, in Pencil's units from (40, 514). Scaled cleanly on mobile so ferry + river stay in frame. */}
        <div className="absolute top-[86px] left-1.5 h-[311px] w-[442px] origin-top-left scale-[0.44] sm:top-[62px] sm:left-4 sm:scale-[0.55] md:left-10 md:scale-[0.62] xl:top-[514px] xl:left-[max(40px,calc(728px-50vw))] xl:scale-100">
          <div className="absolute top-[46px] left-0 aspect-[318/247] w-[280px]">
            <AnimatedSvg svg={sariSariRaw} artClass="town-sari-sari-art" playFor={6000} className="size-full" />
          </div>
          {/* Shutter down: the shop isn't open yet. */}
          <div aria-hidden="true" className="absolute top-[148px] left-[96px] flex h-[46px] w-[141px] flex-col gap-[7px] bg-[#b7bfd8] pt-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="h-0.5 bg-[#98a2c2]" />
            ))}
          </div>
          <span aria-hidden="true" className="bg-navy absolute top-[188px] left-[157px] h-1.5 w-5 rounded-[3px]" />
          <Tricycle onArrive={arrive} />
        </div>
        <p className="text-navy absolute top-[160px] left-3 max-sm:w-[108px] max-xl:text-center max-xl:leading-tight rotate-3 rounded border-[1.5px] border-[#d8c79f] bg-[#fff6e0] px-2 py-[3px] text-xs font-bold sm:top-[154px] sm:left-7 sm:max-xl:w-[126px] sm:px-2.5 sm:py-[5px] sm:text-xs md:top-[166px] md:left-[64px] xl:top-[734px] xl:left-[max(112px,calc(786px-50vw))] xl:text-sm">
          Malapit nang bumukas!
        </p>
        <p className="bg-gold text-navy absolute top-[54px] left-3 flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold shadow-[0_6px_14px_#14215b26] sm:top-[36px] sm:left-5 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-[15px] md:left-[78px] xl:top-[514px] xl:left-[104px]">
          <MapPin className="size-3.5 sm:size-[18px]" aria-hidden="true" />
          You are here
        </p>
        <motion.p
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          animate={arrived ? { opacity: 1, scale: 1 } : undefined}
          transition={{ type: 'spring', bounce: 0.35, duration: 0.5, delay: reduce ? 0 : T.bubble - T.drive - T.driveFor }}
          className="text-navy absolute top-[96px] left-[146px] origin-bottom-left rounded-[16px_16px_16px_4px] bg-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap shadow-[0_8px_22px_#14215b1a] sm:top-[96px] sm:left-[195px] sm:rounded-[20px_20px_20px_4px] sm:px-[18px] sm:py-2.5 sm:text-base md:left-[240px] xl:top-[604px] xl:left-[max(480px,calc(1168px-50vw))] xl:text-[17px]"
        >
          Tara, samahan kita!
        </motion.p>
      </div>
    </section>
  )
}

export function HomePage() {
  const { session, loading } = useAuth()
  const reduce = useReducedMotion()
  const { hash } = useLocation()

  useEffect(() => {
    if (loading || session || !hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' })
  }, [hash, loading, session, reduce])

  if (loading) return <FullPageLoader />
  if (session) return <SignedInRedirect />

  return (
    <div className="bg-cream overflow-x-clip">
      <LandingNav />
      {/* Desktop (1280 and up): one 1440-wide stage in Pencil's coordinates, centred, with outer artwork inset to the viewport.
          Below that, the same parts stack and the road runs down the left of the stops. */}
      <div className="relative xl:-mt-[88px] xl:ml-[calc(50%-720px)] xl:pt-[4340px] xl:w-[1440px]">
        <DesktopRoad delay={0.55} className="pointer-events-none absolute top-0 left-0 hidden h-[4560px] w-[1440px] xl:block" />
        <Hero />
        <div className="relative xl:contents">
          <ColumnRoad x={46} scale={0.48} className="pointer-events-none absolute inset-0 xl:hidden" />
          <AnswerStop />
          <RoadmapStop />
          <AskBand />
          <AskStop />
        </div>
        <Finish />
      </div>
    </div>
  )
}
