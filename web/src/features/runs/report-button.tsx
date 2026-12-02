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
}: {
  report: ReactNode
  pdfHref: string
  fileName: string
}) {
  const { open } = useOverlay()
  return (
    <button
      className="btn btn-primary"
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
