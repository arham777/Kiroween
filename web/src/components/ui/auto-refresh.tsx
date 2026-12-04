'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Re-renders the page's server parts on a timer while something on it is still running.
 * The current screen stays in place until the new one arrives, so nothing flashes.
 */
export function AutoRefresh({ everyMs }: { everyMs: number }) {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs)
    return () => clearInterval(timer)
  }, [router, everyMs])
  return null
}
