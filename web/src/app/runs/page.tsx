import { Suspense } from 'react'
import { RunsTable } from '@/features/runs/runs-table'

export default function RunsPage() {
  return (
    <main className="sheet">
      <Suspense fallback={<p className="finding">Loading runs…</p>}>
        <RunsTable />
      </Suspense>
    </main>
  )
}
