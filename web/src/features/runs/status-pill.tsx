import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import {
  CheckCircleIcon,
  CircleDashedIcon,
  CircleNotchIcon,
  GitPullRequestIcon,
  XCircleIcon,
} from '@phosphor-icons/react/ssr'
import { Icon } from '@/components/ui/icon'
import type { RunStatus } from '@/db/schema'
import { RUN_STATUS } from './status'

type Tone = 'quiet' | 'live' | 'pr' | 'good' | 'bad' | 'closed'

// The run status pill (ui-design §11.3): the glyph carries the meaning, the tint repeats it.
const PILL: Record<RunStatus, { glyph: PhosphorIcon; tone: Tone }> = {
  queued: { glyph: CircleDashedIcon, tone: 'quiet' },
  running: { glyph: CircleNotchIcon, tone: 'live' },
  ready: { glyph: GitPullRequestIcon, tone: 'pr' },
  review: { glyph: GitPullRequestIcon, tone: 'pr' },
  merged: { glyph: CheckCircleIcon, tone: 'good' },
  clean: { glyph: CheckCircleIcon, tone: 'good' },
  unfixed: { glyph: XCircleIcon, tone: 'bad' },
  error: { glyph: XCircleIcon, tone: 'bad' },
  closed: { glyph: GitPullRequestIcon, tone: 'closed' },
}

export function StatusPill({ status }: { status: RunStatus }) {
  const { glyph, tone } = PILL[status]
  return (
    <span className="pill" data-tone={tone}>
      <Icon glyph={glyph} />
      {RUN_STATUS[status].label}
    </span>
  )
}
