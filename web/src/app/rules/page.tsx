import { Suspense } from 'react'
import { RulesView } from '@/features/rules/rules-view'

export default function RulesPage() {
  return (
    <main className="sheet">
      <Suspense fallback={<p className="finding">Loading rules…</p>}>
        <RulesView />
      </Suspense>
    </main>
  )
}
