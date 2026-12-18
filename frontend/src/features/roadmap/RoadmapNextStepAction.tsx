import { useId } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { StatusIcon } from '@/components/StatusIcon'
import {
  resolveNextStepAction,
  type RoadmapStepSummary,
} from '@/features/roadmap/nextStepAction'

export function RoadmapNextStepAction({
  steps,
  nextStepNumber,
}: {
  steps: readonly RoadmapStepSummary[]
  nextStepNumber: number | string | null | undefined
}) {
  const stepLabelId = useId()
  const action = resolveNextStepAction(steps, nextStepNumber)

  if (!action) {
    return null
  }

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col items-start gap-1 sm:w-auto">
      <span
        id={stepLabelId}
        className="text-muted-foreground text-xs leading-tight font-semibold"
      >
        {action.stepLabel}
      </span>
      <Button
        asChild
        className="bg-brand hover:bg-brand-dark h-auto min-h-11 w-full max-w-full shrink gap-2 rounded-full px-5 py-2.5 text-left text-sm leading-snug font-semibold whitespace-normal text-white sm:w-auto sm:px-6"
      >
        <Link to={action.to} aria-describedby={stepLabelId}>
          <span className="min-w-0 wrap-anywhere">{action.actionLabel}</span>
          <StatusIcon kind="next" className="size-4 shrink-0" />
        </Link>
      </Button>
    </div>
  )
}
