import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { OverviewView } from '@/features/runs/overview'
import { getOverview } from '@/features/runs/queries'
import { OverviewSkeleton } from '@/features/runs/skeletons'
import { routes } from '@/lib/routes'

async function OverviewLoader() {
  const overview = await getOverview()
  // First run: nothing to sum yet, so the front door is the form (ui-design §11.5).
  if (!overview.hasRuns) redirect(routes.newRun)
  return <OverviewView overview={overview} />
}

export default function OverviewPage() {
  return (
    <main className="sheet">
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewLoader />
      </Suspense>
    </main>
  )
}
