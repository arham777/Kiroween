'use client'
import { ThemeProvider as NextThemes } from 'next-themes'
import type { ReactNode } from 'react'

// ui-design §3: data-theme on <html>, follow the system by default, no transition flash on switch.
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="guardian-theme"
    >
      {children}
    </NextThemes>
  )
}
