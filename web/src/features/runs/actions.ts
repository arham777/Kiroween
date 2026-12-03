'use server'
import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { repos, runs } from '@/db/schema'
import { checkAccess, tokenFor } from '@/lib/github'
import { normaliseRepo } from '@/lib/repo-name'
import { routes } from '@/lib/routes'
import { ringWorker } from '@/lib/worker'

export type StartRunState = {
  fieldErrors?: { repo?: string; branch?: string }
  message?: string
  values?: { repo: string; branch: string }
}

const input = z.object({
  // Set when the repository came from the connected GitHub App; GitHub re-checks it below.
  installationId: z.coerce.number().int().positive().nullable(),
  repo: z.string().trim().min(1, 'Enter a repository, for example owner/repo.'),
  branch: z
    .string()
    .trim()
    .min(1, 'Enter a branch name.')
    .regex(
      /^[\w./-]+$/,
      'Branch names use letters, numbers, dots, dashes, underscores and slashes.',
    ),
})

const ACTIVE_RUN_INDEX = 'runs_one_active_per_repo'

export async function startRun(_: StartRunState, formData: FormData): Promise<StartRunState> {
  const values = {
    repo: String(formData.get('repo') ?? ''),
    branch: String(formData.get('branch') ?? ''),
  }
  const parsed = input.safeParse({
    ...values,
    installationId: formData.get('installationId') || null,
  })
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors
    return { values, fieldErrors: { repo: errors.repo?.[0], branch: errors.branch?.[0] } }
  }
  const repo = normaliseRepo(parsed.data.repo)
  if (!repo) return { values, fieldErrors: { repo: 'Use owner/repo or a github.com link.' } }

  const { installationId } = parsed.data
  // The installation's own token decides access, so a tampered installationId cannot reach other repos.
  const access = await checkAccess(repo, parsed.data.branch, await tokenFor(installationId))
  if (!access.ok) return { values, fieldErrors: { [access.field]: access.message } }

  const db = await await getDb()
  let runId: number
  try {
    const [saved] = await db
      .insert(repos)
      .values({ fullName: repo, installationId })
      .onConflictDoUpdate({ target: repos.fullName, set: { installationId } })
      .returning({ id: repos.id })
    if (!saved) throw new Error('Saving the repository returned no row.')
    const [run] = await db
      .insert(runs)
      .values({ repoId: saved.id, branch: parsed.data.branch })
      .returning({ id: runs.id })
    if (!run) throw new Error('Queuing the run returned no row.')
    runId = run.id
  } catch (error) {
    if (String(error).includes(ACTIVE_RUN_INDEX)) {
      return { values, message: 'A run for this repository is already in progress.' }
    }
    throw error
  }
  await ringWorker()
  revalidatePath(routes.runs)
  redirect(routes.run(runId))
}
