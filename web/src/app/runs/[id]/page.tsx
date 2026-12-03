import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getReportContext, getRun } from '@/features/runs/queries'
import { buildReport } from '@/features/runs/report-content'
import { RunDetailView } from '@/features/runs/run-detail'
import { RunSkeleton } from '@/features/runs/skeletons'
import { TERMINAL_STATUSES } from '@/features/runs/status'

async function RunLoader({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id)) notFound()
  const run = await getRun(id)
  if (!run) notFound()
  // The report exists once a run has finished; until then the page shows live progress instead.
  const report = TERMINAL_STATUSES.includes(run.status)
    ? buildReport(run, await getReportContext(run.repoId, run.id), new Date())
    : null
  return <RunDetailView run={run} report={report} />
}

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="sheet">
      <Suspense fallback={<RunSkeleton />}>
        <RunLoader params={params} />
      </Suspense>
    </main>
  )
}
