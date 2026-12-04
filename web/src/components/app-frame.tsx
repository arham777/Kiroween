import { type ReactNode, Suspense } from 'react'
import { GuardianLogo, GuardianMark } from '@/components/ui/guardian-logo'
import { routes } from '@/lib/routes'
import { Crumbs, FrameNav, MenuButton, ThemeSwitch } from './frame-parts'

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
          <GuardianLogo />
        </div>
        {menu}
      </aside>
      <div className="inset">
        <header className="topbar">
          <MenuButton menu={menu} />
          {/* Phones hide the sidebar, so the mark alone carries the brand in the top bar. */}
          <span className="topbar-mark">
            <GuardianMark label="Guardian" />
          </span>
          <Suspense fallback={<div className="crumbs" />}>
            <Crumbs />
          </Suspense>
        </header>
        {children}
      </div>
    </div>
  )
}
