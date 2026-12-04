import 'server-only'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { authorizeUrl, exchangeCode, getGitHubUser, listUserInstallations } from '@/lib/github-app'
import { routes } from '@/lib/routes'
import { startSession } from '@/lib/session'
import { saveInstallation, saveUser } from './connection'

// "Sign in with GitHub" (OAuth through the GitHub App). The same round trip confirms a new installation:
// GitHub's list of installations the user can reach is the proof, never the installation id in a URL.

const SIGN_IN_COOKIE = 'guardian-sign-in'

/** What the browser carried into GitHub and must bring back unchanged. */
type Pending = { state: string; installationId?: number }

export const sameValue = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

const isHttps = (request: Request) => new URL(request.url).protocol === 'https:'
const callbackUri = (request: Request) => new URL(routes.authCallback, request.url).toString()

/** Sends the browser to GitHub's sign-in; `installationId` is checked against GitHub when it returns. */
export async function redirectToGitHub(request: Request, installationId?: number) {
  const pending: Pending = { state: randomBytes(24).toString('base64url'), installationId }
  ;(await cookies()).set(
    SIGN_IN_COOKIE,
    Buffer.from(JSON.stringify(pending)).toString('base64url'),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps(request),
      maxAge: 10 * 60,
      path: routes.authCallback,
    },
  )
  return NextResponse.redirect(authorizeUrl(pending.state, callbackUri(request)))
}

async function takePending(): Promise<Pending | null> {
  const jar = await cookies()
  const raw = jar.get(SIGN_IN_COOKIE)?.value
  jar.delete({ name: SIGN_IN_COOKIE, path: routes.authCallback })
  if (!raw) return null
  try {
    return JSON.parse(Buffer.from(raw, 'base64url').toString()) as Pending
  } catch {
    return null
  }
}

/** Why sign-in sent the person back to the sign-in page; the page words each one. */
export type SignInProblem = 'expired' | 'denied' | 'failed'

/** Handles GitHub's redirect back: signs the user in, saves a confirmed installation, says where to go. */
export async function completeSignIn(request: Request): Promise<string> {
  const url = new URL(request.url)
  const back = (problem: SignInProblem) => `${routes.signIn}?error=${problem}`
  const pending = await takePending()
  if (url.searchParams.get('error')) return back('denied')
  const state = url.searchParams.get('state') ?? ''
  const code = url.searchParams.get('code')
  if (!pending || !code || !sameValue(state, pending.state)) return back('expired')

  try {
    const token = await exchangeCode(code, callbackUri(request))
    if (!token) return back('expired')
    const userId = await saveUser(await getGitHubUser(token))
    await startSession(userId, isHttps(request))
    // Every installation GitHub says this user can reach is theirs to use, so someone who installed the
    // app earlier (or on another device) is connected by signing in, with nothing to re-save on GitHub.
    const reachable = await listUserInstallations(token)
    await Promise.all(reachable.map((installation) => saveInstallation(userId, installation)))
    if (!pending.installationId) return reachable.length ? routes.newRun : routes.overview
    const confirmed = reachable.some((i) => i.installationId === pending.installationId)
    return confirmed ? routes.newRun : `${routes.newRun}?github=unknown`
  } catch (error) {
    // The person sees a message on the sign-in page, not a 500; the cause stays in the server log.
    console.error('GitHub sign-in failed', error)
    return back('failed')
  }
}
