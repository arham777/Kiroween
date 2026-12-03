'use client'
import { CircleNotchIcon, DownloadSimpleIcon } from '@phosphor-icons/react/ssr'
import { useRef, useState } from 'react'
import { Icon } from '@/components/ui/icon'

/**
 * The PDF is rendered on the server and takes a few seconds, so the button fetches it itself:
 * a plain download link gives no feedback and a second click starts a second render (ui-design §10.1).
 */
export function PdfDownloadButton({ href, fileName }: { href: string; fileName: string }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  // State updates are async; the ref blocks a second click that lands before the re-render.
  const inFlight = useRef(false)

  const download = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setProblem(null)
    try {
      const response = await fetch(href)
      if (!response.ok) {
        setProblem(`Couldn't make the PDF (error ${response.status}). Try again.`)
        return
      }
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      setProblem("Couldn't reach the server. Check your connection and try again.")
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <>
      {problem && (
        <span className="action-error" role="alert">
          {problem}
        </span>
      )}
      <button
        className="btn btn-primary btn-sm"
        type="button"
        onClick={download}
        disabled={busy}
        aria-busy={busy}
      >
        <Icon glyph={busy ? CircleNotchIcon : DownloadSimpleIcon} />
        <span>{busy ? 'Preparing PDF…' : 'Download PDF'}</span>
      </button>
    </>
  )
}
