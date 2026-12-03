import Link from 'next/link'
import { PageState } from '@/components/ui/page-state'
import { routes } from '@/lib/routes'

export default function NotFound() {
  return (
    <PageState
      title="Page not found"
      finding="There's nothing at this address. The link may be old."
    >
      <Link className="btn btn-primary" href={routes.overview}>
        Go to overview
      </Link>
    </PageState>
  )
}
