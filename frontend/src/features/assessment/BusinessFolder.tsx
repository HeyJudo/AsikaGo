import { BriefcaseBusiness, Expand, FolderClosed, MapPin, Palette, PenLine, ShoppingBag, Store } from 'lucide-react'
import { motion, useReducedMotion, useSpring } from 'motion/react'
import { useId, useState, type PointerEvent, type ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import { Link } from 'react-router'
import { type BusinessProfile, useSaveLogo } from '@/lib/queries'
import { presetsFor } from './logoPresets'
import { useStrings } from '@/lib/language'
import { myBusinessStrings } from './myBusinessStrings'

// Vite turns each preset SVG into a URL, keyed by file name (D41).
const LOGO_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('@/assets/logo-presets/*.svg', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.split('/').pop()!.replace('.svg', ''), url]),
)

function CategoryEmblem({ category, logo }: { category: string; logo?: string | null }) {
  const Icon = category === 'Retail' ? ShoppingBag : category === 'Services' ? BriefcaseBusiness : Store
  const logoUrl = logo ? LOGO_URLS[logo] : undefined
  return (
    <div aria-hidden="true" className="grid aspect-square place-items-center rounded-full border border-white/45 bg-white/10 p-[6%]">
      <div className="grid size-full place-items-center rounded-full border-2 border-dotted border-white/55">
        {logoUrl ? (
          <img src={logoUrl} alt="" className="w-4/5" />
        ) : category === 'Food and Beverage' ? (
          <svg viewBox="0 0 100 100" className="w-4/5" fill="none" strokeLinecap="round">
            <path fill="var(--gold)" d="M10 59Q50 66 90 59Q83 86 60 88H40Q17 86 10 59Z" />
            <path d="M9 55Q50 62 91 55M40 92H60" stroke="var(--cream)" strokeWidth="5" />
            <path d="M29 44C39 32 19 30 30 16M50 44C65 28 36 24 52 5M71 44C81 32 61 30 72 16" stroke="var(--cream)" strokeWidth="6" />
            <path d="M7 25V39M1 32H13M90 6V20M84 13H96" stroke="var(--gold)" strokeWidth="4" />
          </svg>
        ) : (
          <Icon className="text-gold size-3/5" strokeWidth={1.6} />
        )}
      </div>
    </div>
  )
}

const cardSpring = { type: 'spring', stiffness: 240, damping: 25 } as const
const riseSpring = { type: 'spring', duration: 0.25, bounce: 0 } as const

const TILT = 12

// Mouse hover or a finger drag tilts the open card. It springs back flat on release (D41).
function TiltCard({ still, children }: { still: boolean; children: ReactNode }) {
  const spring = { stiffness: 260, damping: 26 }
  const rotateX = useSpring(0, spring)
  const rotateY = useSpring(0, spring)
  const move = (e: PointerEvent<HTMLElement>) => {
    followPointer(e)
    if (still || (e.pointerType !== 'mouse' && e.buttons === 0)) return
    const r = e.currentTarget.getBoundingClientRect()
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 2 * TILT)
    rotateX.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * TILT)
  }
  const flat = () => { rotateX.set(0); rotateY.set(0) }
  return (
    <motion.div
      style={{ rotateX, rotateY, transformPerspective: 900, touchAction: still ? 'auto' : 'none' }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }}
      onPointerMove={move}
      onPointerUp={flat}
      onPointerCancel={flat}
      onPointerLeave={flat}
    >
      {children}
    </motion.div>
  )
}

function LogoPicker({ profile }: { profile: BusinessProfile }) {
  const save = useSaveLogo()
  const s = useStrings(myBusinessStrings)
  const current = save.isPending ? save.variables : profile.logoPreset ?? null
  const options = [{ id: null, label: s.categoryArt }, ...presetsFor(profile.categoryName)]
  return (
    <div className="bg-cream text-navy mt-4 rounded-2xl p-4">
      <h3 className="font-bold">{s.chooseLogo}</h3>
      <p className="text-muted-foreground text-sm">{s.logoHint}</p>
      <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
        {options.map(({ id, label }) => (
          <button
            key={id ?? 'category'}
            type="button"
            aria-label={label}
            aria-pressed={current === id}
            disabled={save.isPending}
            onClick={() => save.mutate(id)}
            className="group flex flex-col items-center gap-1 rounded-xl p-1.5 text-xs font-semibold outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-brand aria-pressed:bg-white disabled:opacity-60"
          >
            <span className="from-brand to-brand-dark grid size-14 place-items-center rounded-full bg-linear-to-br ring-gold ring-offset-2 group-aria-pressed:ring-3">
              {id ? <img src={LOGO_URLS[id]} alt="" className="size-10" /> : <CategoryEmblem category={profile.categoryName} />}
            </span>
            {label}
          </button>
        ))}
      </div>
      {save.isError && <p role="alert" className="text-destructive mt-2 text-sm">{s.logoError}</p>}
    </div>
  )
}

// Glare and gold film follow the pointer through CSS variables on the card (see .biz-card in index.css).
function followPointer(e: PointerEvent<HTMLElement>) {
  const card = e.currentTarget.querySelector<HTMLElement>('.biz-card')
  if (!card) return
  const r = card.getBoundingClientRect()
  card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
  card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
}

function BusinessCard({ profile, owner, expanded = false }: { profile: BusinessProfile; owner?: string; expanded?: boolean }) {
  const { businessName, businessType, categoryName, cityName, createdAt } = profile
  const s = useStrings(myBusinessStrings)
  const created = new Date(createdAt)
  const since = Number.isNaN(created.getTime()) ? null : created.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })

  return (
    <div className={`biz-card grid items-center gap-x-2 rounded-[5cqw] px-[6%] pt-[8%] text-white ${expanded
      ? 'grid-cols-[1fr_26%] pb-[6%]'
      : 'grid-cols-[1fr_32%] pb-[max(18%,4rem)]'}`}>
      <span aria-hidden="true" className="biz-layer biz-sweep" />
      <span aria-hidden="true" className="biz-layer biz-edge" />
      <div className="min-w-0 wrap-anywhere">
        <h2 className="text-[clamp(1.5rem,8.6cqw,3.25rem)] leading-[1.15] font-bold tracking-tight">
          {businessName?.trim() || s.unnamed(categoryName)}
        </h2>
        <p className="mt-2 text-[clamp(0.8125rem,3.6cqw,1.25rem)] font-semibold">{categoryName}</p>
        <p className="mt-1 text-xs @md:text-base">{businessType}</p>
        <p className="mt-[5cqw] flex items-center gap-1 text-sm font-medium @md:text-base">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />{cityName}
        </p>
      </div>
      <CategoryEmblem category={categoryName} logo={profile.logoPreset} />
      {expanded && (owner || since) && (
        <dl className="col-span-2 mt-[5%] flex flex-wrap gap-x-[8%] gap-y-2 border-t border-white/20 pt-[4%] text-sm @md:text-base">
          {owner && (
            <div>
              <dt className="text-[0.6875rem] font-semibold tracking-[0.14em] text-white/60 uppercase">{s.owner}</dt>
              <dd className="font-semibold">{owner}</dd>
            </div>
          )}
          {since && (
            <div>
              <dt className="text-[0.6875rem] font-semibold tracking-[0.14em] text-white/60 uppercase">{s.since}</dt>
              <dd className="font-semibold">{since}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}

export function BusinessFolder({ profile, owner }: { profile: BusinessProfile; owner?: string }) {
  const reduced = useReducedMotion()
  const id = useId()
  const s = useStrings(myBusinessStrings)
  const layoutId = reduced ? undefined : id
  // Controlled so the sleeve card re-renders on open and close. Motion needs that render to snapshot the shared card.
  const [open, setOpen] = useState(false)
  // Opening pulls the card up out of the sleeve first, then the dialog takes it. Closing reverses: back above the sleeve, then down in.
  const [raised, setRaised] = useState(false)
  const [picking, setPicking] = useState(false)
  const onOpenChange = (next: boolean) => {
    if (!next) { setOpen(false); setPicking(false) }
    else if (reduced) setOpen(true)
    else setRaised(true)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {/* z-10 keeps the card above the progress panel while it flies back from the dialog. */}
      <section aria-label={s.profileRegion} onPointerMove={followPointer} className="@container relative isolate z-10 mx-auto w-full max-w-[38rem] pt-[clamp(1.375rem,4cqw,2rem)]">
        <div aria-hidden="true" className="bg-gold absolute top-0 left-0 -z-10 h-16 w-2/5 rounded-tl-2xl rounded-tr-[2rem]" />
        <div aria-hidden="true" className="bg-gold absolute inset-x-0 top-7 bottom-0 -z-10 rounded-[1.4rem] rounded-tl-none shadow-[0_12px_24px_#75410020]" />

        <Dialog.Trigger aria-label={s.viewCardLabel} className="peer absolute inset-0 z-10 cursor-zoom-in rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand" />
        <div className="relative mx-[6%] motion-safe:transition-transform motion-safe:duration-300 motion-safe:peer-hover:-translate-y-1.5 motion-safe:peer-focus-visible:-translate-y-1.5">
          <div aria-hidden="true" className="bg-cream absolute inset-x-0 top-2 bottom-0 rotate-2 rounded-2xl shadow-md" />
          <motion.div
            layoutId={layoutId}
            initial={reduced ? false : { y: 24, rotate: 0 }}
            animate={raised ? { y: '-42%', rotate: -1 } : { y: 0, rotate: -3 }}
            transition={raised ? riseSpring : cardSpring}
            onAnimationComplete={() => { if (raised && !open) setOpen(true) }}
            onLayoutAnimationComplete={() => { if (raised && !open) setRaised(false) }}
            className="relative"
          >
            <BusinessCard profile={profile} />
          </motion.div>
        </div>

        <div className="relative -mt-[max(9%,1.75rem)] flex min-h-20 items-center justify-between gap-2 px-[6%] pt-[6%] pb-[4%]">
          <div aria-hidden="true" className="from-cream via-gold to-gold absolute inset-0 rounded-b-[1.4rem] bg-linear-to-b from-[-80%] via-110% shadow-[0_-3px_6px_#14215b14] [clip-path:polygon(0_20%,44%_20%,54%_0,100%_0,100%_100%,0_100%)]" />
          <span aria-hidden="true" className="relative flex items-center gap-2 text-sm font-bold @md:text-xl">
            <Expand className="size-4 shrink-0" /> {s.viewCard}
          </span>
          <Link to="/assessment" className="bg-cream relative z-20 flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold hover:bg-white @md:px-5 @md:text-sm">
            <PenLine className="size-4" aria-hidden="true" /> {s.edit}
          </Link>
        </div>
      </section>

      <Dialog.Portal>
        <Dialog.Overlay className="bg-navy/55 fixed inset-0 z-40 grid place-items-center overflow-y-auto p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in">
          <Dialog.Content aria-describedby={undefined} className="@container w-full max-w-[44rem] outline-none">
            <Dialog.Title className="sr-only">{s.card}</Dialog.Title>
            <motion.div layoutId={layoutId} transition={cardSpring}>
              <TiltCard still={!!reduced}>
                <BusinessCard profile={profile} owner={owner} expanded />
              </TiltCard>
            </motion.div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                aria-expanded={picking}
                onClick={() => setPicking(p => !p)}
                className="bg-gold text-navy inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold hover:brightness-105"
              >
                <Palette className="size-4" aria-hidden="true" /> {picking ? s.doneChoosing : s.chooseLogo}
              </button>
              <Dialog.Close className="bg-cream text-navy inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold hover:bg-white">
                <FolderClosed className="size-4" aria-hidden="true" /> {s.returnFolder}
              </Dialog.Close>
            </div>
            {picking && <LogoPicker profile={profile} />}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
