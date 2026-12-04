import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { INSTALL_STATE_COOKIE } from '@/features/github/connection'
import { isGitHubAppConfigured } from '@/lib/env'
import { installUrl } from '@/lib/github-app'
import { routes } from '@/lib/routes'
import { currentUser } from '@/lib/session'

/** Starts "Connect GitHub": a one-time state value ties GitHub's redirect back to this browser. */
export async function GET(request: Request) {
  if (!(await currentUser())) return NextResponse.redirect(new URL(routes.signIn, request.url))
  if (!(await isGitHubAppConfigured()))
    return NextResponse.redirect(new URL(routes.newRun, request.url))
  const state = randomBytes(24).toString('base64url')
  ;(await cookies()).set(INSTALL_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: new URL(request.url).protocol === 'https:',
    maxAge: 15 * 60,
    path: routes.githubInstalled,
  })
  return NextResponse.redirect(installUrl(state))
}
