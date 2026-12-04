// The schema of record for web and worker (design.md §2.4, §5). The worker never alters it.
import { sql } from 'drizzle-orm'
import {
  bigint,
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const runStatus = pgEnum('run_status', [
  'queued',
  'running',
  'clean',
  'unfixed',
  'ready',
  'review',
  'merged',
  'closed',
  'error',
])
export const runStage = pgEnum('run_stage', ['ingest', 'detect', 'fix', 'pr'])
export const violationStatus = pgEnum('violation_status', [
  'queued',
  'patching',
  'testing',
  'verified',
  'failed',
  'skipped',
])
export const severity = pgEnum('severity', ['critical', 'high', 'medium', 'low'])
export const eventKind = pgEnum('event_kind', ['log', 'violation', 'run'])

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const repos = pgTable('repos', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull().unique(),
  // The GitHub App installation that grants access; null means the server's own GITHUB_TOKEN.
  installationId: bigint('installation_id', { mode: 'number' }),
  createdAt: createdAt(),
})

/** A person who signed in with GitHub. Their GitHub token is never stored. */
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  githubId: bigint('github_id', { mode: 'number' }).notNull().unique(),
  login: text('login').notNull(),
  // The primary verified address GitHub returned at sign-in; where finished-run emails go.
  email: text('email'),
  notifyByEmail: boolean('notify_by_email').notNull().default(true),
  createdAt: createdAt(),
})

/** A signed-in browser. `id` is the SHA-256 of the cookie's random token, so a leaked table signs no one in. */
export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user').on(t.userId)],
)

/** Where "Connect GitHub" was completed, per user: GitHub confirmed the user can reach the installation. */
export const githubInstallations = pgTable(
  'github_installations',
  {
    id: serial('id').primaryKey(),
    // Null only for rows saved before sign-in existed.
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    installationId: bigint('installation_id', { mode: 'number' }).notNull(),
    accountLogin: text('account_login').notNull(),
    createdAt: createdAt(),
  },
  // Two members of one organisation may both connect its installation.
  (t) => [uniqueIndex('github_installations_user_installation').on(t.userId, t.installationId)],
)

export const runs = pgTable(
  'runs',
  {
    id: serial('id').primaryKey(),
    // Who started the run; every screen shows only the signed-in user's runs. Null only for runs before sign-in.
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    repoId: integer('repo_id')
      .notNull()
      .references(() => repos.id, { onDelete: 'cascade' }),
    branch: text('branch').notNull(),
    sha: text('sha'),
    status: runStatus('status').notNull().default('queued'),
    stage: runStage('stage'),
    error: text('error'),
    stats: jsonb('stats').$type<Record<string, number>>().notNull().default({}),
    fixBranch: text('fix_branch'),
    prTitle: text('pr_title'),
    prBody: text('pr_body'),
    prNumber: integer('pr_number'),
    prUrl: text('pr_url'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    // Set by the worker when it claims the finished-run email, so each run is emailed at most once.
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    // One active run per repo (design.md §3.5).
    uniqueIndex('runs_one_active_per_repo')
      .on(t.repoId)
      .where(sql`${t.status} in ('queued', 'running')`),
    index('runs_user').on(t.userId),
  ],
)

export const rules = pgTable(
  'rules',
  {
    id: serial('id').primaryKey(),
    repoId: integer('repo_id')
      .notNull()
      .references(() => repos.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    sourcePath: text('source_path').notNull(),
    quote: text('quote').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('rules_repo_text').on(t.repoId, t.text)],
)

export const violations = pgTable(
  'violations',
  {
    id: serial('id').primaryKey(),
    runId: integer('run_id')
      .notNull()
      .references(() => runs.id, { onDelete: 'cascade' }),
    checker: text('checker').notNull(),
    ruleCode: text('rule_code').notNull(),
    fingerprint: text('fingerprint').notNull(),
    severity: severity('severity').notNull(),
    title: text('title').notNull(),
    filePath: text('file_path').notNull(),
    lineStart: integer('line_start').notNull(),
    lineEnd: integer('line_end').notNull(),
    explanation: text('explanation').notNull(),
    allowedPaths: text('allowed_paths').array().notNull(),
    status: violationStatus('status').notNull().default('queued'),
    skipReason: text('skip_reason'),
    createdAt: createdAt(),
  },
  (t) => [index('violations_run').on(t.runId), index('violations_fingerprint').on(t.fingerprint)],
)

export const patchAttempts = pgTable(
  'patch_attempts',
  {
    id: serial('id').primaryKey(),
    violationId: integer('violation_id')
      .notNull()
      .references(() => violations.id, { onDelete: 'cascade' }),
    attempt: integer('attempt').notNull(),
    diff: text('diff').notNull(),
    rootCause: text('root_cause').notNull(),
    filesChanged: text('files_changed').array().notNull(),
    ok: boolean('ok').notNull(),
    testsPassed: integer('tests_passed').notNull().default(0),
    testsFailed: integer('tests_failed').notNull().default(0),
    seconds: integer('seconds').notNull(),
    outputTail: text('output_tail').notNull(),
    createdAt: createdAt(),
  },
  (t) => [check('attempt_non_negative', sql`${t.attempt} >= 0`)],
)

export const runEvents = pgTable(
  'run_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    runId: integer('run_id')
      .notNull()
      .references(() => runs.id, { onDelete: 'cascade' }),
    kind: eventKind('kind').notNull(),
    stage: runStage('stage'),
    message: text('message').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index('run_events_run_id').on(t.runId, t.id)],
)

export const llmCalls = pgTable('llm_calls', {
  id: serial('id').primaryKey(),
  runId: integer('run_id').references(() => runs.id, { onDelete: 'cascade' }),
  task: text('task').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  tokensIn: integer('tokens_in').notNull().default(0),
  tokensOut: integer('tokens_out').notNull().default(0),
  ms: integer('ms').notNull(),
  ok: boolean('ok').notNull(),
  createdAt: createdAt(),
})

export type Run = typeof runs.$inferSelect
export type Violation = typeof violations.$inferSelect
export type PatchAttempt = typeof patchAttempts.$inferSelect
export type RunEvent = typeof runEvents.$inferSelect
export type RunStatus = (typeof runStatus.enumValues)[number]
