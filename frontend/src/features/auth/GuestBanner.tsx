import { useLocation } from 'react-router'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { GoogleButton } from '@/components/GoogleButton'
import { useAuth } from '@/app/AuthProvider'
import { useLinkGoogle } from '@/features/auth/useLinkGoogle'
import { shellStrings } from '@/app/shellStrings'
import { useStrings } from '@/lib/language'

// Shown to guests wherever they can save progress (D20). Linking returns them to this page.
export function GuestBanner() {
  const { user } = useAuth()
  const s = useStrings(shellStrings)
  const { pathname } = useLocation()
  const { link, pending, error } = useLinkGoogle(pathname)

  if (!user?.is_anonymous) return null

  return (
    <div className="flex flex-col gap-2">
      {/* One line at 360 px: the border hugs the button, so the banner is never taller than it. */}
      <div className="border-brand/30 bg-brand/5 flex items-center justify-between gap-2 rounded-full border pl-3 md:gap-3 md:pl-4">
        <p className="text-navy min-w-0 truncate text-xs leading-tight font-semibold md:text-sm">
          <span className="md:hidden">{s.bannerShort}</span>
          <span className="hidden md:inline">{s.bannerLong}</span>
        </p>
        <GoogleButton
          className="w-auto shrink-0 gap-2 px-3 text-xs whitespace-nowrap md:gap-3 md:px-4 md:text-sm"
          onClick={() => void link()}
          disabled={pending}
        >
          {s.saveWithGoogle}
        </GoogleButton>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
