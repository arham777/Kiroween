import {
  ArrowUpRightIcon,
  CheckIcon,
  CircleDashedIcon,
  CircleNotchIcon,
  ClockIcon,
  GitBranchIcon,
  GitCommitIcon,
} from '@phosphor-icons/react/ssr'
import { Icon } from '@/components/ui/icon'
import { formatWhen } from '@/lib/format'
import { routes } from '@/lib/routes'
import { LiveLog } from './live-log'
import type { RunDetail } from './queries'
import { ReportButton } from './report-button'
import type { Report } from './report-content'
import { ReportView } from './report-view'
import { RunWorkspace } from './run-workspace'
import { TERMINAL_STATUSES } from './status'

const STAGE_ORDER = ['ingest', 'detect', 'fix', 'pr'] as const
const STATE_ICON = { done: CheckIcon, active: CircleNotchIcon, waiting: CircleDashedIcon }
type StageState = keyof typeof STATE_ICON

function stageState(run: RunDetail, stage: (typeof STAGE_ORDER)[number]): StageState {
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
      name: 'Ingestion',
      stage: 'ingest',
      value: stats.files ?? '—',
      unit: 'files',
      note:
        stats.rules !== undefined
          ? `${stats.rules} rules learned, ${stats.ingest_s ?? 0} s`
          : 'Cloning',
      bar: [['done', stats.files ? 1 : 0]],
    },
    {
      name: 'Detection',
      stage: 'detect',
      value: stats.found ?? '—',
      unit: 'violations',
      note:
        stats.detect_s !== undefined
          ? `${run.violations.filter((v) => v.severity === 'critical').length} critical, ${stats.detect_s} s`
          : 'Semgrep and Bandit',
      bar: [['done', stats.found !== undefined ? 1 : 0]],
    },
    {
      name: 'Patches',
      stage: 'fix',
      value: patched,
      unit: `of ${run.violations.length}`,
      note: `${count('patching')} in progress`,
      bar: [
        ['done', patched / total],
        ['live', count('patching') / total],
      ],
    },
    {
      name: 'Sandbox',
      stage: 'fix',
      value: verified,
      unit: 'passed',
      note: `${failed} failed, ${count('testing')} running`,
      bar: [
        ['done', verified / total],
        ['fail', failed / total],
        ['live', count('testing') / total],
      ],
    },
    {
      name: 'Pull request',
      stage: 'pr',
      value: run.prNumber ? `#${run.prNumber}` : '—',
      unit: '',
      note: run.prUrl ? 'Opened' : `${verified} fixes ready`,
      bar: [['done', run.prNumber ? 1 : 0]],
    },
  ] as const
  return (
    <section className="pipeline" aria-label="Pipeline">
      {stages.map((s) => {
        const state = stageState(run, s.stage)
        return (
          <div className="stage" data-state={state} key={s.name}>
            <div className="stage-head">
              {s.name}
              <Icon glyph={STATE_ICON[state]} className="icon state-icon" />
              <span className="visually-hidden">{state}</span>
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
        <h2 id="pr-heading">Pull request</h2>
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
        {run.prUrl && (
          <a className="btn btn-primary" href={run.prUrl} target="_blank" rel="noopener noreferrer">
            <Icon glyph={ArrowUpRightIcon} />
            View pull request #{run.prNumber}
          </a>
        )}
      </div>
    </section>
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
        {report && (
          <div className="title-actions">
            <ReportButton
              report={<ReportView report={report} />}
              pdfHref={routes.runReportPdf(run.id)}
              fileName={report.fileName}
            />
          </div>
        )}
      </div>
      <Pipeline run={run} />
      <div className="workspace">
        <div className="col">
          <RunWorkspace violations={run.violations} />
        </div>
        <div className="col">
          <PullRequestCard run={run} />
          <LiveLog runId={run.id} isDone={TERMINAL_STATUSES.includes(run.status)} />
        </div>
      </div>
    </>
  )
}
