import { Suspense } from 'react'
import { getConnection } from '@/features/github/connection'
import { NewRunForm, type RepoAccess } from '@/features/runs/new-run-form'
import { NewRunFormSkeleton } from '@/features/runs/skeletons'
import { requireUser } from '@/lib/session'

async function toRepoAccess(): Promise<RepoAccess> {
  const connection = await getConnection()
  // Without the GitHub App configured, the server's own token is the developer fallback.
  if (connection.kind === 'unconfigured') return { kind: 'token' }
  return connection
}

async function Form({ searchParams }: { searchParams: Promise<{ github?: string }> }) {
  const [access, { github }, user] = await Promise.all([
    toRepoAccess(),
    searchParams,
    requireUser(),
  ])
  const gone = access.kind === 'disconnected' ? access.problem : undefined
  return (
    <NewRunForm
      access={access}
      problem={github ?? gone}
      notify={{ email: user.email ?? '', on: user.notifyByEmail }}
    />
  )
}

export default function NewRunPage({
  searchParams,
}: {
  searchParams: Promise<{ github?: string }>
}) {
  return (
    <main className="sheet">
      <div className="title-row">
        <div>
          <h1>New run</h1>
          <p className="finding">
            Guardian scans one branch, fixes what it can and opens a pull request. It never pushes
            to your branch or merges anything.
          </p>
        </div>
      </div>
      <Suspense fallback={<NewRunFormSkeleton />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  )
}
