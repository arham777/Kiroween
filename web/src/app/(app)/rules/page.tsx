import { Suspense } from 'react'
import { RulesSkeleton } from '@/features/rules/rules-skeleton'
import { RulesView } from '@/features/rules/rules-view'

export default function RulesPage() {
  return (
    <main className="sheet">
      <Suspense fallback={<RulesSkeleton />}>
        <RulesView />
      </Suspense>
    </main>
  )
}
