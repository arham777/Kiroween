import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { OverlayProvider } from '@/providers/overlay-provider'
import { ThemeProvider } from '@/providers/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Guardian',
  description:
    'Finds what breaks your repository’s own rules, fixes it, proves the fix in a sandbox, and opens the pull request.',
}

/** Providers only: the app frame belongs to the signed-in screens in (app)/, not to the sign-in page. */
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
          <OverlayProvider>{children}</OverlayProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
