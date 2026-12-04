import 'server-only'
import { and, asc, count, desc, eq, gt, inArray } from 'drizzle-orm'
import { getDb } from '@/db/client'
import {
  llmCalls,
  patchAttempts,
  repos,
  rules,
  runEvents,
  runs,
  severity as severityEnum,
  violations,
} from '@/db/schema'
import { requireUser } from '@/lib/session'
import { NEEDS_YOU, SHORT_OF_SHIPPING, shortfallReason, TERMINAL_STATUSES } from './status'

const SEVERITIES = severityEnum.enumValues
type Severity = (typeof SEVERITIES)[number]
/** How many runs the Overview's chart draws, oldest on the left. */
const HISTORY = 12

// Every read is scoped to the signed-in user; another user's run reads as "not found".

export async function listRuns() {
  const user = await requireUser()
  const db = await getDb()
  const rows = await db
    .select({ run: runs, repo: repos.fullName })
    .from(runs)
    .innerJoin(repos, eq(repos.id, runs.repoId))
    .where(eq(runs.userId, user.id))
    .orderBy(desc(runs.id))
    .limit(100)
  const ids = rows.map((r) => r.run.id)
  const found = ids.length
    ? await db
        .select({
          id: violations.id,
          runId: violations.runId,
          status: violations.status,
          severity: violations.severity,
          title: violations.title,
          filePath: violations.filePath,
          skipReason: violations.skipReason,
        })
        .from(violations)
        .where(inArray(violations.runId, ids))
    : []
  return rows.map(({ run, repo }) => {
    const mine = found.filter((v) => v.runId === run.id)
    return {
      ...run,
      repo,
      found: mine.length,
      verified: mine.filter((v) => v.status === 'verified').length,
      failed: mine.filter((v) => v.status === 'failed').length,
      live: mine.filter((v) => v.status === 'patching' || v.status === 'testing').length,
      skipped: mine.filter((v) => v.status === 'skipped').length,
      bySeverity: Object.fromEntries(
        SEVERITIES.map((level) => [level, mine.filter((v) => v.severity === level).length]),
      ) as Record<Severity, number>,
      criticalOpen: mine.filter((v) => v.severity === 'critical' && v.status !== 'verified'),
      reason: SHORT_OF_SHIPPING.includes(run.status)
        ? shortfallReason(
            run.error,
            mine.map((v) => v.skipReason),
          )
        : null,
    }
  })
}

/** Each repository's newest run, newest activity first: the Overview's rows and totals (ui-design §11.2a). */
export async function getOverview() {
  const all = await listRuns()
  const repoIds = [...new Set(all.map((r) => r.repoId))]
  const learned = repoIds.length
    ? await (await getDb())
        .select({
          text: rules.text,
          enabled: rules.enabled,
          repoId: rules.repoId,
          sourcePath: rules.sourcePath,
        })
        .from(rules)
        .where(inArray(rules.repoId, repoIds))
        .orderBy(asc(rules.id))
    : []
  const latest = all.filter((run, index) => all.findIndex((r) => r.repoId === run.repoId) === index)
  const sum = (pick: (run: RunSummary) => number) => latest.reduce((n, run) => n + pick(run), 0)
  return {
    latest,
    hasRuns: all.length > 0,
    found: sum((r) => r.found),
    verified: sum((r) => r.verified),
    failed: sum((r) => r.failed),
    skipped: sum((r) => r.skipped),
    bySeverity: Object.fromEntries(
      SEVERITIES.map((level) => [level, sum((r) => r.bySeverity[level])]),
    ) as Record<Severity, number>,
    history: all.slice(0, HISTORY).reverse(),
    merged: all.filter((r) => r.status === 'merged').length,
    closed: all.filter((r) => r.status === 'closed').length,
    pullRequests: all.filter((r) => r.prNumber !== null).length,
    waitingReview: all.filter((r) => r.status === 'review' || r.status === 'ready'),
    shortfalls: latest.filter((r) => SHORT_OF_SHIPPING.includes(r.status)),
    criticalOpen: latest.flatMap((r) => r.criticalOpen.map((v) => ({ ...v, repo: r.repo }))),
    rules: learned,
  }
}

export async function countNeedsYou(): Promise<number> {
  const user = await requireUser()
  const [row] = await (await getDb())
    .select({ n: count() })
    .from(runs)
    .where(and(eq(runs.userId, user.id), inArray(runs.status, [...NEEDS_YOU])))
  return row?.n ?? 0
}

export async function getRun(id: number) {
  const user = await requireUser()
  const db = await getDb()
  const [row] = await db
    .select({ run: runs, repo: repos.fullName })
    .from(runs)
    .innerJoin(repos, eq(repos.id, runs.repoId))
    .where(and(eq(runs.id, id), eq(runs.userId, user.id)))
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

/** True when the run is the signed-in user's: the events route checks this before it streams. */
export async function isMyRun(runId: number): Promise<boolean> {
  const user = await requireUser()
  const [row] = await (await getDb())
    .select({ id: runs.id })
    .from(runs)
    .where(and(eq(runs.id, runId), eq(runs.userId, user.id)))
  return Boolean(row)
}

/** Unscoped: the events route calls it only after isMyRun. */
export async function eventsAfter(runId: number, afterId: number) {
  return (await getDb())
    .select()
    .from(runEvents)
    .where(and(eq(runEvents.runId, runId), gt(runEvents.id, afterId)))
    .orderBy(asc(runEvents.id))
    .limit(200)
}

/** Unscoped, like eventsAfter: called only after isMyRun. */
export async function isRunTerminal(runId: number): Promise<boolean> {
  const [row] = await (await getDb())
    .select({ status: runs.status })
    .from(runs)
    .where(eq(runs.id, runId))
  return !row || TERMINAL_STATUSES.includes(row.status)
}

/** Extra facts the report states. Unscoped: callers pass a run that getRun already returned. */
export async function getReportContext(repoId: number, runId: number) {
  const db = await await getDb()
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
