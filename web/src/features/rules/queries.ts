import 'server-only'
import { and, asc, count, eq, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { repos, rules, runs } from '@/db/schema'
import { requireUser } from '@/lib/session'

/** The repositories this user has run Guardian on: the only rules they see or change. */
export async function myRepoIds(): Promise<number[]> {
  const user = await requireUser()
  const rows = await (await getDb())
    .selectDistinct({ repoId: runs.repoId })
    .from(runs)
    .where(eq(runs.userId, user.id))
  return rows.map((r) => r.repoId)
}

/** The user's learned rules, grouped by repository. */
export async function listRules() {
  const repoIds = await myRepoIds()
  if (repoIds.length === 0) return []
  const rows = await (await getDb())
    .select({ rule: rules, repo: repos.fullName })
    .from(rules)
    .innerJoin(repos, eq(repos.id, rules.repoId))
    .where(inArray(rules.repoId, repoIds))
    .orderBy(asc(repos.fullName), asc(rules.id))
  const byRepo = new Map<string, (typeof rows)[number]['rule'][]>()
  for (const { rule, repo } of rows) byRepo.set(repo, [...(byRepo.get(repo) ?? []), rule])
  return [...byRepo].map(([repo, list]) => ({ repo, rules: list }))
}

export type RepoRules = Awaited<ReturnType<typeof listRules>>[number]

export async function countRulesOn(): Promise<number> {
  const repoIds = await myRepoIds()
  if (repoIds.length === 0) return 0
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(rules)
    .where(and(inArray(rules.repoId, repoIds), eq(rules.enabled, true)))
  return row?.n ?? 0
}
