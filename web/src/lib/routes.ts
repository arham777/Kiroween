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
} as const
