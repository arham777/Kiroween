'use client'
import { ArrowClockwiseIcon, CircleNotchIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { useEffect, useTransition } from 'react'
import { Icon } from '@/components/ui/icon'
import { PageState } from '@/components/ui/page-state'
import { routes } from '@/lib/routes'

/**
 * Any screen whose data failed to load. It renders inside the app frame, so the sidebar still works.
 * In production the message is hidden by Next; the digest matches the server log line.
 */
export default function ScreenError({ error, retry }: { error: unknown; retry: () => void }) {
  const [retrying, startRetry] = useTransition()
  const digest = error instanceof Error && 'digest' in error ? String(error.digest) : null

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <PageState
      title="Couldn't load this page"
      finding={
        <>
          The database or GitHub didn't answer. Nothing was changed; try again in a moment.
          {digest && <span className="num"> Reference {digest}.</span>}
        </>
      }
    >
      <Link className="btn btn-secondary" href={routes.overview}>
        Go to overview
      </Link>
      <button
        className="btn btn-primary"
        type="button"
        disabled={retrying}
        aria-busy={retrying}
        onClick={() => startRetry(retry)}
      >
        <Icon glyph={retrying ? CircleNotchIcon : ArrowClockwiseIcon} />
        <span>{retrying ? 'Trying again…' : 'Try again'}</span>
      </button>
    </PageState>
  )
}
