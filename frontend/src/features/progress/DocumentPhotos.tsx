import { useRef, useState, type KeyboardEvent } from 'react'
import { useLocation } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Camera,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Info,
  Lock,
  RotateCw,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useAuth } from '@/app/AuthProvider'
import { GoogleButton } from '@/components/GoogleButton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useLinkGoogle } from '@/features/auth/useLinkGoogle'
import {
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
  PHOTO_TYPES,
  checkPhoto,
  deletePhoto,
  shrinkPhoto,
  uploadMessage,
  uploadPhoto,
  type Photo,
  type PhotoMessage,
} from '@/features/progress/photos'
import { documentStrings } from '@/features/progress/strings'
import { useStrings } from '@/lib/language'
import type { Requirement } from '@/lib/queries'

const FIX_LINES = {
  type: 'We can only save JPG, PNG, or WebP photos. Choose another photo.',
  size: 'This photo is too big. Choose one 5 MB or smaller.',
}

// Photo strip under a document row (US-010-UI-01). Lives outside the row's <label>, so it never ticks the box (D17).
export function DocumentPhotos({ requirement, queryKey }: { requirement: Requirement; queryKey: readonly unknown[] }) {
  const { user } = useAuth()
  const s = useStrings(documentStrings)
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [upload, setUpload] = useState<{ preview: string; percent: number } | null>(null)
  const [message, setMessage] = useState<PhotoMessage | null>(null)
  const [retryBlob, setRetryBlob] = useState<Blob | null>(null)
  const [status, setStatus] = useState('')
  const [deleted, setDeleted] = useState<string[]>([])
  const [refetchedOnce, setRefetchedOnce] = useState(false)
  const [broken, setBroken] = useState<string[]>([])
  const [viewing, setViewing] = useState<number | null>(null)

  const name = requirement.name
  const isGuest = Boolean(user?.is_anonymous)
  const photos = (requirement.photos ?? []).filter((photo) => !deleted.includes(photo.id))
  const refresh = () => queryClient.invalidateQueries({ queryKey })

  async function send(blob: Blob, preview: string) {
    setMessage(null)
    setStatus('Uploading photo…')
    setUpload({ preview, percent: 0 })
    try {
      await uploadPhoto(requirement.id, blob, (percent) => setUpload({ preview, percent }))
      await refresh()
      setRetryBlob(null)
      setStatus('Photo saved.')
    } catch (err) {
      const next = uploadMessage(err)
      setMessage(next)
      setRetryBlob(next === 'failed' ? blob : null)
      setStatus('')
      if (next === null) void refresh()
    } finally {
      setUpload(null)
      URL.revokeObjectURL(preview)
    }
  }

  async function onPick(file: File | undefined) {
    if (!file) return
    setMessage(null)
    if (checkPhoto(file) === 'type') return setMessage('type')
    const preview = URL.createObjectURL(file)
    setUpload({ preview, percent: 0 })
    const blob = await shrinkPhoto(file)
    if (blob.size > MAX_PHOTO_BYTES) {
      setUpload(null)
      URL.revokeObjectURL(preview)
      return setMessage('size')
    }
    await send(blob, preview)
  }

  function onAdd() {
    if (upload) return
    if (user?.is_anonymous) return setMessage((current) => (current === 'guest' ? null : 'guest'))
    inputRef.current?.click()
  }

  function onImageError(id: string) {
    // Signed URLs expire after 10 minutes: refetch once for fresh ones, then show the retry tile.
    if (!refetchedOnce) {
      setRefetchedOnce(true)
      void refresh()
    } else {
      setBroken((ids) => (ids.includes(id) ? ids : [...ids, id]))
    }
  }

  function onDeleted(id: string, index: number) {
    setDeleted((ids) => [...ids, id])
    setStatus('Photo deleted.')
    setViewing(photos.length > 1 ? Math.min(index, photos.length - 2) : null)
    void refresh()
  }

  const total = photos.length

  return (
    <div className="flex flex-col gap-2">
      {(total > 0 || upload) && (
        <ul className="flex flex-wrap gap-2" aria-label={`Photos of ${name}`}>
          {photos.map((photo, i) => (
            <li key={photo.id}>
              {broken.includes(photo.id) ? (
                <button
                  type="button"
                  aria-label={`Photo ${i + 1} of ${total} didn't load, ${name}. Try again`}
                  onClick={() => {
                    setBroken((ids) => ids.filter((id) => id !== photo.id))
                    void refresh()
                  }}
                  className="border-cream-deep bg-cream text-muted-foreground grid size-14 cursor-pointer place-items-center content-center gap-0.5 rounded-xl border border-dashed text-center text-[10px] leading-tight font-semibold"
                >
                  <ImageOff className="size-4.5" aria-hidden="true" />
                  Tap to retry
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Open photo ${i + 1} of ${total}, ${name}`}
                  onClick={() => setViewing(i)}
                  className="border-cream-deep bg-cream focus-visible:ring-brand block size-14 cursor-zoom-in overflow-hidden rounded-xl border focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <img src={photo.url} alt="" onError={() => onImageError(photo.id)} className="size-full object-cover" />
                </button>
              )}
            </li>
          ))}
          {upload && <UploadingTile preview={upload.preview} percent={upload.percent} name={name} />}
        </ul>
      )}

      {total >= MAX_PHOTOS ? (
        <p className="text-muted-foreground flex items-start gap-2 text-[13px] leading-snug">
          <Info className="mt-px size-4 shrink-0" aria-hidden="true" />
          <span>5 photos added. That's the most for one document. Delete one to add another.</span>
        </p>
      ) : (
        <button
          type="button"
          onClick={onAdd}
          aria-disabled={upload ? true : undefined}
          className="border-brand/40 text-brand hover:bg-brand/5 focus-visible:ring-brand inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-full border bg-white px-4 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          {isGuest ? (
            <Lock className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <Camera className="size-4.5" aria-hidden="true" />
          )}
          {isGuest ? s.signInToAddPhoto : upload ? 'Uploading…' : 'Add photo'}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_TYPES}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void onPick(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      {(message === 'type' || message === 'size') && (
        <p role="alert" className="border-gold/70 bg-gold/18 text-navy flex items-start gap-2 rounded-xl border px-3 py-2 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{FIX_LINES[message]}</span>
        </p>
      )}
      {message === 'failed' && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>
            We couldn't save this photo. Check your connection and try again.
            {retryBlob && (
              <button
                type="button"
                onClick={() => void send(retryBlob, URL.createObjectURL(retryBlob))}
                className="text-destructive mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold underline underline-offset-2"
              >
                <RotateCw className="size-4" aria-hidden="true" />
                Try again
              </button>
            )}
          </AlertDescription>
        </Alert>
      )}
      {message === 'guest' && <GuestPhotoNote />}
      <p className="sr-only" role="status">{status}</p>

      {viewing !== null && total > 0 && (
        <PhotoViewer
          name={name}
          photos={photos}
          index={Math.min(viewing, total - 1)}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  )
}

function UploadingTile({ preview, percent, name }: { preview: string; percent: number; name: string }) {
  return (
    <li>
      <span
        role="progressbar"
        aria-label={`Uploading photo for ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="border-cream-deep bg-cream relative block size-14 overflow-hidden rounded-xl border"
      >
        <img src={preview} alt="" className="size-full object-cover opacity-45" />
        <span className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden="true">
            <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(20,33,91,.15)" strokeWidth="4" />
            <circle
              cx="20" cy="20" r="16" fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round"
              strokeDasharray={`${(percent / 100) * 100.5} 100.5`}
            />
          </svg>
          <b className="text-navy absolute text-[11px]">{percent}%</b>
        </span>
      </span>
    </li>
  )
}

function GuestPhotoNote() {
  const { pathname } = useLocation()
  const { link, pending, error } = useLinkGoogle(pathname)
  return (
    <div role="status" className="border-brand/30 bg-brand/5 flex flex-col gap-2 rounded-xl border p-3">
      <p className="text-navy flex items-center gap-2 text-sm font-semibold">
        <Lock className="size-4 shrink-0" aria-hidden="true" />
        Sign in with Google to save photos.
      </p>
      <GoogleButton className="w-auto self-start" onClick={() => void link()} disabled={pending}>
        Save with Google
      </GoogleButton>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  )
}

function PhotoViewer({
  name,
  photos,
  index,
  onIndex,
  onClose,
  onDeleted,
}: {
  name: string
  photos: Photo[]
  index: number
  onIndex: (index: number) => void
  onClose: () => void
  onDeleted: (id: string, index: number) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const total = photos.length
  const photo = photos[index]
  const go = (step: number) => {
    setDeleteFailed(false)
    onIndex((index + step + total) % total)
  }

  async function remove() {
    setDeleting(true)
    setDeleteFailed(false)
    try {
      await deletePhoto(photo.id)
      onDeleted(photo.id, index)
    } catch {
      setDeleteFailed(true)
    } finally {
      setDeleting(false)
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (total < 2 || confirming) return
    if (event.key === 'ArrowLeft') go(-1)
    if (event.key === 'ArrowRight') go(1)
  }

  const roundButton = 'focus-visible:ring-white inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:outline-none'

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent
        onKeyDown={onKeyDown}
        overlayClassName="bg-[#0d1640] md:bg-navy/60"
        className="inset-0 flex flex-col bg-[#0d1640] text-white md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(90vh,820px)] md:w-[760px] md:max-w-[calc(100vw-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:overflow-hidden md:rounded-[20px] md:shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <DialogTitle className="text-base leading-snug font-semibold break-words">{name}</DialogTitle>
            <DialogDescription className="text-sm text-white/70">Photo {index + 1} of {total}</DialogDescription>
          </div>
          <DialogClose aria-label="Close photo" className={roundButton}>
            <X className="size-5" aria-hidden="true" />
          </DialogClose>
        </div>

        <div className="relative min-h-0 flex-1">
          {/* Absolute fill so a tall photo is scaled into the space instead of stretching the dialog. */}
          <img
            src={photo.url}
            alt={`Photo ${index + 1} of ${total} of ${name}`}
            className="absolute inset-0 size-full object-contain px-4"
          />
          {total > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={`${roundButton} absolute top-1/2 left-2 -translate-y-1/2`}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => go(1)} className={`${roundButton} absolute top-1/2 right-2 -translate-y-1/2`}>
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-3 p-4">
          {deleteFailed ? (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>We couldn't delete this photo. Check your connection and try again.</AlertDescription>
            </Alert>
          ) : (
            <p className="text-sm text-white/70">Only you can see your photos.</p>
          )}
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={deleting}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 self-start rounded-full border border-white/40 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {deleting ? 'Deleting…' : 'Delete photo'}
          </button>
        </div>

        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent>
            <AlertDialogTitle className="text-lg font-bold">Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground mt-1 text-sm">
              You can't undo this. Your checkmark won't change.
            </AlertDialogDescription>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <AlertDialogCancel className="border-border text-navy inline-flex min-h-11 cursor-pointer items-center rounded-full border bg-white px-4 text-sm font-semibold">
                Keep photo
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => void remove()}
                className="bg-destructive inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold text-white"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete photo
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}
