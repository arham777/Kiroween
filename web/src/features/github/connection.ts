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
  | { kind: 'disconnected' }
  | {
      kind: 'connected'
      installationId: number
      accountLogin: string
      manageUrl: string
      repos: InstalledRepo[]
    }

export async function getConnection(): Promise<Connection> {
  if (!isGitHubAppConfigured()) return { kind: 'unconfigured' }
  const [latest] = await getDb()
    .select()
    .from(githubInstallations)
    .orderBy(desc(githubInstallations.id))
    .limit(1)
  if (!latest) return { kind: 'disconnected' }
  const repos = await listInstalledRepos(latest.installationId)
  return {
    kind: 'connected',
    installationId: latest.installationId,
    accountLogin: latest.accountLogin,
    manageUrl: manageUrl(latest.installationId),
    repos,
  }
}

/** Saves an installation after GitHub confirms it belongs to this app. Returns false when it does not. */
export async function saveInstallation(installationId: number): Promise<boolean> {
  const installation = await getInstallation(installationId)
  if (!installation) return false
  await getDb()
    .insert(githubInstallations)
    .values({ installationId, accountLogin: installation.accountLogin })
    .onConflictDoUpdate({
      target: githubInstallations.installationId,
      set: { accountLogin: installation.accountLogin },
    })
  return true
}
