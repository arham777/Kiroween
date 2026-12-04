import { NextResponse } from 'next/server'
import { completeSignIn } from '@/features/github/sign-in'

/** GitHub's OAuth callback URL: finishes sign-in (and a new connection) and moves on. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL(await completeSignIn(request), request.url))
}
