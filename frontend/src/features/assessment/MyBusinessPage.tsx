import { Navigate } from 'react-router'
import { motion, type Variants } from 'motion/react'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { BusinessFolder } from './BusinessFolder'
import { FullPageError, FullPageLoader } from '@/components/PageStates'
import { GoogleButton } from '@/components/GoogleButton'
import { useAuth } from '@/app/AuthProvider'
import { type BusinessProfile, type RoadmapResponse, useBusinessProfile, useRoadmap } from '@/lib/queries'
import { MyBusinessRouteProgress } from './MyBusinessRouteProgress'
import { useLinkGoogle } from '@/features/auth/useLinkGoogle'
import { AskChat } from '@/features/assistant/AskChat'
import { useStrings } from '@/lib/language'
import { myBusinessStrings } from './myBusinessStrings'

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } }
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

function GuestBanner() {
  const { link, pending, error } = useLinkGoogle('/my-business')
  const s = useStrings(myBusinessStrings)

  return (
    <motion.div
      variants={item}
      className="border-brand/30 bg-brand/5 flex flex-col gap-4 rounded-xl border p-4 md:flex-row md:items-center md:justify-between md:p-5"
    >
      <div>
        <p className="text-navy font-semibold">{s.keepTitle}</p>
        <p className="text-muted-foreground text-sm">{s.keepBody}</p>
      </div>
      <div className="flex w-full flex-col gap-2 md:w-72 md:shrink-0">
        <GoogleButton onClick={() => void link()} disabled={pending}>{s.continueGoogle}</GoogleButton>
        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </motion.div>
  )
}

function deriveRegistrationStatus(
  roadmap: RoadmapResponse | null | undefined,
  isPending: boolean,
  startingStatus: BusinessProfile['registrationStatus'],
  s: (typeof myBusinessStrings)['en'],
): string {
  if (roadmap && roadmap.steps.length > 0) {
    const hasProgress =
      Number(roadmap.completedSteps) > 0 ||
      roadmap.steps.some((step) => step.status === 'InProgress' || Number(step.preparedCount) > 0)
    if (hasProgress) return s.inProgress
  }
  if (isPending && roadmap === undefined) return s.progress
  return startingStatus === 'Started' ? s.inProgress : s.notStarted
}

export function MyBusinessPage() {
  const { user } = useAuth()
  const { data, isPending, isError, refetch } = useBusinessProfile()
  const roadmap = useRoadmap()
  const s = useStrings(myBusinessStrings)

  if (isPending) return <FullPageLoader />
  if (isError) return <FullPageError onRetry={() => void refetch()} />
  if (!data) return <Navigate to="/assessment" replace />

  const fullName = String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '').trim()
  const firstName = fullName.split(/\s+/)[0] || s.guest
  const status = deriveRegistrationStatus(roadmap.data, roadmap.isPending, data.registrationStatus, s)

  return (
    <AskChat inlineTrigger className="bg-cream text-navy min-h-[calc(100svh-4rem)] px-4 py-6 md:min-h-[calc(100svh-5rem)] md:px-8 md:py-12">
      <motion.div variants={list} initial="hidden" animate="show" className="@container mx-auto flex w-full max-w-[1120px] flex-col gap-6">
        <motion.div variants={item}>
          <h1 className="text-muted-foreground text-xs font-bold tracking-[0.16em] uppercase">{s.title}</h1>
          <p className="mt-1 text-[clamp(1.4rem,6.5cqw,2.75rem)] leading-tight font-bold tracking-tight wrap-anywhere">
            {s.greeting(firstName)}
          </p>
        </motion.div>
        {user?.is_anonymous && <GuestBanner />}
        <div className="grid items-center gap-6 @min-[54rem]:grid-cols-[1.25fr_1fr] @min-[54rem]:gap-[5cqw]">
          <BusinessFolder profile={data} owner={user?.is_anonymous ? undefined : fullName || undefined} />
          <MyBusinessRouteProgress
            status={status}
            roadmap={roadmap.data}
            isPending={roadmap.isPending}
            isError={roadmap.isError}
            isFetching={roadmap.isFetching}
            onRetry={() => void roadmap.refetch()}
          />
        </div>
      </motion.div>
    </AskChat>
  )
}
