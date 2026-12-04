'use server'
import 'server-only'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { githubInstallations, repos, runs } from '@/db/schema'
import { checkAccess, listBranches, tokenFor } from '@/lib/github'
import { InstallationGone, installationToken } from '@/lib/github-app'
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
const RECONNECT =
  'Guardian is not connected to that GitHub account. Connect GitHub again and retry.'

/** Only installations saved by the connect callback may mint tokens: their ids are guessable. */
async function isSavedInstallation(installationId: number): Promise<boolean> {
  const [saved] = await (await getDb())
    .select({ id: githubInstallations.id })
    .from(githubInstallations)
    .where(eq(githubInstallations.installationId, installationId))
    .limit(1)
  return Boolean(saved)
}

export type BranchList = { ok: true; branches: string[] } | { ok: false }

const branchQuery = z.object({
  installationId: z.number().int().positive(),
  repo: z.string().trim().min(1),
})

/** Branches for the New run picker; `ok: false` means the form falls back to typing the name. */
export async function loadBranches(installationId: number, repo: string): Promise<BranchList> {
  const parsed = branchQuery.safeParse({ installationId, repo })
  if (!parsed.success) return { ok: false }
  const name = normaliseRepo(parsed.data.repo)
  if (!name || !(await isSavedInstallation(parsed.data.installationId))) return { ok: false }
  let token: string
  try {
    token = await installationToken(parsed.data.installationId)
  } catch (error) {
    if (error instanceof InstallationGone) return { ok: false }
    throw error
  }
  const branches = await listBranches(name, token)
  return branches ? { ok: true, branches } : { ok: false }
}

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
  const db = await getDb()
  // Only an installation saved by the connect callback may be used: installation ids are guessable,
  // and any installation of this app would otherwise mint a token for someone else's repositories.
  if (installationId && !(await isSavedInstallation(installationId)))
    return { values, message: RECONNECT }
  let token: string
  try {
    token = await tokenFor(installationId)
  } catch (error) {
    if (error instanceof InstallationGone) return { values, message: RECONNECT }
    throw error
  }
  const access = await checkAccess(repo, parsed.data.branch, token)
  if (!access.ok) return { values, fieldErrors: { [access.field]: access.message } }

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
