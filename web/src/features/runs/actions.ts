'use server'
import 'server-only'
import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { githubInstallations, repos, runs, users } from '@/db/schema'
import { isGitHubAppConfigured } from '@/lib/env'
import { checkAccess, listBranches, tokenFor } from '@/lib/github'
import { InstallationGone, installationToken } from '@/lib/github-app'
import { normaliseRepo } from '@/lib/repo-name'
import { routes } from '@/lib/routes'
import { requireUser } from '@/lib/session'
import { ringWorker } from '@/lib/worker'

export type StartRunState = {
  fieldErrors?: { repo?: string; branch?: string; notifyEmail?: string }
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

const notifyEmail = z.email().trim().max(254)

const ACTIVE_RUN_INDEX = 'runs_one_active_per_repo'
const RECONNECT =
  'Guardian is not connected to that GitHub account. Connect GitHub again and retry.'

/**
 * Only installations this user connected may mint tokens: installation ids are guessable, and the
 * connect callback saves one only after GitHub confirms the user can reach it.
 */
async function isSavedInstallation(userId: number, installationId: number): Promise<boolean> {
  const [saved] = await (await getDb())
    .select({ id: githubInstallations.id })
    .from(githubInstallations)
    .where(
      and(
        eq(githubInstallations.userId, userId),
        eq(githubInstallations.installationId, installationId),
      ),
    )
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
  const user = await requireUser()
  const parsed = branchQuery.safeParse({ installationId, repo })
  if (!parsed.success) return { ok: false }
  const name = normaliseRepo(parsed.data.repo)
  if (!name || !(await isSavedInstallation(user.id, parsed.data.installationId)))
    return { ok: false }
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
  const user = await requireUser()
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
  const notify = formData.get('notify') === 'on'
  const email = notifyEmail.safeParse(formData.get('notifyEmail') ?? '')
  if (notify && !email.success)
    return {
      values,
      fieldErrors: { notifyEmail: 'Enter an email address, for example you@example.com.' },
    }

  const { installationId } = parsed.data
  const db = await getDb()
  // Only an installation saved by the connect callback may be used: installation ids are guessable,
  // and any installation of this app would otherwise mint a token for someone else's repositories.
  // With the GitHub App, a run needs one of the user's own connections; the server token is local-only.
  if (installationId === null && (await isGitHubAppConfigured()))
    return { values, message: RECONNECT }
  if (installationId && !(await isSavedInstallation(user.id, installationId)))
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
      .values({ userId: user.id, repoId: saved.id, branch: parsed.data.branch })
      .returning({ id: runs.id })
    if (!run) throw new Error('Queuing the run returned no row.')
    runId = run.id
    // The choice sticks for the user's next runs; turning it off keeps the address for later.
    await db
      .update(users)
      .set(email.success ? { notifyByEmail: notify, email: email.data } : { notifyByEmail: notify })
      .where(eq(users.id, user.id))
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
