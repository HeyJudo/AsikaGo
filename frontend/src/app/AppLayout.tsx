import { useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ChevronDown, LogOut, MapIcon, Store, UserRound } from 'lucide-react'
import { useAuth } from '@/app/AuthProvider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { GoogleButton } from '@/components/GoogleButton'
import { useLinkGoogle } from '@/features/auth/useLinkGoogle'
import { LanguageSwitch } from '@/lib/language'
import { PAGE_FADE } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import logo from '@/assets/logo-white.png'

const NAV_LINK =
  'hidden min-h-11 items-center rounded-sm px-1 text-sm font-semibold text-white decoration-gold decoration-2 underline-offset-8 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white md:inline-flex'

const MENU_LINKS = [
  { to: '/my-business', label: 'My Business', Icon: Store },
  { to: '/roadmap', label: 'My Roadmap', Icon: MapIcon },
]

function SiteHeader() {
  const { user, loading } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const onSignIn = pathname === '/sign-in'
  const name = user?.email || 'Guest'
  const onBusiness = pathname === '/my-business'
  // A guest's progress is tied to this browser session, so signing out loses it for good (S7-UX-07).
  const [confirmGuestSignOut, setConfirmGuestSignOut] = useState(false)
  const { link, pending, error } = useLinkGoogle(pathname)

  async function signOut() {
    await supabase.auth.signOut()
    queryClient.clear()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-brand px-4 shadow-md md:h-20 md:px-8">
      <Link
        to="/"
        className="flex min-h-11 items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <img src={logo} alt="AsikaGo" className={cn('h-8 w-auto sm:h-9 md:h-12', onBusiness && 'max-sm:h-6')} />
      </Link>

      {!loading &&
        (user ? (
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <LanguageSwitch />
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account menu"
                className="flex min-h-11 min-w-0 items-center gap-2 rounded-full p-0.5 text-white outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white data-[state=open]:bg-white/15 sm:pr-3"
              >
                <span className="bg-gold text-navy flex size-10 shrink-0 items-center justify-center rounded-full">
                  <UserRound className="size-5" aria-hidden="true" />
                </span>
                <span className={cn('min-w-0 max-w-48 truncate text-sm font-semibold', !onBusiness && 'hidden sm:block')}>
                  {onBusiness ? 'Account' : name}
                </span>
                <ChevronDown className="size-4 shrink-0 mr-1 sm:mr-0" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5">
                <DropdownMenuLabel className="text-xs text-muted-foreground wrap-anywhere">
                  {name}
                  {onBusiness && user.created_at && (
                    <span className="mt-1 block">
                      Account created {new Date(user.created_at).toLocaleDateString('en-PH', { dateStyle: 'long' })}
                    </span>
                  )}
                </DropdownMenuLabel>
                {MENU_LINKS.map(({ to, label, Icon }) => {
                  const current = pathname === to
                  return (
                    <DropdownMenuItem
                      key={to}
                      asChild
                      className={cn(
                        'min-h-11 rounded-lg px-3 text-sm',
                        current && 'bg-brand/10 font-semibold text-brand',
                      )}
                    >
                      <Link to={to} aria-current={current ? 'page' : undefined}>
                        <Icon aria-hidden="true" />
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  )
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  className="min-h-11 rounded-lg px-3 text-sm"
                  onSelect={() => (user.is_anonymous ? setConfirmGuestSignOut(true) : void signOut())}
                >
                  <LogOut aria-hidden="true" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <nav className="flex items-center gap-6">
            <Link to="/#how-it-works" className={NAV_LINK}>
              How it Works
            </Link>
            <Link to="/#faq" className={NAV_LINK}>
              FAQ
            </Link>
            <Link
              to="/sign-in"
              className={NAV_LINK}
              aria-current={onSignIn ? 'page' : undefined}
            >
              Sign in
            </Link>
            {!onSignIn && (
              <Link
                to="/sign-in"
                className="bg-gold text-navy inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full px-3 text-xs font-bold sm:px-4 sm:text-sm outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white md:px-6"
              >
                Start My Roadmap
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </nav>
        ))}
      <AlertDialog open={confirmGuestSignOut} onOpenChange={setConfirmGuestSignOut}>
        <AlertDialogContent>
          <AlertDialogTitle className="text-lg font-bold">Sign out as a guest?</AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground mt-1 text-sm">
            Your roadmap and checklist are saved only in this browser. If you sign out now, you can't get them back.
            Save with Google first to keep them.
          </AlertDialogDescription>
          <div className="mt-4 flex flex-col gap-2">
            <GoogleButton onClick={() => void link()} disabled={pending}>
              Save with Google
            </GoogleButton>
            {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
            <AlertDialogAction
              onClick={() => void signOut()}
              className="text-destructive inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold hover:bg-destructive/10"
            >
              Sign out anyway
            </AlertDialogAction>
            <AlertDialogCancel className="text-navy inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold hover:bg-muted">
              Cancel
            </AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  )
}

export function AppLayout() {
  const location = useLocation()
  const reducedMotion = useReducedMotion()
  const { user, loading } = useAuth()
  // The signed-out landing page draws its own nav.
  const landing = location.pathname === '/' && !loading && !user

  return (
    <>
      {!landing && <SiteHeader />}
      <motion.main
        key={location.pathname}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={PAGE_FADE}
      >
        <Outlet />
      </motion.main>
      <ScrollRestoration />
    </>
  )
}
