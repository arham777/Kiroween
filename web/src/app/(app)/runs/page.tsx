import { Suspense } from 'react'
import type { RunsQuery } from '@/features/runs/filter'
import { RunsTable } from '@/features/runs/runs-table'
import { RunsSkeleton } from '@/features/runs/skeletons'

async function RunsLoader({ searchParams }: { searchParams: Promise<RunsQuery> }) {
  const { tab, repo, q } = await searchParams
  return <RunsTable tab={tab} repo={repo} q={q} />
}

export default function RunsPage({ searchParams }: { searchParams: Promise<RunsQuery> }) {
  return (
    <main className="sheet">
      <Suspense fallback={<RunsSkeleton />}>
        <RunsLoader searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
