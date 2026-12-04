import 'server-only'
import { createSign } from 'node:crypto'
import { getEnv } from '@/lib/env'

// "Connect GitHub" as a GitHub App: the user installs it on the repos they choose; Guardian then acts
// as guardian[bot] with short-lived installation tokens. Nothing for the user to copy or paste.

const API = 'https://api.github.com'
const HEADERS = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }

const base64url = (value: string | Buffer) => Buffer.from(value).toString('base64url')

/** A 9-minute JWT that proves "this is the Guardian app" (GitHub allows at most 10). */
function appJwt(): string {
  const { GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY } = getEnv()
  const now = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  // iat is backdated a minute because GitHub rejects tokens issued "in the future" by clock drift.
  const payload = base64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: GITHUB_APP_ID }))
  const signature = createSign('RSA-SHA256')
    .update(`${header}.${payload}`)
    .sign(GITHUB_APP_PRIVATE_KEY)
  return `${header}.${payload}.${base64url(signature)}`
}

async function github(path: string, init: RequestInit & { token: string }): Promise<Response> {
  return fetch(`${API}${path}`, {
    ...init,
    headers: { ...HEADERS, Authorization: `Bearer ${init.token}`, ...init.headers },
    signal: AbortSignal.timeout(15_000),
  })
}

/** GitHub no longer knows the installation: the app was uninstalled, or it belongs to another app. */
export class InstallationGone extends Error {}

const tokenCache = new Map<number, { token: string; expiresAt: number }>()

/** A token scoped to one installation, valid for an hour; reused until five minutes before expiry. */
export async function installationToken(installationId: number): Promise<string> {
  const cached = tokenCache.get(installationId)
  if (cached && cached.expiresAt - Date.now() > 5 * 60_000) return cached.token
  const response = await github(`/app/installations/${installationId}/access_tokens`, {
    method: 'POST',
    token: appJwt(),
  })
  if (response.status === 404)
    throw new InstallationGone(`GitHub has no installation ${installationId} for this app`)
  if (!response.ok)
    throw new Error(
      `GitHub refused a token for installation ${installationId} (${response.status})`,
    )
  const data = (await response.json()) as { token: string; expires_at: string }
  tokenCache.set(installationId, { token: data.token, expiresAt: Date.parse(data.expires_at) })
  return data.token
}

/** Confirms an installation belongs to this app and returns the account that installed it. */
export async function getInstallation(
  installationId: number,
): Promise<{ accountLogin: string } | null> {
  const response = await github(`/app/installations/${installationId}`, { token: appJwt() })
  if (response.status === 404) return null
  if (!response.ok)
    throw new Error(`GitHub answered ${response.status} for installation ${installationId}`)
  const data = (await response.json()) as { account: { login: string } }
  return { accountLogin: data.account.login }
}

export type InstalledRepo = { fullName: string; defaultBranch: string; isPrivate: boolean }

/** The repositories the installation may use, or null when the installation is gone. */
export async function listInstalledRepos(installationId: number): Promise<InstalledRepo[] | null> {
  let token: string
  try {
    token = await installationToken(installationId)
  } catch (error) {
    if (error instanceof InstallationGone) return null
    throw error
  }
  const response = await github('/installation/repositories?per_page=100', { token })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} listing repositories`)
  const data = (await response.json()) as {
    repositories: { full_name: string; default_branch: string; private: boolean }[]
  }
  return data.repositories.map((r) => ({
    fullName: r.full_name,
    defaultBranch: r.default_branch,
    isPrivate: r.private,
  }))
}

// "Sign in with GitHub" through the same app's OAuth client. The user token lives only for the request
// that receives it: it reads who the user is and which installations they can reach, then is dropped.

export function authorizeUrl(state: string, redirectUri: string): string {
  const query = new URLSearchParams({
    client_id: getEnv().GITHUB_APP_CLIENT_ID,
    redirect_uri: redirectUri,
    state,
  })
  return `https://github.com/login/oauth/authorize?${query}`
}

/** Trades the one-time code from GitHub's redirect for a user token, or null if GitHub refuses it. */
export async function exchangeCode(code: string, redirectUri: string): Promise<string | null> {
  const { GITHUB_APP_CLIENT_ID, GITHUB_APP_CLIENT_SECRET } = getEnv()
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: GITHUB_APP_CLIENT_ID,
      client_secret: GITHUB_APP_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
    }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} to the sign-in code`)
  // An expired or reused code is a 200 with an `error` field, not an HTTP error.
  const data = (await response.json()) as { access_token?: string }
  return data.access_token ?? null
}

export type GitHubUser = { githubId: number; login: string; email: string | null }

export async function getGitHubUser(userToken: string): Promise<GitHubUser> {
  const [profile, emails] = await Promise.all([
    github('/user', { token: userToken }),
    github('/user/emails', { token: userToken }),
  ])
  if (!profile.ok) throw new Error(`GitHub answered ${profile.status} reading the signed-in user`)
  const user = (await profile.json()) as { id: number; login: string; email: string | null }
  // /user/emails needs the app's "Email addresses" permission; without it, fall back to the public email.
  if (!emails.ok)
    console.warn(`GitHub answered ${emails.status} to /user/emails; using the public email`)
  const listed = emails.ok
    ? ((await emails.json()) as { email: string; primary: boolean; verified: boolean }[])
    : []
  const primary = listed.find((e) => e.primary && e.verified)?.email
  return { githubId: user.id, login: user.login, email: primary ?? user.email }
}

/** The app's installations this user can reach, as GitHub itself reports them. */
export async function listUserInstallations(
  userToken: string,
): Promise<{ installationId: number; accountLogin: string }[]> {
  const response = await github('/user/installations?per_page=100', { token: userToken })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} listing installations`)
  const data = (await response.json()) as {
    installations: { id: number; account: { login: string } }[]
  }
  return data.installations.map((i) => ({ installationId: i.id, accountLogin: i.account.login }))
}

export function installUrl(state: string): string {
  return `https://github.com/apps/${getEnv().GITHUB_APP_SLUG}/installations/new?state=${encodeURIComponent(state)}`
}

export function manageUrl(installationId: number): string {
  return `https://github.com/settings/installations/${installationId}`
}
