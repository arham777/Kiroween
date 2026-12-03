'use client'
import { MoonIcon, PlayCircleIcon, SunIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'

// The only parts of the frame that read the URL. Each sits in its own <Suspense> in AppFrame,
// as Next 16 requires for URL data in client components.

const RUN_PATH = /^\/runs\/(\d+)(\/report)?$/

export function RunsNavLink() {
  const pathname = usePathname()
  const isCurrent = pathname === routes.runs || RUN_PATH.test(pathname)
  return (
    <Link href={routes.runs} aria-current={isCurrent ? 'page' : undefined}>
      <Icon glyph={PlayCircleIcon} />
      Runs
    </Link>
  )
}

export function Crumbs() {
  const pathname = usePathname()
  const runId = RUN_PATH.exec(pathname)?.[1]
  const isReport = pathname.endsWith('/report')
  const here =
    pathname === routes.newRun
      ? 'New run'
      : runId
        ? `#${runId}${isReport ? ' / Report' : ''}`
        : 'Runs'
  return (
    <div className="crumbs">
      {pathname !== routes.runs && (
        <span className="crumb-mid">
          <Link className="optional-sm crumb-link" href={routes.runs}>
            Runs
          </Link>
          <span className="sep optional-sm">/</span>
        </span>
      )}
      <span className="here">{here}</span>
    </div>
  )
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  return (
    <button
      className="icon-btn"
      type="button"
      // One label for both themes: the server can't know the theme, so a theme-dependent label breaks hydration.
      aria-label="Switch theme"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Icon glyph={MoonIcon} className="icon theme-light-only" />
      <Icon glyph={SunIcon} className="icon theme-dark-only" />
    </button>
  )
}
