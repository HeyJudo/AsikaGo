import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { Building2, ChevronDown, Clock, ExternalLink, Globe, Mail, Map as MapIcon, MapPin, Phone, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FoldPanel } from '@/components/Motion'
import type { StepDetail } from '@/lib/queries'
import { useStrings } from '@/lib/language'
import { cn } from '@/lib/utils'
import { whereToGoStrings } from './whereToGoStrings'

type Office = StepDetail['offices'][number]

// True when the step has offices and every one is online, so there is no office to finish at (S7-UX-14).
export function isOnlineOnly(offices: Office[]) {
  return offices.length > 0 && offices.every((o) => o.access === 'Online')
}

type MapProps = { name: string; address: string; mapsUrl: string }

// Keyless Google Maps embed (no API key needed, checked for US-015-FE-01).
// Adds the city when the address lacks it ("3rd Floor, Mutya ng Pasig Mega Market"), so the pin lands in Pasig.
export function mapEmbedUrl(address: string) {
  const query = /pasig city/i.test(address) ? address : `${address}, Pasig City`
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`
}

export function MapFrame({ name, address, mapsUrl }: MapProps) {
  const s = useStrings(whereToGoStrings)
  return (
    <>
      <iframe title={s.mapOf(name)} src={mapEmbedUrl(address)} className="size-full border-0" />
      {/* Tapping the map opens the maps app. Hidden from screen readers: "Open in Google Maps" below does the same. */}
      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-hidden="true" tabIndex={-1} className="absolute inset-0" />
    </>
  )
}

// Loads the map only on the first tap, so step detail stays light on mobile data. Hiding keeps it loaded.
function OfficeMap(props: MapProps) {
  const [shown, setShown] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const id = useId()
  const s = useStrings(whereToGoStrings)
  return (
    <div className="py-1">
      <Button
        type="button"
        variant="ghost"
        className="text-brand hover:bg-brand/5 hover:text-brand min-h-11 rounded-full px-3 font-semibold"
        aria-expanded={shown}
        aria-controls={id}
        onClick={() => {
          setShown((s) => !s)
          setLoaded(true)
        }}
      >
        <MapIcon className="size-4" aria-hidden="true" />
        {shown ? s.hideMap : s.showMap}
      </Button>
      <FoldPanel id={id} open={shown}>
        <div className="bg-cream-deep relative mt-2 h-44 overflow-hidden rounded-xl">
          {loaded && <MapFrame {...props} />}
        </div>
      </FoldPanel>
    </div>
  )
}

function hasMap(office: Office): office is Office & { address: string; mapsUrl: string } {
  return office.access === 'InPerson' && !!office.address && !!office.mapsUrl
}

function phoneHref(phone: string) {
  const [number, extension] = phone.split(/\s+local\s+/i)
  const digits = number.replace(/\D/g, '')
  const international = number.trim().startsWith('+') || /^63\d{9,10}$/.test(digits)
  return `tel:${international ? '+' : ''}${digits}${extension ? `,${extension.replace(/\D/g, '')}` : ''}`
}

function OfficeContact({ office }: { office: Office }) {
  const [open, setOpen] = useState(false)
  const s = useStrings(whereToGoStrings)
  const id = useId()
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="text-brand hover:bg-brand/5 focus-visible:ring-brand/50 flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-full px-3 font-semibold outline-none focus-visible:ring-3"
      >
        <Phone className="size-4" aria-hidden="true" />
        {s.contact}
        <ChevronDown className={cn('size-4 transition-transform duration-300 motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <FoldPanel id={id} open={open}>
        <div className="flex flex-col px-3 py-1">
          {office.phone?.split(';').map((phone) => phone.trim()).filter(Boolean).map((phone, phoneIndex) => (
            <a key={phoneIndex} href={phoneHref(phone)} className="text-brand flex min-h-11 items-center gap-2 rounded-md py-2 underline underline-offset-2">
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{phone}</span>
            </a>
          ))}
          {office.email && (
            <a href={`mailto:${office.email}`} className="text-brand flex min-h-11 items-center gap-2 rounded-md py-2 underline underline-offset-2">
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{office.email.split('@')[0]}@<wbr />{office.email.split('@')[1]}</span>
            </a>
          )}
        </div>
      </FoldPanel>
    </div>
  )
}

function unverifiedNote(office: Office, hasVerifiedFallback: boolean, s: (typeof whereToGoStrings)['en']) {
  if (office.phone || office.email) return s.confirmContact
  if (hasVerifiedFallback) return s.confirmFallback
  return s.confirm
}

function OfficeCard({ office, hasVerifiedFallback = false, ref }: { office: Office; hasVerifiedFallback?: boolean; ref?: Ref<HTMLElement> }) {
  const headingId = useId()
  const s = useStrings(whereToGoStrings)
  const online = office.access === 'Online'
  const Icon = online ? Globe : Building2
  return (
    <article
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      aria-labelledby={headingId}
      className="border-brand/15 focus-visible:ring-brand/50 min-w-0 rounded-2xl border bg-white p-3.5 shadow-sm outline-none focus-visible:ring-3"
    >
      <div className="flex items-start gap-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${online ? 'bg-gold text-navy' : 'bg-brand text-white'}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 id={headingId} className="text-navy break-words font-bold leading-snug">{office.name}</h3>
          <span className="bg-cream-deep text-navy mt-1.5 inline-block rounded-full px-2.5 py-1 text-xs font-bold">
            {online ? s.online : s.inPerson}
          </span>
        </div>
      </div>
      {!office.isVerified && (
        <p role="note" className="border-gold/70 bg-gold/20 text-navy mt-3 flex gap-2 rounded-xl border p-2.5 text-sm font-medium">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{unverifiedNote(office, hasVerifiedFallback, s)}</span>
        </p>
      )}
      <div className="text-navy mt-3 flex flex-col gap-1 text-sm">
        {office.address && (
          <p className="flex gap-2 py-1">
            <MapPin className="text-brand mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{office.address}</span>
          </p>
        )}
        {office.hours && (
          <p className="flex gap-2 py-1">
            <Clock className="text-brand mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{office.hours}</span>
          </p>
        )}
        {hasMap(office) && <OfficeMap name={office.name} address={office.address} mapsUrl={office.mapsUrl} />}
        {(office.phone || office.email) && <OfficeContact office={office} />}
      </div>
      {office.website && (
        <Button asChild variant={online ? 'default' : 'outline'} className={`mt-3 h-auto min-h-11 w-full rounded-full px-3 py-2 whitespace-normal ${online ? 'bg-brand text-white hover:bg-brand-dark' : 'border-brand text-brand hover:bg-brand/5'}`}>
          <a href={office.website} target="_blank" rel="noopener noreferrer">
            <Globe className="size-4" aria-hidden="true" />
            {s.website}
            <span className="sr-only">{s.newTab}</span>
          </a>
        </Button>
      )}
      {office.mapsUrl && (
        <Button asChild variant="outline" className="border-brand text-brand hover:bg-brand/5 mt-3 h-auto min-h-11 w-full rounded-full px-3 py-2 whitespace-normal">
          <a href={office.mapsUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" aria-hidden="true" />
            {s.openMaps}
            <span className="sr-only">{s.newTab}</span>
          </a>
        </Button>
      )}
    </article>
  )
}

export function WhereToGo({ offices, agency }: Pick<StepDetail, 'offices' | 'agency'>) {
  const [showAll, setShowAll] = useState(false)
  const s = useStrings(whereToGoStrings)
  const firstHidden = useRef<HTMLElement>(null)
  // The button folds away on click, so focus moves to the first card it revealed. No scroll: the fold is
  // still 0 px high here, and the card opens where the button was.
  useEffect(() => {
    if (showAll) firstHidden.current?.focus({ preventScroll: true })
  }, [showAll])
  const moreCount = offices.length - 2
  const hasVerifiedFallback = offices.some((office) => office.isVerified && Boolean(office.phone || office.email))
  const grid = cn('grid gap-3', offices.length > 1 && 'md:grid-cols-2')
  return (
    <section className="border-brand/40 rounded-2xl border bg-[#edf0fc] p-4 md:p-6">
      <h2 className="text-navy mb-3 flex items-center gap-2.5 text-lg font-bold">
        <MapPin className="text-brand size-5 shrink-0" aria-hidden="true" />
        {s.whereToGo}
        {offices.length > 1 && (
          <span className="text-brand ml-auto text-sm font-medium">{s.officeCount(offices.length)}</span>
        )}
      </h2>
      {offices.length === 0 ? (
        <div className="flex items-center gap-3">
          <span className="bg-brand grid size-11 shrink-0 place-items-center rounded-full text-white">
            <MapPin className="size-5" aria-hidden="true" />
          </span>
          <p className="text-navy break-words text-lg font-bold leading-snug">{agency}</p>
        </div>
      ) : (
        <>
          <div className={grid}>
            {offices.slice(0, 2).map((office, index) => (
              <OfficeCard key={index} office={office} hasVerifiedFallback={hasVerifiedFallback} />
            ))}
          </div>
          {moreCount > 0 && (
            <>
              {/* The negative margins and the padding leave room for the cards' focus ring and shadow, which the fold clips. */}
              <FoldPanel open={showAll} className="-mx-1">
                <div className={cn(grid, 'px-1 pt-3 pb-1')}>
                  {showAll && offices.slice(2).map((office, index) => (
                    <OfficeCard key={index} office={office} hasVerifiedFallback={hasVerifiedFallback} ref={index === 0 ? firstHidden : undefined} />
                  ))}
                </div>
              </FoldPanel>
              <FoldPanel open={!showAll} className="-mx-1">
                <div className="px-1 pt-3 pb-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="border-brand text-brand hover:bg-brand/5 h-auto min-h-11 w-full rounded-full px-3 py-2 font-semibold"
                    onClick={() => setShowAll(true)}
                  >
                    {s.moreOffices(moreCount)}
                  </Button>
                </div>
              </FoldPanel>
            </>
          )}
        </>
      )}
    </section>
  )
}
