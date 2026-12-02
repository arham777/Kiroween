import 'server-only'
import { and, asc, desc, eq, gt, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { llmCalls, patchAttempts, repos, rules, runEvents, runs, violations } from '@/db/schema'
import { TERMINAL_STATUSES } from './status'

export async function listRuns() {
  const db = getDb()
  const rows = await db
    .select({ run: runs, repo: repos.fullName })
    .from(runs)
    .innerJoin(repos, eq(repos.id, runs.repoId))
    .orderBy(desc(runs.id))
    .limit(100)
  const ids = rows.map((r) => r.run.id)
  const counts = ids.length
    ? await db
        .select({ runId: violations.runId, status: violations.status })
        .from(violations)
        .where(inArray(violations.runId, ids))
    : []
  return rows.map(({ run, repo }) => {
    const mine = counts.filter((c) => c.runId === run.id)
    return {
      ...run,
      repo,
      found: mine.length,
      verified: mine.filter((c) => c.status === 'verified').length,
      failed: mine.filter((c) => c.status === 'failed').length,
      live: mine.filter((c) => c.status === 'patching' || c.status === 'testing').length,
    }
  })
}

export async function getRun(id: number) {
  const db = getDb()
  const [row] = await db
    .select({ run: runs, repo: repos.fullName })
    .from(runs)
    .innerJoin(repos, eq(repos.id, runs.repoId))
    .where(eq(runs.id, id))
  if (!row) return null
  const found = await db
    .select()
    .from(violations)
    .where(eq(violations.runId, id))
    .orderBy(asc(violations.id))
  const attempts = found.length
    ? await db
        .select()
        .from(patchAttempts)
        .where(
          inArray(
            patchAttempts.violationId,
            found.map((v) => v.id),
          ),
        )
        .orderBy(desc(patchAttempts.attempt))
    : []
  return {
    ...row.run,
    repo: row.repo,
    violations: found.map((v) => ({
      ...v,
      latestAttempt: attempts.find((a) => a.violationId === v.id) ?? null,
      attempts: attempts.filter((a) => a.violationId === v.id).length,
    })),
  }
}

export type RunDetail = NonNullable<Awaited<ReturnType<typeof getRun>>>
export type RunSummary = Awaited<ReturnType<typeof listRuns>>[number]

export async function eventsAfter(runId: number, afterId: number) {
  return getDb()
    .select()
    .from(runEvents)
    .where(and(eq(runEvents.runId, runId), gt(runEvents.id, afterId)))
    .orderBy(asc(runEvents.id))
    .limit(200)
}

export async function isRunTerminal(runId: number): Promise<boolean> {
  const [row] = await getDb().select({ status: runs.status }).from(runs).where(eq(runs.id, runId))
  return !row || TERMINAL_STATUSES.includes(row.status)
}

/** Extra facts the report states: the rules the run checked and how many model calls it made. */
export async function getReportContext(repoId: number, runId: number) {
  const db = getDb()
  const [learned, calls] = await Promise.all([
    db
      .select({ text: rules.text, sourcePath: rules.sourcePath })
      .from(rules)
      .where(and(eq(rules.repoId, repoId), eq(rules.enabled, true)))
      .orderBy(asc(rules.id)),
    db.select({ ok: llmCalls.ok }).from(llmCalls).where(eq(llmCalls.runId, runId)),
  ])
  return { rules: learned, modelCalls: calls.length }
}
