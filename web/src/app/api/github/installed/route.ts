import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { INSTALL_STATE_COOKIE } from '@/features/github/connection'
import { redirectToGitHub, sameValue } from '@/features/github/sign-in'
import { routes } from '@/lib/routes'

/**
 * GitHub's "Setup URL": where the user lands after choosing repositories for Guardian. The installation
 * id in this URL proves nothing, so it goes through one more (silent) GitHub sign-in, and the callback
 * saves it only if GitHub lists it among the installations this user can reach.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const back = (problem: string) =>
    NextResponse.redirect(new URL(`${routes.newRun}?github=${problem}`, request.url))

  const jar = await cookies()
  const expected = jar.get(INSTALL_STATE_COOKIE)?.value
  jar.delete({ name: INSTALL_STATE_COOKIE, path: routes.githubInstalled })
  const state = url.searchParams.get('state') ?? ''
  // GitHub drops state when the app is installed from its own page; the callback's check still applies.
  if (state && (!expected || !sameValue(state, expected))) return back('expired')

  const installationId = Number(url.searchParams.get('installation_id'))
  if (!Number.isSafeInteger(installationId) || installationId <= 0) return back('missing')
  return redirectToGitHub(request, installationId)
}
