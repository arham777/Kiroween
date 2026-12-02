import { renderToBuffer } from '@react-pdf/renderer'
import { getReportContext, getRun } from '@/features/runs/queries'
import { buildReport } from '@/features/runs/report-content'
import { ReportPdf } from '@/features/runs/report-pdf'

/** The run's security report as a PDF file: downloads straight away, no print dialog. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id)) return new Response('Not found', { status: 404 })
  const run = await getRun(id)
  if (!run) return new Response('Not found', { status: 404 })
  const report = buildReport(run, await getReportContext(run.repoId, run.id), new Date())
  const pdf = await renderToBuffer(ReportPdf({ report }))
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${report.fileName}"`,
      'Cache-Control': 'no-store',
    },
  })
}
