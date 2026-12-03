'use client'
import {
  ListChecksIcon,
  ListIcon,
  MoonIcon,
  PlayCircleIcon,
  PlusIcon,
  SquaresFourIcon,
  SunIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { type ReactNode, useEffect, useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { useOverlay } from '@/providers/overlay-provider'

// The only parts of the frame that read the URL or the theme. Each sits in its own <Suspense> in
// AppFrame, as Next 16 requires for URL data in client components.

const RUN_PATH = /^\/runs\/(\d+)(\/report)?$/

const GROUPS = [
  {
    label: 'Workspace',
    items: [
      { href: routes.overview, label: 'Overview', glyph: SquaresFourIcon },
      { href: routes.runs, label: 'Runs', glyph: PlayCircleIcon },
    ],
  },
  {
    label: 'Security',
    items: [{ href: routes.rules, label: 'Rules', glyph: ListChecksIcon }],
  },
] as const

function isCurrent(href: string, pathname: string): boolean {
  if (href === routes.runs)
    return pathname === routes.runs || pathname === routes.newRun || RUN_PATH.test(pathname)
  return pathname === href
}

/** New run and the grouped nav. Choosing a destination also closes the phone menu, if it is open. */
export function FrameNav({ badges }: { badges: Partial<Record<string, ReactNode>> }) {
  const pathname = usePathname()
  const { close } = useOverlay()
  return (
    <>
      <Link className="btn new-run" href={routes.newRun} onClick={close}>
        <Icon glyph={PlusIcon} />
        New run
      </Link>
      <nav className="nav" aria-label="Primary">
        {GROUPS.map((group) => (
          <div className="nav-section" key={group.label}>
            <div className="nav-group">{group.label}</div>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={isCurrent(item.href, pathname) ? 'page' : undefined}
              >
                <Icon glyph={item.glyph} />
                {item.label}
                {badges[item.href]}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </>
  )
}

/** Below 1024px the sidebar folds into this button; it opens the same nav in the one overlay. */
export function MenuButton({ menu }: { menu: ReactNode }) {
  const { open } = useOverlay()
  return (
    <button
      className="icon-btn menu-btn"
      type="button"
      aria-label="Open menu"
      onClick={() => open({ title: 'Guardian', body: <div className="menu-sheet">{menu}</div> })}
    >
      <Icon glyph={ListIcon} />
    </button>
  )
}

const PLACE: Record<string, string> = {
  [routes.overview]: 'Overview',
  [routes.runs]: 'Runs',
  [routes.rules]: 'Rules',
  [routes.newRun]: 'New run',
}

export function Crumbs() {
  const pathname = usePathname()
  const runId = RUN_PATH.exec(pathname)?.[1]
  const underRuns = Boolean(runId) || pathname === routes.newRun
  const here = runId ? `Run #${runId}` : (PLACE[pathname] ?? 'Guardian')
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <span className="crumb-root optional-sm">Guardian</span>
      <span className="sep optional-sm">/</span>
      {underRuns && (
        <>
          <Link className="crumb-link optional-sm" href={routes.runs}>
            Runs
          </Link>
          <span className="sep optional-sm">/</span>
        </>
      )}
      <span className="here" aria-current="page">
        {here}
      </span>
    </nav>
  )
}

/** Light / Dark as a two-way switch at the foot of the sidebar. */
export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme()
  // The server can't know the theme; mark the pressed side only after mounting, so hydration matches.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const options = [
    { value: 'light', label: 'Light', glyph: SunIcon },
    { value: 'dark', label: 'Dark', glyph: MoonIcon },
  ] as const
  return (
    <fieldset className="theme-switch">
      <legend className="visually-hidden">Theme</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={mounted ? resolvedTheme === option.value : undefined}
          onClick={() => setTheme(option.value)}
        >
          <Icon glyph={option.glyph} />
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
