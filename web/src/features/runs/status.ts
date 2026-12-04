import type { RunStatus } from '@/db/schema'

// Labels and the status-dot style each shares with the violation list (ui-design §11.3).
export const RUN_STATUS: Record<RunStatus, { label: string; dot: string }> = {
  queued: { label: 'Queued', dot: 'queued' },
  running: { label: 'Running', dot: 'patching' },
  clean: { label: 'No violations', dot: 'verified' },
  unfixed: { label: 'No fix passed', dot: 'failed' },
  ready: { label: 'PR ready', dot: 'review' },
  review: { label: 'PR open', dot: 'review' },
  merged: { label: 'Merged', dot: 'verified' },
  closed: { label: 'PR closed', dot: 'queued' },
  error: { label: 'Run failed', dot: 'failed' },
}

export const TERMINAL_STATUSES: readonly RunStatus[] = [
  'clean',
  'unfixed',
  'ready',
  'review',
  'merged',
  'closed',
  'error',
]

/** The Runs tabs (ui-design §11.3): what a person should look at first comes first. */
export const RUN_GROUPS = {
  running: { label: 'Running', statuses: ['queued', 'running'] },
  'needs-you': { label: 'Needs you', statuses: ['ready', 'review', 'unfixed', 'error'] },
  done: { label: 'Done', statuses: ['merged', 'clean', 'closed'] },
} as const satisfies Record<string, { label: string; statuses: readonly RunStatus[] }>

export type RunGroup = keyof typeof RUN_GROUPS

export const NEEDS_YOU: readonly RunStatus[] = RUN_GROUPS['needs-you'].statuses
/** Ended without shipping every fix: the run screen explains why (ui-design §11.2b). */
export const SHORT_OF_SHIPPING: readonly RunStatus[] = ['unfixed', 'error']

export function groupOf(status: RunStatus): RunGroup {
  const groups = Object.entries(RUN_GROUPS) as [RunGroup, (typeof RUN_GROUPS)[RunGroup]][]
  const match = groups.find(([, group]) =>
    (group.statuses as readonly RunStatus[]).includes(status),
  )
  if (!match) throw new Error(`Run status ${status} belongs to no group.`)
  return match[0]
}

/** The reason a run stopped short: its error, else the skip reason most of its violations share. */
export function shortfallReason(
  error: string | null,
  skipReasons: readonly (string | null)[],
): string | null {
  if (error) return error
  const tally = new Map<string, number>()
  for (const reason of skipReasons) if (reason) tally.set(reason, (tally.get(reason) ?? 0) + 1)
  let best: string | null = null
  for (const [reason, count] of tally) if (!best || count > (tally.get(best) ?? 0)) best = reason
  return best
}

export const VIOLATION_STATUS = {
  queued: 'Queued',
  patching: 'Patching',
  testing: 'In sandbox',
  verified: 'Verified',
  failed: 'Failed tests',
  skipped: 'Skipped',
} as const

/** Detected, patched, sandboxed, in PR (ui-design: the journey). */
export const JOURNEY: Record<keyof typeof VIOLATION_STATUS, readonly string[]> = {
  queued: ['done', '', '', ''],
  patching: ['done', 'live', '', ''],
  testing: ['done', 'done', 'live', ''],
  verified: ['done', 'done', 'done', 'done'],
  failed: ['done', 'done', 'fail', ''],
  skipped: ['done', '', '', ''],
}

/** Found is a real count once there are findings or the scan finished clean; before that it is `—` (ui-design §11.3). */
export function hasFoundCount(status: RunStatus, found: number): boolean {
  return found > 0 || status === 'clean'
}

type Progress = {
  status: RunStatus
  found: number
  verified: number
  failed: number
  skipped: number
}

/** How far an unfinished run has got, in words; null once the run is finished. */
export function progressText(run: Progress): string | null {
  if (run.status === 'queued') return 'Waiting for the worker'
  if (run.status !== 'running') return null
  if (run.found === 0) return 'Scanning the repository'
  return `Fixing ${run.verified + run.failed + run.skipped} of ${run.found}`
}

/** How often a list screen re-reads while a run on it is unfinished; the run page streams instead. */
export const LIST_REFRESH_MS = 5000

export const isUnfinished = (status: RunStatus) => groupOf(status) === 'running'
