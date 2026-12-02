'use client'
import { MoonIcon, PlayCircleIcon, PlusIcon, SunIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'

function crumbFor(pathname: string): string {
  if (pathname === routes.newRun) return 'New run'
  const run = pathname.match(/^\/runs\/(\d+)$/)
  return run ? `#${run[1]}` : 'Runs'
}

/** The tinted L-frame: sticky sidebar + top bar around the white sheet (ui-design §6, §10). */
export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const onRuns = pathname === routes.runs || /^\/runs\/\d+$/.test(pathname)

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
          <Link href={routes.runs} aria-current={onRuns ? 'page' : undefined}>
            <Icon glyph={PlayCircleIcon} />
            Runs
          </Link>
        </nav>
      </aside>
      <header className="topbar">
        <div className="crumbs">
          {pathname !== routes.runs && (
            <span className="crumb-mid">
              <Link className="optional-sm crumb-link" href={routes.runs}>
                Runs
              </Link>
              <span className="sep optional-sm">/</span>
            </span>
          )}
          <span className="here">{crumbFor(pathname)}</span>
        </div>
        <button
          className="icon-btn"
          type="button"
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
        >
          <Icon glyph={MoonIcon} className="icon theme-light-only" />
          <Icon glyph={SunIcon} className="icon theme-dark-only" />
        </button>
      </header>
      {children}
    </div>
  )
}
