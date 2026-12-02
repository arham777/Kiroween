import 'server-only'
import { getEnv } from '@/lib/env'
import { installationToken } from '@/lib/github-app'

const API = 'https://api.github.com'

export type AccessCheck = { ok: true } | { ok: false; field: 'repo' | 'branch'; message: string }

/** The connected GitHub App installation's token, or the server's fallback token for local work. */
export async function tokenFor(installationId: number | null): Promise<string> {
  return installationId ? installationToken(installationId) : getEnv().GITHUB_TOKEN
}

async function get(path: string, token: string): Promise<Response> {
  return fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(10_000),
  })
}

/** Confirms Guardian can read the repository and the branch exists, before a run is queued. */
export async function checkAccess(
  repo: string,
  branch: string,
  token: string,
): Promise<AccessCheck> {
  if (!token) {
    return {
      ok: false,
      field: 'repo',
      message: 'Connect GitHub first, so Guardian can reach your repositories.',
    }
  }
  const repoResponse = await get(`/repos/${repo}`, token)
  if (repoResponse.status === 404 || repoResponse.status === 401 || repoResponse.status === 403) {
    return {
      ok: false,
      field: 'repo',
      message: "Guardian can't reach this repository. Add it to Guardian's access on GitHub.",
    }
  }
  if (!repoResponse.ok) throw new Error(`GitHub answered ${repoResponse.status} for ${repo}`)
  const branchResponse = await get(`/repos/${repo}/branches/${encodeURIComponent(branch)}`, token)
  if (branchResponse.status === 404) {
    return {
      ok: false,
      field: 'branch',
      message: `There is no branch called ${branch} in ${repo}.`,
    }
  }
  if (!branchResponse.ok)
    throw new Error(`GitHub answered ${branchResponse.status} for ${repo}@${branch}`)
  return { ok: true }
}
