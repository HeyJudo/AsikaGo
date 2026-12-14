import { BriefcaseBusiness, Expand, FolderClosed, MapPin, PenLine, ShoppingBag, Store } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'
import { Dialog } from 'radix-ui'
import { Link } from 'react-router'
import type { BusinessProfile } from '@/lib/queries'

function CategoryEmblem({ category }: { category: string }) {
  const Icon = category === 'Retail' ? ShoppingBag : category === 'Services' ? BriefcaseBusiness : Store
  return (
    <div aria-hidden="true" className="grid aspect-square place-items-center rounded-full border border-white/45 bg-white/10 p-[6%]">
      <div className="grid size-full place-items-center rounded-full border-2 border-dotted border-white/55">
        {category === 'Food and Beverage' ? (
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

function BusinessCard({ profile, expanded = false }: { profile: BusinessProfile; expanded?: boolean }) {
  const { businessName, businessType, categoryName, cityName } = profile

  return (
    <div className={`from-brand-dark to-brand grid items-center gap-2 rounded-[5cqw] bg-linear-to-br px-[6%] pt-[8%] text-white shadow-[0_6px_14px_#14215b40] ${expanded
      ? 'grid-cols-[1fr_26%] pb-[8%]'
      : 'grid-cols-[1fr_32%] pb-[max(18%,4rem)]'}`}>
      <div className="min-w-0 wrap-anywhere">
        <h2 className="text-[clamp(1.5rem,8.6cqw,3.25rem)] leading-[1.15] font-bold tracking-tight">
          {businessName?.trim() || `Your ${categoryName.toLowerCase()} business`}
        </h2>
        <p className="mt-2 text-[clamp(0.8125rem,3.6cqw,1.25rem)] font-semibold">{categoryName}</p>
        <p className="mt-1 text-xs @md:text-base">{businessType}</p>
        <p className="mt-[5cqw] flex items-center gap-1 text-sm font-medium @md:text-base">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />{cityName}
        </p>
      </div>
      <CategoryEmblem category={categoryName} />
    </div>
  )
}

export function BusinessFolder({ profile }: { profile: BusinessProfile }) {
  const reduced = useReducedMotion()
  const id = useId()
  const layoutId = reduced ? undefined : id
  // Controlled so the sleeve card re-renders on open and close. Motion needs that render to snapshot the shared card.
  const [open, setOpen] = useState(false)
  // Opening pulls the card up out of the sleeve first, then the dialog takes it. Closing reverses: back above the sleeve, then down in.
  const [raised, setRaised] = useState(false)
  const onOpenChange = (next: boolean) => {
    if (!next) setOpen(false)
    else if (reduced) setOpen(true)
    else setRaised(true)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {/* z-10 keeps the card above the progress panel while it flies back from the dialog. */}
      <section aria-label="Business profile" className="@container relative isolate z-10 mx-auto w-full max-w-[38rem] pt-[clamp(1.375rem,4cqw,2rem)]">
        <div aria-hidden="true" className="bg-gold absolute top-0 left-0 -z-10 h-16 w-2/5 rounded-tl-2xl rounded-tr-[2rem]" />
        <div aria-hidden="true" className="bg-gold absolute inset-x-0 top-7 bottom-0 -z-10 rounded-[1.4rem] rounded-tl-none shadow-[0_12px_24px_#75410020]" />

        <Dialog.Trigger aria-label="View business card" className="peer absolute inset-0 z-10 cursor-zoom-in rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand" />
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
            <Expand className="size-4 shrink-0" /> View card
          </span>
          <Link to="/assessment" className="bg-cream relative z-20 flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold hover:bg-white @md:px-5 @md:text-sm">
            <PenLine className="size-4" aria-hidden="true" /> Edit details
          </Link>
        </div>
      </section>

      <Dialog.Portal>
        <Dialog.Overlay className="bg-navy/55 fixed inset-0 z-40 grid place-items-center overflow-y-auto p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in">
          <Dialog.Content aria-describedby={undefined} className="@container w-full max-w-[44rem] outline-none">
            <Dialog.Title className="sr-only">Business card</Dialog.Title>
            <motion.div layoutId={layoutId} transition={cardSpring}>
              <BusinessCard profile={profile} expanded />
            </motion.div>
            <div className="mt-5 flex justify-center">
              <Dialog.Close className="bg-cream text-navy inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold hover:bg-white">
                <FolderClosed className="size-4" aria-hidden="true" /> Return to folder
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
