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
