import { useId } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ClipboardList, PartyPopper } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useStrings } from '@/lib/language'
import type { RoadmapResponse } from '@/lib/queries'
import barangay from '@/features/auth/landing/art/stop-barangay.svg'
import bir from '@/features/auth/landing/art/stop-bir.svg'
import cityHall from '@/features/auth/landing/art/stop-cityhall.svg'
import dti from '@/features/auth/landing/art/stop-dti.svg'
import { resolveNextStepAction } from './nextStepAction'
import { roadmapStrings } from './roadmapStrings'

const MotionLink = motion.create(Link)

function agencyBadge(agency = '') {
  if (/\bDTI\b|Department of Trade and Industry/i.test(agency)) return dti
  if (/\bBIR\b|Bureau of Internal Revenue/i.test(agency)) return bir
  if (/\bBarangay\b/i.test(agency)) return barangay
  return cityHall
}

function count(value: number | string | undefined) {
  return value == null || String(value).trim() === '' ? NaN : Number(value)
}

export function RoadmapNextStepAction({
  steps,
  nextStepNumber,
}: Pick<RoadmapResponse, 'steps' | 'nextStepNumber'>) {
  const s = useStrings(roadmapStrings)
  const reduced = useReducedMotion()
  const titleId = useId()
  const action = resolveNextStepAction(steps, nextStepNumber, s)
  const step = steps.find((item) => Number(item.number) === action?.stepNumber)
  const total = count(step?.requirementCount)
  const ready = count(step?.preparedCount)
  const showCount = Number.isFinite(total) && total > 0 && Number.isFinite(ready) && ready >= 0

  return (
    <div className="bg-cream border-navy/8 flex flex-col gap-4 border-t p-5 md:flex-row md:items-center md:p-6">
      <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
        {action && (
          <img src={agencyBadge(step?.agency)} alt="" className="size-[52px] shrink-0 rounded-full bg-white md:size-15" />
        )}
        {nextStepNumber == null && (
          <span className="bg-gold grid size-10 shrink-0 place-items-center rounded-full">
            <PartyPopper className="text-navy size-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          {action && (
            <h2 id={titleId} className="text-navy text-lg leading-tight font-bold wrap-anywhere md:text-[21px]">
              {action.title}
            </h2>
          )}
          {nextStepNumber == null && (
            <div role="status">
              <p className="text-navy font-semibold">{s.complete}</p>
              <p className="text-muted-foreground mt-1 text-sm">{s.note}</p>
            </div>
          )}
          <div className="mt-2 flex flex-col items-start gap-x-4 gap-y-1 text-sm md:flex-row md:flex-wrap md:items-center">
            {action && (
              <p className="text-muted-foreground">
                {action.stepLabel}{showCount && ` · ${s.left(Math.max(0, total - ready))}`}
              </p>
            )}
            <Link to="/roadmap/documents" className="text-brand inline-flex min-h-6 items-center gap-1.5 font-semibold hover:underline">
              <ClipboardList className="size-4 shrink-0" aria-hidden="true" />
              {s.documents}
            </Link>
          </div>
        </div>
      </div>
      {action && (
        <MotionLink
          to={action.to}
          aria-describedby={titleId}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          className="bg-brand hover:bg-brand-dark inline-flex min-h-13 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {action.actionLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </MotionLink>
      )}
    </div>
  )
}
