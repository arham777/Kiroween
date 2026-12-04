import { routes } from '@/lib/routes'

/** The Runs list's place in the URL, so a filtered view can be bookmarked or shared. */
export type RunsQuery = { tab?: string; repo?: string; q?: string }

/** A run matches when it is in the chosen repository and the search is in its repository or branch. */
export function matchesQuery(run: { repo: string; branch: string }, repo = '', q = ''): boolean {
  if (repo && run.repo !== repo) return false
  const needle = q.trim().toLowerCase()
  return !needle || `${run.repo} ${run.branch}`.toLowerCase().includes(needle)
}

/** The Runs URL for a query; empty parts and the default "all" tab are left out. */
export function runsHref({ tab, repo, q }: RunsQuery): string {
  const params = new URLSearchParams()
  if (tab && tab !== 'all') params.set('tab', tab)
  if (repo) params.set('repo', repo)
  if (q?.trim()) params.set('q', q.trim())
  const query = params.toString()
  return query ? `${routes.runs}?${query}` : routes.runs
}
