/** Headings and labels shared by a screen and its loading layout, so both always say the same. */

export const KPI_LABEL = {
  found: 'Violations found',
  fixed: 'Fixed in sandbox',
  pulls: 'Pull requests',
  rules: 'Rules learned',
} as const

export const OVERVIEW_CARD = {
  chart: 'Fixes per run',
  severity: 'By severity',
  needs: 'Needs you',
  repos: 'Repositories',
} as const

export const STAGE_NAMES = ['Ingestion', 'Detection', 'Patches', 'Sandbox', 'Pull request'] as const

export const RUN_CARD = {
  violations: 'Violations',
  patch: 'Patch',
  pullRequest: 'Pull request',
  log: 'Agent log',
} as const

export const NEW_RUN_FIELD = {
  repo: 'Repository',
  branch: 'Branch',
  notify: 'Email me when it finishes',
  email: 'Email address',
} as const
