import { Suspense } from 'react'
import { RunsTable } from '@/features/runs/runs-table'

async function RunsLoader({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  return <RunsTable tab={tab} />
}

export default function RunsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return (
    <main className="sheet">
      <Suspense fallback={<p className="finding">Loading runs…</p>}>
        <RunsLoader searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
