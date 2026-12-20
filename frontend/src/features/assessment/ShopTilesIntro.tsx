import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MessageSquareText } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Piko } from '@/components/piko/Piko'
import { useStrings } from '@/lib/language'
import { PAGE_FADE, SMOOTH_SPRING } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { assessmentStrings } from './assessmentStrings'
import { SHOP_TILES, type ShopTile } from './shopTiles'

// Vite turns each preset SVG into a URL, keyed by file name (D41).
const LOGO_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('@/assets/logo-presets/*.svg', { eager: true, query: '?url', import: 'default' }))
    .map(([path, url]) => [path.split('/').pop()!.replace('.svg', ''), url]),
)

type Props = {
  onConfirm: (tile: ShopTile) => void
  onDifferent: () => void
}

export function ShopTilesIntro({ onConfirm, onDifferent }: Props) {
  const s = useStrings(assessmentStrings)
  const reduced = useReducedMotion()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const selectedTile = SHOP_TILES.find((tile) => tile.id === selectedId) ?? null

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  return (
    <div
      id="assessment-card"
      className={cn(
        'mx-auto w-full max-w-[540px] px-4 pt-5 sm:pt-8',
        selectedTile ? 'pb-52' : 'pb-10',
      )}
    >
      <div className="flex items-center gap-3">
        <span className="bg-cream-deep flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
          <Piko board="face" className="size-11" />
        </span>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-navy text-[clamp(22px,6vw,26px)] leading-tight font-extrabold tracking-tight outline-none"
        >
          {s.introTitle}
        </h1>
      </div>
      <p className="text-muted-foreground mt-2 text-[15px] leading-snug">
        {s.introSubtitle}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {SHOP_TILES.map((tile, i) => {
          const picked = tile.id === selectedId
          const logoUrl = LOGO_URLS[tile.logoPreset]
          return (
            <motion.button
              key={tile.id}
              type="button"
              aria-pressed={picked}
              onClick={() => setSelectedId((curr) => (curr === tile.id ? null : tile.id))}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reduced ? PAGE_FADE : { duration: 0.22, delay: i * 0.04, ease: 'easeOut' }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              className={cn(
                'relative flex w-full cursor-pointer flex-col items-center overflow-hidden rounded-[20px] bg-white text-center outline-none transition-colors focus-visible:ring-3 focus-visible:ring-brand/40',
                picked
                  ? 'border-2 border-brand px-[11px] pt-[19px] pb-[17px] shadow-[0_4px_14px_rgba(35,64,213,0.10)]'
                  : 'border border-navy/[0.08] px-3 pt-5 pb-[18px] shadow-[0_2px_10px_rgba(20,33,91,0.06)] hover:border-navy/20',
              )}
            >
              {picked && <span aria-hidden="true" className="bg-brand/5 pointer-events-none absolute inset-0" />}
              <span
                className={cn(
                  'bg-brand relative flex size-16 items-center justify-center rounded-full',
                  picked && 'ring-gold ring-4',
                )}
              >
                {logoUrl && <img src={logoUrl} alt="" className="size-10" />}
              </span>
              <span
                className={cn(
                  'relative mt-3 text-[15px] leading-snug font-semibold',
                  picked ? 'text-brand' : 'text-navy',
                )}
              >
                {tile.name}
              </span>
              <span className="text-muted-foreground relative mt-0.5 text-xs">
                {tile.tileCategory}
              </span>
            </motion.button>
          )
        })}
      </div>

      <div className="mt-6 flex flex-col items-center">
        <button
          type="button"
          onClick={onDifferent}
          className="text-brand border-brand/30 hover:border-brand hover:bg-brand/5 focus-visible:ring-brand/40 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border bg-white px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors focus-visible:ring-3 focus-visible:outline-none"
        >
          <MessageSquareText className="size-4 shrink-0" aria-hidden="true" />
          {s.differentBusiness}
        </button>
        <p className="text-muted-foreground mt-3 text-center text-xs">
          {s.aboutOneMinutePasig}
        </p>
      </div>

      <AnimatePresence>
        {selectedTile && (
          <motion.div
            key="shop-tile-sheet"
            role="region"
            aria-label={s.selectedBusinessRegion}
            initial={reduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
            transition={reduced ? PAGE_FADE : SMOOTH_SPRING}
            className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[560px] rounded-t-[24px] bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(20,33,91,0.12)]"
          >
            <p className="text-navy text-[19px] leading-snug font-bold">
              {selectedTile.name}
            </p>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {selectedTile.category} · {selectedTile.businessType}
            </p>
            <button
              type="button"
              onClick={() => onConfirm(selectedTile)}
              className="bg-brand hover:bg-brand-dark focus-visible:ring-brand/40 mt-4 inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold text-white transition-colors focus-visible:ring-3 focus-visible:outline-none"
            >
              {s.confirmBusiness}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
