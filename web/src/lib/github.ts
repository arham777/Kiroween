import 'server-only'
import { getEnv, isGitHubAppConfigured } from '@/lib/env'
import { installationToken } from '@/lib/github-app'

const API = 'https://api.github.com'

export type AccessCheck = { ok: true } | { ok: false; field: 'repo' | 'branch'; message: string }

/**
 * The connected GitHub App installation's token, or the server's own token for local work only.
 * With the App set up, a run without an installation is a tampered form: it gets no token, so
 * `checkAccess` asks the person to connect GitHub instead of lending them the server's access.
 */
export async function tokenFor(installationId: number | null): Promise<string> {
  if (installationId) return installationToken(installationId)
  return (await isGitHubAppConfigured()) ? '' : getEnv().GITHUB_TOKEN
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

/** The repository's branch names (first 100), or null when the token cannot read the repository. */
export async function listBranches(repo: string, token: string): Promise<string[] | null> {
  const response = await get(`/repos/${repo}/branches?per_page=100`, token)
  if (response.status === 404 || response.status === 401 || response.status === 403) return null
  if (!response.ok)
    throw new Error(`GitHub answered ${response.status} listing branches of ${repo}`)
  const data = (await response.json()) as { name: string }[]
  return data.map((b) => b.name)
}
