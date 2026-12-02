import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getRun } from '@/features/runs/queries'
import { RunDetailView } from '@/features/runs/run-detail'

async function RunLoader({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id)) notFound()
  const run = await getRun(id)
  if (!run) notFound()
  return <RunDetailView run={run} />
}

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="sheet">
      <Suspense fallback={<p className="finding">Loading the run…</p>}>
        <RunLoader params={params} />
      </Suspense>
    </main>
  )
}
