'use client'
import { FileTextIcon } from '@phosphor-icons/react/ssr'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'
import { useOverlay } from '@/providers/overlay-provider'
import { PdfDownloadButton } from './pdf-download-button'

/** Opens the run's report in the app-wide overlay, with the PDF download in its header. */
export function ReportButton({
  report,
  pdfHref,
  fileName,
  isPrimary,
}: {
  report: ReactNode
  pdfHref: string
  fileName: string
  /** Secondary once the run has a pull request: that link is the screen's one primary. */
  isPrimary: boolean
}) {
  const { open } = useOverlay()
  return (
    <button
      className={isPrimary ? 'btn btn-primary' : 'btn btn-secondary'}
      type="button"
      onClick={() =>
        open({
          title: 'Security report',
          actions: <PdfDownloadButton href={pdfHref} fileName={fileName} />,
          body: report,
        })
      }
    >
      <Icon glyph={FileTextIcon} />
      View report
    </button>
  )
}
