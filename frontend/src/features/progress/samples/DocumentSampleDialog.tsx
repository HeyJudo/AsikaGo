import { X } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { documentStrings } from '@/features/progress/strings'
import { CedulaSample } from '@/features/progress/samples/CedulaSample'
import { DtiCertificateSample } from '@/features/progress/samples/DtiCertificateSample'
import { ValidIdSample } from '@/features/progress/samples/ValidIdSample'
import { type SampleKind, sampleViewFor } from '@/features/progress/samples/documentSamples'
import { useStrings } from '@/lib/language'

function Illustration({ kind, label }: { kind: SampleKind; label: string }) {
  if (kind === 'id') return <ValidIdSample label={label} />
  if (kind === 'dti') return <DtiCertificateSample label={label} />
  if (kind === 'cedula') return <CedulaSample label={label} />
  return null
}

export function DocumentSampleDialog({
  kind,
  name,
  open,
  onOpenChange,
  returnFocusTo,
}: {
  kind: SampleKind
  name: string
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocusTo?: React.RefObject<HTMLElement | null>
}) {
  const s = useStrings(documentStrings)
  const content = s.samples[kind]
  const illustrated = sampleViewFor(kind) === 'illustration'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          returnFocusTo?.current?.focus()
        }}
        className="inset-0 flex flex-col bg-white text-navy md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(90vh,820px)] md:w-[560px] md:max-w-[calc(100vw-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:overflow-hidden md:rounded-[20px] md:shadow-2xl">
        <div className="border-border/70 flex shrink-0 items-start justify-between gap-3 border-b px-4 py-3 md:px-5">
          <div className="min-w-0">
            <DialogTitle className="text-navy text-lg leading-snug font-bold break-words">{name}</DialogTitle>
            <DialogDescription className="text-muted-foreground mt-0.5 text-sm break-words">
              {illustrated ? s.sampleNote : content.intro}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={s.closeDialog}
            className="text-navy hover:bg-brand/10 focus-visible:ring-brand -mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
          >
            <X className="size-5" aria-hidden="true" />
          </DialogClose>
        </div>

        <div tabIndex={0} className="focus-visible:ring-brand min-h-0 flex-1 overflow-y-auto px-4 py-4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none md:px-5">
          {illustrated && (
            <div className="bg-cream rounded-2xl p-3">
              <Illustration kind={kind} label={content.imageLabel ?? name} />
              <p className="text-muted-foreground mt-2 text-center text-xs break-words">{s.numbered}</p>
            </div>
          )}
          {illustrated && <p className="text-muted-foreground mt-3 text-sm break-words">{content.intro}</p>}

          <h3 className="text-navy mt-4 text-base font-bold break-words">{s.whatToCheck}</h3>
          <ol className="mt-2 flex list-none flex-col gap-3">
            {content.checks.map((check, index) => (
              <li key={check.title} className="flex min-w-0 gap-3">
                <span
                  aria-hidden="true"
                  className="bg-gold text-navy mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums"
                >
                  {index + 1}
                </span>
                <p className="min-w-0 text-sm leading-normal break-words">
                  <span className="font-semibold">{check.title}.</span> {check.text}
                </p>
              </li>
            ))}
          </ol>
          {content.note && <p className="text-muted-foreground mt-4 text-xs leading-normal break-words">{content.note}</p>}
        </div>

        <p className="border-border/70 text-muted-foreground shrink-0 border-t px-4 py-3 text-xs leading-normal break-words md:px-5">
          {s.basedOn(content.source)}
        </p>
      </DialogContent>
    </Dialog>
  )
}
