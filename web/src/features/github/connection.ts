import 'server-only'
import { desc } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { githubInstallations } from '@/db/schema'
import { isGitHubAppConfigured } from '@/lib/env'
import {
  getInstallation,
  type InstalledRepo,
  listInstalledRepos,
  manageUrl,
} from '@/lib/github-app'

// Not a server action on purpose: saving an installation is only reachable from the install callback
// route, after the state check, never as a public action endpoint.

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

export async function getConnection(): Promise<Connection> {
  if (!(await isGitHubAppConfigured())) return { kind: 'unconfigured' }
  const [latest] = await (await getDb())
    .select()
    .from(githubInstallations)
    .orderBy(desc(githubInstallations.id))
    .limit(1)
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
  | { kind: 'token' }
  | { kind: 'disconnected' }
  | { kind: 'connected'; login: string; manageUrl: string }

/** Who the screens are scoped to, from the database only: the frame shows it on every page. */
export async function getAccount(): Promise<Account> {
  if (!(await isGitHubAppConfigured())) return { kind: 'token' }
  const [latest] = await (await getDb())
    .select()
    .from(githubInstallations)
    .orderBy(desc(githubInstallations.id))
    .limit(1)
  if (!latest) return { kind: 'disconnected' }
  return {
    kind: 'connected',
    login: latest.accountLogin,
    manageUrl: manageUrl(latest.installationId),
  }
}

/** Saves an installation after GitHub confirms it belongs to this app. Returns false when it does not. */
export async function saveInstallation(installationId: number): Promise<boolean> {
  const installation = await getInstallation(installationId)
  if (!installation) return false
  await (await getDb())
    .insert(githubInstallations)
    .values({ installationId, accountLogin: installation.accountLogin })
    .onConflictDoUpdate({
      target: githubInstallations.installationId,
      set: { accountLogin: installation.accountLogin },
    })
  return true
}
