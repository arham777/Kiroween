import { PlayCircleIcon, PlusIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { type ReactNode, Suspense } from 'react'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { Crumbs, RunsNavLink, ThemeToggle } from './frame-parts'

/** The tinted L-frame: sticky sidebar + top bar around the white sheet (ui-design §6, §10). */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <aside className="sidebar" aria-label="Primary">
        <div className="brand">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M10 1.5 3 4.2v5.1c0 4.2 2.9 7.6 7 9.2 4.1-1.6 7-5 7-9.2V4.2Z"
              fill="var(--amber-fill)"
            />
            <path
              d="M10 6.5v6M7 9.5h6"
              stroke="var(--on-amber)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Guardian
        </div>
        <Link className="btn btn-on-frame new-run" href={routes.newRun}>
          <Icon glyph={PlusIcon} />
          New run
        </Link>
        <nav className="nav">
          <Suspense
            fallback={
              <Link href={routes.runs}>
                <Icon glyph={PlayCircleIcon} />
                Runs
              </Link>
            }
          >
            <RunsNavLink />
          </Suspense>
        </nav>
      </aside>
      <header className="topbar">
        <Suspense fallback={<div className="crumbs" />}>
          <Crumbs />
        </Suspense>
        <ThemeToggle />
      </header>
      {children}
    </div>
  )
}
