'use client'
import { DownloadSimpleIcon, FileTextIcon } from '@phosphor-icons/react/ssr'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'
import { useOverlay } from '@/providers/overlay-provider'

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
          actions: (
            // The route answers with Content-Disposition: attachment, so the PDF downloads directly.
            <a className="btn btn-primary btn-sm" href={pdfHref} download={fileName}>
              <Icon glyph={DownloadSimpleIcon} />
              Download PDF
            </a>
          ),
          body: report,
        })
      }
    >
      <Icon glyph={FileTextIcon} />
      View report
    </button>
  )
}
