import 'server-only'
import { desc, eq, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { githubInstallations, sessions, users } from '@/db/schema'
import { isGitHubAppConfigured } from '@/lib/env'
import {
  type GitHubUser,
  type InstalledRepo,
  listInstalledRepos,
  manageUrl,
} from '@/lib/github-app'
import { currentUser, requireUser } from '@/lib/session'

// Not server actions on purpose: saving a user or an installation is only reachable from the OAuth
// callback route, after the state check and GitHub's own answer, never as a public action endpoint.

/** Ties GitHub's redirect after installing back to the browser that started it. */
export const INSTALL_STATE_COOKIE = 'guardian-github-state'

export type Connection =
  | { kind: 'unconfigured' }
  /** `gone`: a saved installation GitHub no longer knows, so the person must connect again. */
  | { kind: 'disconnected'; problem?: 'gone' }
  | {
      kind: 'connected'
      installationId: number
      accountLogin: string
      manageUrl: string
      repos: InstalledRepo[]
    }

async function latestInstallation(userId: number) {
  const [latest] = await (await getDb())
    .select()
    .from(githubInstallations)
    .where(eq(githubInstallations.userId, userId))
    .orderBy(desc(githubInstallations.id))
    .limit(1)
  return latest
}

export async function getConnection(): Promise<Connection> {
  if (!(await isGitHubAppConfigured())) return { kind: 'unconfigured' }
  const latest = await latestInstallation((await requireUser()).id)
  if (!latest) return { kind: 'disconnected' }
  const repos = await listInstalledRepos(latest.installationId)
  if (!repos) return { kind: 'disconnected', problem: 'gone' }
  return {
    kind: 'connected',
    installationId: latest.installationId,
    accountLogin: latest.accountLogin,
    manageUrl: manageUrl(latest.installationId),
    repos,
  }
}

export type Account =
  | { kind: 'signed-out' }
  | { kind: 'signed-in'; login: string; manageUrl: string | null }

/** Who is signed in and where they manage GitHub access: the frame shows it on every page. */
export async function getAccount(): Promise<Account> {
  const user = await currentUser()
  if (!user) return { kind: 'signed-out' }
  const latest = await latestInstallation(user.id)
  return {
    kind: 'signed-in',
    login: user.login,
    manageUrl: latest ? manageUrl(latest.installationId) : null,
  }
}

/** Creates or refreshes the user GitHub just vouched for. */
export async function saveUser(person: GitHubUser): Promise<number> {
  const [saved] = await (await getDb())
    .insert(users)
    .values(person)
    .onConflictDoUpdate({
      target: users.githubId,
      set: { login: person.login, email: person.email },
    })
    .returning({ id: users.id })
  if (!saved) throw new Error('Saving the signed-in user returned no row.')
  return saved.id
}

/** Saves an installation for a user; the caller has already confirmed with GitHub that they can reach it. */
export async function saveInstallation(
  userId: number,
  installation: { installationId: number; accountLogin: string },
): Promise<void> {
  await (await getDb())
    .insert(githubInstallations)
    .values({ userId, ...installation })
    .onConflictDoUpdate({
      target: [githubInstallations.userId, githubInstallations.installationId],
      set: { accountLogin: installation.accountLogin },
    })
}

/** The person revoked Guardian on GitHub: every browser they signed in with is signed out. Runs are kept. */
export async function endSessionsOf(githubId: number): Promise<void> {
  const db = await getDb()
  const owner = db.select({ id: users.id }).from(users).where(eq(users.githubId, githubId))
  await db.delete(sessions).where(inArray(sessions.userId, owner))
}

/** The app was uninstalled (or suspended) on GitHub: no one may start runs through it any more. */
export async function forgetInstallation(installationId: number): Promise<void> {
  await (await getDb())
    .delete(githubInstallations)
    .where(eq(githubInstallations.installationId, installationId))
}
