import { timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { INSTALL_STATE_COOKIE, saveInstallation } from '@/features/github/connection'
import { routes } from '@/lib/routes'

const sameValue = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/** GitHub's "Setup URL": where the user lands after choosing repositories for Guardian. */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const back = (problem?: string) =>
    NextResponse.redirect(
      new URL(problem ? `${routes.newRun}?github=${problem}` : routes.newRun, request.url),
    )

  const jar = await cookies()
  const expected = jar.get(INSTALL_STATE_COOKIE)?.value
  jar.delete({ name: INSTALL_STATE_COOKIE, path: routes.githubInstalled })
  const state = url.searchParams.get('state') ?? ''
  // installation_id alone proves nothing: ids are guessable and GitHub's docs say never to trust it
  // from the setup URL. Only a callback that carries the state this browser was given may save one.
  // GitHub drops state when the app is installed from its own page, so that path must start here.
  // ponytail: per-user ownership (GET /user/installations) needs GitHub sign-in, notes/security.md #1
  if (!state) return back('unverified')
  if (!expected || !sameValue(state, expected)) return back('expired')

  const installationId = Number(url.searchParams.get('installation_id'))
  if (!Number.isSafeInteger(installationId) || installationId <= 0) return back('missing')
  try {
    if (!(await saveInstallation(installationId))) return back('unknown')
  } catch (error) {
    // The user gets a message on the form, not a 500 page; the cause stays in the server log.
    console.error('GitHub installation could not be saved', error)
    return back('failed')
  }
  revalidatePath(routes.newRun)
  return back()
}
