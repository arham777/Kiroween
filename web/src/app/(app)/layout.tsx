import { type ReactNode, Suspense } from 'react'
import { AppFrame } from '@/components/app-frame'
import { AccountRow } from '@/features/github/account-row'
import { RulesCount } from '@/features/rules/rules-count'
import { NeedsYouCount } from '@/features/runs/needs-you-count'

/** The signed-in screens. Each page's own queries require a session, so none relies on this layout for it. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppFrame
      account={
        <Suspense fallback={<div className="account" />}>
          <AccountRow />
        </Suspense>
      }
      runsBadge={
        <Suspense fallback={null}>
          <NeedsYouCount />
        </Suspense>
      }
      rulesBadge={
        <Suspense fallback={null}>
          <RulesCount />
        </Suspense>
      }
    >
      {children}
    </AppFrame>
  )
}
