import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import type { Metadata } from 'next'
import { type ReactNode, Suspense } from 'react'
import { AppFrame } from '@/components/app-frame'
import { AccountRow } from '@/features/github/account-row'
import { RulesCount } from '@/features/rules/rules-count'
import { NeedsYouCount } from '@/features/runs/needs-you-count'
import { OverlayProvider } from '@/providers/overlay-provider'
import { ThemeProvider } from '@/providers/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Guardian',
  description:
    'Finds what breaks your repository’s own rules, fixes it, proves the fix in a sandbox, and opens the pull request.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes writes data-theme before paint, so the server and client markup differ on purpose.
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          <OverlayProvider>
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
          </OverlayProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
