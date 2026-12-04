import { GithubLogoIcon, XIcon } from '@phosphor-icons/react/ssr'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { GuardianLogo } from '@/components/ui/guardian-logo'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { currentUser } from '@/lib/session'

const PROBLEMS: Record<string, string> = {
  expired: 'That sign-in link expired. Sign in again.',
  denied: 'GitHub sign-in was cancelled. Sign in again when you are ready.',
  failed: 'GitHub did not answer. Try again in a minute.',
  unconfigured:
    'Sign-in is not set up on this server: the GitHub App client id and secret are missing.',
}

/** Someone already signed in has nothing to do here. */
async function SignedInGoesHome() {
  if (await currentUser()) redirect(routes.overview)
  return null
}

async function Problem({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const text = error ? PROBLEMS[error] : undefined
  if (!text) return null
  return (
    <p className="help error" role="alert">
      <Icon glyph={XIcon} />
      {text}
    </p>
  )
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  return (
    <main className="sign-in">
      <Suspense fallback={null}>
        <SignedInGoesHome />
      </Suspense>
      <section className="sign-in-card" aria-labelledby="sign-in-title">
        <div className="brand">
          <GuardianLogo />
        </div>
        <h1 id="sign-in-title">Sign in to Guardian</h1>
        <p className="finding">
          Guardian learns your repository's own rules, fixes what breaks them, proves each fix with
          your tests and a re-scan, and opens one pull request. Nothing is merged for you.
        </p>
        <Suspense fallback={null}>
          <Problem searchParams={searchParams} />
        </Suspense>
        {/* A plain link: the route redirects to GitHub, which a client-side navigation cannot follow. */}
        <a className="btn btn-primary sign-in-button" href={routes.authStart}>
          <Icon glyph={GithubLogoIcon} />
          Sign in with GitHub
        </a>
        <p className="help">
          Guardian reads your GitHub name and email address only. You choose which repositories it
          may work on in the next step, and your runs are visible only to you.
        </p>
      </section>
    </main>
  )
}
