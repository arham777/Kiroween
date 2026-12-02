import 'server-only'
import { getEnv } from '@/lib/env'

const API = 'https://api.github.com'

export type AccessCheck = { ok: true } | { ok: false; field: 'repo' | 'branch'; message: string }

async function get(path: string): Promise<Response> {
  return fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${getEnv().GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
    signal: AbortSignal.timeout(10_000),
  })
}

/** Confirms the saved token can read the repository and the branch exists, before a run is queued. */
export async function checkAccess(repo: string, branch: string): Promise<AccessCheck> {
  if (!getEnv().GITHUB_TOKEN) {
    return { ok: false, field: 'repo', message: 'GITHUB_TOKEN is not set on the server yet.' }
  }
  const repoResponse = await get(`/repos/${repo}`)
  if (repoResponse.status === 404 || repoResponse.status === 401 || repoResponse.status === 403) {
    return {
      ok: false,
      field: 'repo',
      message: "Guardian can't reach this repository with the saved token.",
    }
  }
  if (!repoResponse.ok) throw new Error(`GitHub answered ${repoResponse.status} for ${repo}`)
  const branchResponse = await get(`/repos/${repo}/branches/${encodeURIComponent(branch)}`)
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
