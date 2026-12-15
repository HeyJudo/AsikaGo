import { useRef } from 'react'
import { Link } from 'react-router'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { MapPin, Store } from 'lucide-react'
import { GoogleButton } from '@/components/GoogleButton'
import { Piko } from '@/components/piko/Piko'
import { GuestLabel, SCROLL_MARGIN, SignInError, useSignIn } from '@/features/auth/SignInPanel'
import { cn } from '@/lib/utils'
import logoNavy from '@/assets/logo-navy.png'
import sariSariRaw from './art/town-sari-sari.svg?raw'
import bushRaw from './art/town-bush.svg?raw'
import pinSvg from './art/biz-pin.svg'
import trikeRaw from './art/tricycle-empty.svg?raw'
import flagsRaw from './art/town-banderitas.svg?raw'
import hallRaw from './art/town-barangay-hall.svg?raw'
import jeepRaw from './art/town-jeepney.svg?raw'
import { AnimatedSvg, StaticArt } from './LandingArt'
import { INK2 } from './Stops'

// Town loops play for a few seconds each time they scroll in, then rest.
const LOOP_MS = 6000

function TownPiece({
  svg,
  artClass,
  className,
  drop,
}: {
  svg: string
  artClass?: string
  className: string
  drop?: boolean
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  return (
    <motion.div
      ref={ref}
      initial={reduce || !drop ? false : { y: -60, opacity: 0 }}
      animate={inView ? { y: 0, opacity: 1 } : undefined}
      transition={{ type: 'spring', bounce: 0.45, duration: 0.7 }}
      className={cn('absolute', className)}
    >
      {artClass ? (
        <AnimatedSvg svg={svg} artClass={artClass} playFor={LOOP_MS} className="size-full" />
      ) : (
        <StaticArt src={svg} className="size-full" />
      )}
    </motion.div>
  )
}

/** The end of the road: the full festive town (banderitas, sari-sari, barangay hall, jeepney, bushes, Biz pin,
 *  empty tricycle and cheering Piko) on both desktop and mobile — nothing dropped. */
function Town() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  return (
    <div
      ref={ref}
      className="relative mx-auto w-full xl:ml-[calc(50%-720px)] xl:h-[372px] xl:w-[1440px] xl:overflow-visible"
    >
      {/* Mobile / tablet: full town scene including buildings, jeepney, bushes, banderitas, Biz pin, tricycle & Piko.
          Bottom ground strip (#f3e7d7) blends seamlessly into the finish section below. */}
      <div className="relative mx-auto h-[230px] w-full max-w-[540px] overflow-x-clip sm:h-[268px] xl:hidden">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-8 bg-[#f3e7d7]" />
        <TownPiece svg={flagsRaw} artClass="town-banderitas-art" className="top-1 left-1/2 aspect-[400/67] w-[92%] max-w-[440px] -translate-x-1/2" />
        <TownPiece svg={sariSariRaw} artClass="town-sari-sari-art" className="bottom-4 left-0 aspect-[318/247] w-[112px] sm:left-0 sm:w-[145px]" />
        <TownPiece svg={bushRaw} artClass="town-bush-art" className="bottom-4 left-[82px] aspect-[246/77] w-[66px] sm:left-[118px] sm:w-[82px]" />
        <TownPiece svg={hallRaw} artClass="town-hall-art" className="right-1 bottom-4 aspect-[362/278] w-[118px] sm:right-4 sm:w-[152px]" />
        <TownPiece svg={jeepRaw} artClass="town-jeepney-art" className="right-0 bottom-3 aspect-[323/184] w-[108px] sm:right-0 sm:w-[136px]" />
        <TownPiece svg={pinSvg} drop className="top-[36px] left-1/2 aspect-[172/146] w-[82px] -translate-x-1/2 sm:top-[44px] sm:w-[98px]" />
        <TownPiece svg={trikeRaw} artClass="trike-empty-art" className="bottom-2 left-[calc(50%-112px)] aspect-[356/234] w-[132px] sm:left-[calc(50%-140px)] sm:w-[162px]" />
        <TownPiece svg={bushRaw} artClass="town-bush-art" className="bottom-2 left-[calc(50%+56px)] aspect-[246/77] w-16 sm:left-[calc(50%+74px)]" />
        <div className="absolute left-1/2 bottom-1 h-[126px] w-[116px] sm:h-[154px] sm:w-[142px]">
          <Piko board="full" cue={inView ? 'bigCheer' : undefined} className="size-full" />
        </div>
      </div>
      {/* Desktop full town in Pencil 1440 coordinates. */}
      <div className="relative hidden h-[372px] w-[1440px] xl:block">
        <TownPiece svg={flagsRaw} artClass="town-banderitas-art" className="top-[4px] left-[560px] aspect-[400/67] w-[540px]" />
        <TownPiece svg={sariSariRaw} artClass="town-sari-sari-art" className="top-[115px] left-[max(40px,calc(728px-50vw))] aspect-[318/247] w-[302px]" />
        <TownPiece svg={bushRaw} artClass="town-bush-art" className="top-[300px] left-[335px] aspect-[246/77] w-[160px]" />
        <TownPiece svg={hallRaw} artClass="town-hall-art" className="top-[100px] left-[985px] aspect-[362/278] w-[326px]" />
        <TownPiece svg={bushRaw} artClass="town-bush-art" className="top-[300px] left-[870px] aspect-[246/77] w-[150px]" />
        <TownPiece svg={pinSvg} drop className="top-[60px] left-[647px] aspect-[172/146] w-[150px]" />
        <TownPiece svg={jeepRaw} artClass="town-jeepney-art" className="top-[185px] right-[max(4px,calc(728px-50vw))] aspect-[323/184] w-[307px]" />
        <TownPiece svg={trikeRaw} artClass="trike-empty-art" className="top-[160px] left-[470px] aspect-[356/234] w-[285px]" />
        <div className="absolute top-[105px] left-[770px] h-[260px] w-[240px]">
          <Piko board="full" cue={inView ? 'bigCheer' : undefined} className="size-full" />
        </div>
      </div>
    </div>
  )
}

function SignInCard() {
  const { pending, error, run } = useSignIn()
  const reduce = useReducedMotion()
  const press = 'transition-transform duration-150 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] motion-reduce:transition-none'
  return (
    <motion.section
      id="start"
      aria-labelledby="start-title"
      initial={reduce ? false : { opacity: 0, y: 32 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ type: 'spring', bounce: 0, duration: 0.7 }}
      className={cn(
        'bg-brand border-gold relative z-10 mx-4 mt-2 flex flex-col items-center gap-[18px] rounded-[32px] border-[5px] px-5 pt-16 pb-9 text-center shadow-[0_22px_50px_#14215b40] md:mx-auto md:max-w-[760px] md:rounded-[36px] md:border-[6px] md:px-12 md:pb-10 xl:w-[760px]',
        SCROLL_MARGIN,
      )}
    >
      <span className="bg-gold text-navy absolute -top-[50px] left-1/2 flex size-24 -translate-x-1/2 flex-col items-center justify-center rounded-full border-[5px] border-white shadow-[0_8px_18px_#14215b33]">
        <Store className="size-[30px]" aria-hidden="true" />
        <span className="text-[15px] font-bold">Biz</span>
      </span>
      {/* One line from tablets up, as in Pencil, where it is a little wider than the padding. */}
      <h2 id="start-title" className="text-[2rem] leading-tight font-bold tracking-[-0.022em] text-balance text-white md:text-[46px] md:whitespace-nowrap">
        Handa ka na bang magsimula?
      </h2>
      <p className="max-w-[560px] text-[1.0625rem] leading-normal text-[#d5dcff] md:text-[19px]">
        Ready to start? Sign in with Google to keep your progress on any device, or try it first as a guest.
      </p>
      <div className="flex w-full flex-col justify-center gap-3.5 sm:w-auto sm:flex-row">
        <GoogleButton
          className={cn('text-navy h-14 border-white bg-white px-2 text-base whitespace-nowrap sm:px-7 sm:text-lg font-semibold hover:border-white hover:bg-white focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-brand sm:w-auto', press)}
          disabled={pending !== null}
          onClick={() => void run('google')}
        >
          Sign in with Google
        </GoogleButton>
        <button
          type="button"
          className={cn(
            'bg-gold text-navy inline-flex h-14 items-center justify-center gap-2 rounded-full px-2 text-base whitespace-nowrap sm:px-7 sm:text-lg font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-brand disabled:opacity-60',
            press,
          )}
          disabled={pending !== null}
          onClick={() => void run('guest')}
        >
          <GuestLabel pending={pending === 'guest'}>Continue as Guest</GuestLabel>
        </button>
      </div>
      {error && (
        <div className="w-full max-w-md text-left">
          <SignInError message={error} />
        </div>
      )}
      <p className="flex items-start gap-2 pt-1.5 text-left text-[15px] text-[#d5dcff] md:items-center">
        <MapPin className="text-gold mt-0.5 size-[18px] shrink-0 md:mt-0" aria-hidden="true" />
        Based on Pasig City’s published permit process. Confirm with the office before you go.
      </p>
    </motion.section>
  )
}

export function FooterLink({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'text-navy decoration-gold inline-flex min-h-11 items-center gap-2 rounded-md font-medium underline-offset-[6px] outline-none hover:underline hover:decoration-2 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
        className,
      )}
    >
      {children}
    </Link>
  )
}

export function Finish() {
  return (
    <div className="relative xl:mx-[calc(720px-50vw)]">
      <div aria-hidden="true" className="absolute inset-x-0 top-[360px] h-5 bg-[#f3e7d7] max-xl:hidden" />
      <div className="max-xl:pt-4 xl:contents">
        <Town />
      </div>
      <div className="bg-[#f3e7d7] pt-10">
        <SignInCard />
        <footer className="border-navy/10 relative mx-auto mt-10 flex max-w-[1440px] flex-col items-center gap-4 border-t px-5 py-8 text-center md:flex-row md:justify-between md:border-t-0 md:px-10 md:text-left xl:mt-4 xl:px-[120px]">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 md:justify-start">
            <img src={logoNavy} alt="AsikaGo" className="h-6 w-auto md:h-7" />
            <span className={cn('text-sm md:text-[15px]', INK2)}>© 2026 AsikaGo</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[15px] md:gap-x-8 md:text-base">
            <FooterLink to="/#how-it-works">How it works</FooterLink>
            <FooterLink to="/#faq" className="text-brand font-semibold">
              <span className="ring-gold size-[26px] overflow-hidden rounded-full bg-[#e3e8fb] ring-2">
                <Piko board="face" still className="size-full" />
              </span>
              Ask Piko
            </FooterLink>
            <FooterLink to="/sign-in">Sign in</FooterLink>
          </nav>
        </footer>
      </div>
    </div>
  )
}
