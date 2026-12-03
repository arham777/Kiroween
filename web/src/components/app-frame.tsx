import { type ReactNode, Suspense } from 'react'
import { routes } from '@/lib/routes'
import { Crumbs, FrameNav, MenuButton, ThemeSwitch } from './frame-parts'

function Mark() {
  return (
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
  )
}

/**
 * The shell (ui-design §6, §10.13, v4): a flat sidebar beside one inset panel that holds the top bar and the page.
 * `account` and the badges are server parts handed in by the root layout, so the frame imports no feature.
 */
export function AppFrame({
  children,
  account,
  runsBadge,
  rulesBadge,
}: {
  children: ReactNode
  account: ReactNode
  runsBadge: ReactNode
  rulesBadge: ReactNode
}) {
  const badges = { [routes.runs]: runsBadge, [routes.rules]: rulesBadge }
  // The nav reads the URL, so it waits in Suspense.
  const menu = (
    <>
      {account}
      <Suspense fallback={<div className="nav-placeholder" />}>
        <FrameNav badges={badges} />
      </Suspense>
      <div className="sidebar-foot">
        <ThemeSwitch />
      </div>
    </>
  )
  return (
    <div className="app">
      <aside className="sidebar" aria-label="Sidebar">
        <div className="brand">
          <Mark />
          Guardian
        </div>
        {menu}
      </aside>
      <div className="inset">
        <header className="topbar">
          <MenuButton menu={menu} />
          <Suspense fallback={<div className="crumbs" />}>
            <Crumbs />
          </Suspense>
        </header>
        {children}
      </div>
    </div>
  )
}
