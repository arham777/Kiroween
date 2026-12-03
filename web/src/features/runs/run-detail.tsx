import {
  ArrowUpRightIcon,
  CheckIcon,
  CircleDashedIcon,
  CircleNotchIcon,
  ClockIcon,
  GitBranchIcon,
  GitCommitIcon,
  InfoIcon,
  MinusCircleIcon,
  XCircleIcon,
} from '@phosphor-icons/react/ssr'
import { Icon } from '@/components/ui/icon'
import { formatWhen } from '@/lib/format'
import { routes } from '@/lib/routes'
import { RUN_CARD, STAGE_NAMES } from './labels'
import { LiveLog } from './live-log'
import type { RunDetail } from './queries'
import { ReportButton } from './report-button'
import type { Report } from './report-content'
import { ReportView } from './report-view'
import { RunWorkspace } from './run-workspace'
import { SHORT_OF_SHIPPING, shortfallReason, TERMINAL_STATUSES, VIOLATION_STATUS } from './status'

const STAGE_ORDER = ['ingest', 'detect', 'fix', 'pr'] as const
const STATE_ICON = {
  done: CheckIcon,
  active: CircleNotchIcon,
  waiting: CircleDashedIcon,
  'not-reached': MinusCircleIcon,
}
const STATE_LABEL = {
  done: 'done',
  active: 'in progress',
  waiting: 'waiting',
  'not-reached': 'not reached',
}
type StageState = keyof typeof STATE_ICON

function stageState(
  run: RunDetail,
  stage: (typeof STAGE_ORDER)[number],
  producedNothing: boolean,
): StageState {
  // A finished stage that made nothing (no PR because no fix passed) never shows a check (ui-design §10.6).
  if (TERMINAL_STATUSES.includes(run.status) && producedNothing) return 'not-reached'
  if (TERMINAL_STATUSES.includes(run.status) && run.status !== 'error') return 'done'
  if (run.status === 'queued' || !run.stage) return 'waiting'
  const current = STAGE_ORDER.indexOf(run.stage)
  const mine = STAGE_ORDER.indexOf(stage)
  if (mine < current) return 'done'
  return mine === current && run.status === 'running' ? 'active' : 'waiting'
}

function Finding({ run }: { run: RunDetail }) {
  const total = run.violations.length
  const critical = run.violations.filter((v) => v.severity === 'critical').length
  const verified = run.violations.filter((v) => v.status === 'verified').length
  const failed = run.violations.filter((v) => v.status === 'failed').length
  if (run.status === 'queued')
    return <p className="finding">Waiting for the worker to pick this run up.</p>
  if (run.status === 'error') return <p className="finding bad">{run.error}</p>
  if (run.status === 'clean') return <p className="finding">No violations found on this branch.</p>
  if (total === 0) return <p className="finding">Reading the repository and learning its rules.</p>
  return (
    <p className="finding">
      {total} violations
      {critical > 0 && (
        <>
          , <strong>{critical} critical</strong>
        </>
      )}
      . {verified} fixes passed the sandbox
      {failed > 0 && `; ${failed} failed their tests and need a person`}.
    </p>
  )
}

function Pipeline({ run }: { run: RunDetail }) {
  const stats = run.stats
  const total = run.violations.length || 1
  const count = (...statuses: string[]) =>
    run.violations.filter((v) => statuses.includes(v.status)).length
  const patched = count('testing', 'verified', 'failed')
  const verified = count('verified')
  const failed = count('failed')
  const stages = [
    {
      name: STAGE_NAMES[0],
      stage: 'ingest',
      value: stats.files ?? '—',
      unit: 'files',
      note:
        stats.rules !== undefined
          ? `${stats.rules} rules learned, ${stats.ingest_s ?? 0} s`
          : 'Cloning',
      bar: [['done', stats.files ? 1 : 0]],
      empty: !stats.files,
    },
    {
      name: STAGE_NAMES[1],
      stage: 'detect',
      value: stats.found ?? '—',
      unit: 'violations',
      note:
        stats.detect_s !== undefined
          ? `${run.violations.filter((v) => v.severity === 'critical').length} critical, ${stats.detect_s} s`
          : 'Semgrep and Bandit',
      bar: [['done', stats.found !== undefined ? 1 : 0]],
      empty: stats.found === undefined,
    },
    {
      name: STAGE_NAMES[2],
      stage: 'fix',
      value: patched,
      unit: `of ${run.violations.length}`,
      note: `${count('patching')} in progress`,
      bar: [
        ['done', patched / total],
        ['live', count('patching') / total],
      ],
      empty: run.violations.length > 0 && patched === 0,
    },
    {
      name: STAGE_NAMES[3],
      stage: 'fix',
      value: verified,
      unit: 'passed',
      note: `${failed} failed, ${count('testing')} running`,
      bar: [
        ['done', verified / total],
        ['fail', failed / total],
        ['live', count('testing') / total],
      ],
      empty: run.violations.length > 0 && verified + failed === 0,
    },
    {
      name: STAGE_NAMES[4],
      stage: 'pr',
      value: run.prNumber ? `#${run.prNumber}` : '—',
      unit: '',
      note: run.prUrl
        ? 'Opened'
        : run.status === 'clean'
          ? 'Nothing to fix'
          : TERMINAL_STATUSES.includes(run.status)
            ? 'None: no fix passed'
            : `${verified} fixes ready`,
      bar: [['done', run.prNumber ? 1 : 0]],
      empty: !run.prNumber,
    },
  ] as const
  return (
    <section className="pipeline" aria-label="Pipeline">
      {stages.map((s) => {
        const state = stageState(run, s.stage, s.empty)
        return (
          <div className="stage" data-state={state} key={s.name}>
            <div className="stage-head">
              {s.name}
              <Icon glyph={STATE_ICON[state]} className="icon state-icon" />
              <span className="visually-hidden">{STATE_LABEL[state]}</span>
            </div>
            <div className="stage-value num">
              {s.value}
              <span className="unit">{s.unit}</span>
            </div>
            <div className="stage-note num">{s.note}</div>
            <div className="bar" aria-hidden="true">
              {s.bar.map(([kind, fraction]) =>
                fraction > 0 ? (
                  <i key={kind} className={kind} style={{ width: `${fraction * 100}%` }} />
                ) : null,
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}

function PullRequestCard({ run }: { run: RunDetail }) {
  const verified = run.violations.filter((v) => v.status === 'verified')
  const files = new Set(verified.map((v) => v.filePath)).size
  const tests = Math.max(0, ...verified.map((v) => v.latestAttempt?.testsPassed ?? 0))
  return (
    <section className="well" aria-labelledby="pr-heading">
      <div className="well-head">
        <h2 id="pr-heading">{RUN_CARD.pullRequest}</h2>
        <div className="aside">{run.prUrl ? 'Open' : 'Draft'}</div>
      </div>
      <div className="pr-body">
        <div>
          <div className="pr-title">
            {run.prTitle ?? 'Fixes that pass the sandbox gather here.'}
          </div>
          <div className="pr-branch">
            <Icon glyph={GitBranchIcon} />
            <code>{run.fixBranch ?? `guardian/run-${run.id}`}</code>
          </div>
        </div>
        <div className="facts">
          <div className="fact">
            <div className="k">Fixes</div>
            <div className="v num">
              {verified.length}
              <span className="unit">of {run.violations.length}</span>
            </div>
          </div>
          <div className="fact">
            <div className="k">Files</div>
            <div className="v num">{files}</div>
          </div>
          <div className="fact">
            <div className="k">Tests</div>
            <div className="v num">
              {tests}
              <span className="unit">passed</span>
            </div>
          </div>
        </div>
        <ul className="included" aria-label="What the pull request holds">
          {run.violations.map((v) => (
            <li key={v.id} className={v.status === 'verified' ? undefined : 'left'}>
              <Icon glyph={v.status === 'verified' ? CheckIcon : MinusCircleIcon} />
              <span>
                {v.status === 'verified'
                  ? v.title
                  : `Left out (${VIOLATION_STATUS[v.status].toLowerCase()}): ${v.title}`}
              </span>
            </li>
          ))}
        </ul>
        {run.prUrl && (
          <a className="text-link" href={run.prUrl} target="_blank" rel="noopener noreferrer">
            Open #{run.prNumber} on GitHub
            <Icon glyph={ArrowUpRightIcon} />
          </a>
        )}
      </div>
    </section>
  )
}

/** Why a run did not ship every fix, quoted from its own data (ui-design §11.2b). */
function OutcomeNotice({ run }: { run: RunDetail }) {
  if (!TERMINAL_STATUSES.includes(run.status)) return null
  const found = run.violations.length
  const verified = run.violations.filter((v) => v.status === 'verified').length
  const isShort = SHORT_OF_SHIPPING.includes(run.status)
  if (!isShort && verified === found) return null
  const reason = shortfallReason(
    run.error,
    run.violations.map((v) => v.skipReason),
  )
  const skipped = run.violations.filter((v) => v.status === 'skipped').length
  const failed = run.violations.filter((v) => v.status === 'failed').length
  const head =
    run.status === 'error'
      ? 'The run stopped before it finished.'
      : isShort
        ? 'No fix passed, so no pull request was opened.'
        : `${verified} of ${found} fixes shipped${run.prNumber ? ` in pull request #${run.prNumber}` : ''}.`
  const counts = [
    failed > 0 && `${failed} failed ${failed === 1 ? 'its' : 'their'} tests`,
    skipped > 0 && `${skipped} ${skipped === 1 ? 'was' : 'were'} skipped`,
  ].filter(Boolean)
  return (
    <div className="notice" data-tone={isShort ? 'bad' : undefined} role="status">
      <Icon glyph={isShort ? XCircleIcon : InfoIcon} />
      <p>
        <strong>{head}</strong>
        {counts.length > 0 && ` ${counts.join(', ')}.`}
        {reason && ` ${reason}`}
      </p>
    </div>
  )
}

export function RunDetailView({ run, report }: { run: RunDetail; report: Report | null }) {
  return (
    <>
      <div className="title-row">
        <div>
          <h1>
            {run.repo.split('/')[1]} <span className="run-id num">Run #{run.id}</span>
          </h1>
          <Finding run={run} />
          <div className="run-meta">
            <span>
              <Icon glyph={GitBranchIcon} />
              <code>{run.branch}</code>
            </span>
            {run.sha && (
              <span>
                <Icon glyph={GitCommitIcon} />
                <code>{run.sha.slice(0, 7)}</code>
              </span>
            )}
            <span className="num">
              <Icon glyph={ClockIcon} />
              Started {formatWhen(run.startedAt ?? run.createdAt)}
            </span>
          </div>
        </div>
        <div className="title-actions">
          {report && (
            <ReportButton
              report={<ReportView report={report} />}
              pdfHref={routes.runReportPdf(run.id)}
              fileName={report.fileName}
              isPrimary={!run.prUrl}
            />
          )}
          {run.prUrl && (
            <a
              className="btn btn-primary"
              href={run.prUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon glyph={ArrowUpRightIcon} />
              View pull request #{run.prNumber}
            </a>
          )}
        </div>
      </div>
      <OutcomeNotice run={run} />
      <Pipeline run={run} />
      {/* 1152 content = 400 list + 12 gap + 740 patch; then PR and log at 570 + 12 + 570 (ui-design §11.2b) */}
      <div className="review">
        <RunWorkspace violations={run.violations} />
      </div>
      <div className="below">
        <PullRequestCard run={run} />
        <LiveLog runId={run.id} isDone={TERMINAL_STATUSES.includes(run.status)} />
      </div>
    </>
  )
}
