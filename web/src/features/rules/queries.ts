import 'server-only'
import { asc, count, eq } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { repos, rules } from '@/db/schema'

/** Every learned rule, grouped by repository (one workspace until per-user sign-in). */
export async function listRules() {
  const rows = await (await getDb())
    .select({ rule: rules, repo: repos.fullName })
    .from(rules)
    .innerJoin(repos, eq(repos.id, rules.repoId))
    .orderBy(asc(repos.fullName), asc(rules.id))
  const byRepo = new Map<string, (typeof rows)[number]['rule'][]>()
  for (const { rule, repo } of rows) byRepo.set(repo, [...(byRepo.get(repo) ?? []), rule])
  return [...byRepo].map(([repo, list]) => ({ repo, rules: list }))
}

export type RepoRules = Awaited<ReturnType<typeof listRules>>[number]

export async function countRulesOn(): Promise<number> {
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(rules)
    .where(eq(rules.enabled, true))
  return row?.n ?? 0
}
