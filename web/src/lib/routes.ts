// Every path in the app, declared once (coding-standards §4).
export const routes = {
  overview: '/',
  runs: '/runs',
  rules: '/rules',
  newRun: '/runs/new',
  run: (id: number) => `/runs/${id}`,
  runReportPdf: (id: number) => `/api/runs/${id}/report`,
  runEvents: (id: number) => `/api/runs/${id}/events`,
  githubConnect: '/api/github/connect',
  githubInstalled: '/api/github/installed',
  signIn: '/sign-in',
  authStart: '/api/auth/github',
  authCallback: '/api/auth/callback',
} as const

/** A small Python project with planted bugs; "Use this template" copies it to the user's own GitHub. */
export const SAMPLE_PROJECT_COPY_URL =
  'https://github.com/new?template_owner=arham777&template_name=guardian-demo'
