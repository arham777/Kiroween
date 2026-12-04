import { NextResponse } from 'next/server'
import { redirectToGitHub } from '@/features/github/sign-in'
import { isGitHubAppConfigured } from '@/lib/env'
import { routes } from '@/lib/routes'

/** The "Sign in with GitHub" button: off to GitHub with a one-time state value. */
export async function GET(request: Request) {
  if (!(await isGitHubAppConfigured()))
    return NextResponse.redirect(new URL(`${routes.signIn}?error=unconfigured`, request.url))
  return redirectToGitHub(request)
}
