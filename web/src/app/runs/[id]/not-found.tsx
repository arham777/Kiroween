import Link from 'next/link'
import { PageState } from '@/components/ui/page-state'
import { routes } from '@/lib/routes'

export default function RunNotFound() {
  return (
    <PageState
      title="Run not found"
      finding="No run has this number. The link may be wrong, or the run was removed."
    >
      <Link className="btn btn-primary" href={routes.runs}>
        See all runs
      </Link>
    </PageState>
  )
}
