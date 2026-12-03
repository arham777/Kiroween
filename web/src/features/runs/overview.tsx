import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import {
  CaretRightIcon,
  CheckCircleIcon,
  GitPullRequestIcon,
  ListChecksIcon,
  PlusIcon,
  ShieldWarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { Icon } from '@/components/ui/icon'
import { formatWhen } from '@/lib/format'
import { routes } from '@/lib/routes'
import { FixesChart } from './fixes-chart'
import { KPI_LABEL, OVERVIEW_CARD } from './labels'
import type { getOverview, RunSummary } from './queries'
import { SeverityMark } from './severity-mark'
import { isUnfinished, LIST_REFRESH_MS, progressText } from './status'
import { StatusPill } from './status-pill'

type Overview = Awaited<ReturnType<typeof getOverview>>

const NEEDS_YOU_CAP = 4
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function Finding({ overview }: { overview: Overview }) {
  const waiting = overview.waitingReview.length
  const short = overview.shortfalls.length
  return (
    <p className="finding">
      {plural(overview.latest.length, 'repository', 'repositories')} watched.
      {waiting > 0 && (
        <>
          {' '}
          <strong>{plural(waiting, 'pull request', 'pull requests')} waiting for review</strong>
        </>
      )}
      {short > 0 && `${waiting > 0 ? ',' : ''} ${plural(short, 'run', 'runs')} with no fix`}
      {waiting === 0 && short === 0 ? ' Nothing waits on you.' : '.'}
    </p>
  )
}

type Tone = 'good' | 'bad' | undefined

/** A headline card (tweakcn): label and a badge, the figure, then a strong line and a quiet line. */
function Kpi({
  label,
  badge,
  badgeTone,
  value,
  unit,
  lead,
  leadGlyph,
  note,
  href,
}: {
  label: string
  badge: string
  badgeTone?: Tone
  value: number
  unit?: string
  lead: string
  leadGlyph: PhosphorIcon
  note: string
  href: string
}) {
  return (
    <Link className="kpi" href={href}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-badge" data-tone={badgeTone}>
          {badge}
        </span>
      </div>
      <div className="kpi-value num">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      <div className="kpi-lead">
        {lead}
        <Icon glyph={leadGlyph} />
      </div>
      <div className="kpi-note">{note}</div>
    </Link>
  )
}

function Kpis({ overview }: { overview: Overview }) {
  const { found, verified, failed, skipped, bySeverity, rules } = overview
  const passRate = found ? Math.round((verified / found) * 100) : 0
  const urgent = bySeverity.critical + bySeverity.high
  const rulesOn = rules.filter((r) => r.enabled).length
  const ruleFiles = new Set(rules.map((r) => `${r.repoId}:${r.sourcePath}`)).size
  const waiting = overview.waitingReview.length
  return (
    <section className="kpis" aria-label="Totals">
      <Kpi
        label={KPI_LABEL.found}
        badge={`${bySeverity.critical} critical`}
        badgeTone={bySeverity.critical > 0 ? 'bad' : undefined}
        value={found}
        lead={`${urgent} critical or high`}
        leadGlyph={ShieldWarningIcon}
        note={`Latest run of ${plural(overview.latest.length, 'repository', 'repositories')}`}
        href={routes.runs}
      />
      <Kpi
        label={KPI_LABEL.fixed}
        badge={`${passRate}% passed`}
        badgeTone={passRate > 0 ? 'good' : undefined}
        value={verified}
        unit={`of ${found}`}
        lead={failed ? `${plural(failed, 'fix', 'fixes')} failed tests` : 'No fix failed its tests'}
        leadGlyph={CheckCircleIcon}
        note={`${skipped} skipped with no safe fix`}
        href={routes.runs}
      />
      <Kpi
        label={KPI_LABEL.pulls}
        badge={`${waiting} open`}
        value={overview.pullRequests}
        lead={`${waiting} waiting for review`}
        leadGlyph={GitPullRequestIcon}
        note={`${overview.merged} merged, ${overview.closed} closed`}
        href={`${routes.runs}?tab=needs-you`}
      />
      <Kpi
        label={KPI_LABEL.rules}
        badge={`${rulesOn} on`}
        value={rules.length}
        lead={`${rulesOn} on, ${rules.length - rulesOn} off`}
        leadGlyph={ListChecksIcon}
        note={`From ${plural(ruleFiles, 'file', 'files')} in your repositories`}
        href={routes.rules}
      />
    </section>
  )
}

function Card({
  id,
  title,
  aside,
  className,
  children,
}: {
  id: string
  title: string
  aside?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={className ? `well ${className}` : 'well'} aria-labelledby={id}>
      <div className="well-head">
        <h2 id={id}>{title}</h2>
        {aside && <div className="aside">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

const SEVERITY_ROWS = ['critical', 'high', 'medium', 'low'] as const

function BySeverity({ overview }: { overview: Overview }) {
  const total = overview.found
  return (
    <Card id="sev-title" title={OVERVIEW_CARD.severity} aside="Latest runs">
      <ul className="sev-bars">
        {SEVERITY_ROWS.map((level) => {
          const n = overview.bySeverity[level]
          const share = total ? (n / total) * 100 : 0
          return (
            <li key={level}>
              <div className="sev-line">
                <SeverityMark severity={level} />
                <span className="num">
                  {n}
                  <span className="of"> · {Math.round(share)}%</span>
                </span>
              </div>
              <div className="meter" data-tone={level}>
                <i style={{ width: `${share}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function Repositories({ runs }: { runs: RunSummary[] }) {
  return (
    <Card id="repos-title" title={OVERVIEW_CARD.repos} aside={plural(runs.length, 'repo', 'repos')}>
      <ul className="repo-list">
        {runs.map((run) => {
          const [owner, name] = run.repo.split('/')
          const share = run.found ? (run.verified / run.found) * 100 : 0
          const progress = progressText(run)
          const settled = run.verified + run.failed + run.skipped
          return (
            <li key={run.repoId}>
              <Link className="repo-row" href={routes.run(run.id)}>
                <span className="repo-mark" aria-hidden="true">
                  {name?.slice(0, 1).toUpperCase()}
                </span>
                <span className="repo-main">
                  <span className="repo-line">
                    <span className="repo-name">
                      <span className="owner">{owner}/</span>
                      {name}
                    </span>
                    <StatusPill status={run.status} />
                  </span>
                  <span className="repo-line sub">
                    <span className="num">
                      <code>{run.branch}</code> · run #{run.id} · {formatWhen(run.createdAt)}
                    </span>
                    <span className="num">
                      {progress ??
                        (run.found ? `${run.verified} of ${run.found} fixed` : 'Nothing found')}
                    </span>
                  </span>
                  {progress ? (
                    <span className="meter" data-tone="live">
                      <i style={{ width: `${run.found ? (settled / run.found) * 100 : 0}%` }} />
                    </span>
                  ) : (
                    <span className="meter" data-tone="good">
                      <i style={{ width: `${share}%` }} />
                    </span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

type Need = {
  key: string
  href: string
  mark: ReactNode
  title: string
  sub: string
  when: string
}

function needsOf(overview: Overview): Need[] {
  const short = overview.shortfalls.map((run) => ({
    key: `run-${run.id}`,
    href: routes.run(run.id),
    mark: <Icon glyph={XCircleIcon} className="icon bad" />,
    title: `Run #${run.id} fixed nothing`,
    sub: run.reason ?? `${run.repo.split('/')[1]} · open the run to see why`,
    when: formatWhen(run.createdAt),
  }))
  const critical = overview.criticalOpen.map((v) => ({
    key: `v-${v.id}`,
    href: routes.run(v.runId),
    mark: <SeverityMark severity={v.severity} />,
    title: v.title,
    sub: `${v.repo.split('/')[1]} · ${v.filePath}`,
    when: '',
  }))
  const review = overview.waitingReview.map((run) => ({
    key: `pr-${run.id}`,
    href: routes.run(run.id),
    mark: <Icon glyph={GitPullRequestIcon} className="icon need-icon" />,
    title: `Review pull request #${run.prNumber ?? '—'}`,
    sub: `${run.repo.split('/')[1]} · ${run.verified} of ${run.found} fixes · from run #${run.id}`,
    when: formatWhen(run.createdAt),
  }))
  return [...short, ...critical, ...review]
}

function NeedsYou({ overview }: { overview: Overview }) {
  const needs = needsOf(overview)
  const shown = needs.slice(0, NEEDS_YOU_CAP)
  return (
    <Card
      id="needs-title"
      title={OVERVIEW_CARD.needs}
      aside={
        needs.length > 0 && (
          <Link className="text-link" href={`${routes.runs}?tab=needs-you`}>
            View all {needs.length}
          </Link>
        )
      }
    >
      {needs.length === 0 ? (
        <div className="empty">
          <strong>Nothing needs you</strong>Every fix Guardian made is merged or waiting on GitHub.
        </div>
      ) : (
        <ul className="need-list">
          {shown.map((need) => (
            <li key={need.key}>
              <Link className="need-row" href={need.href}>
                <span className="need-mark">{need.mark}</span>
                <span className="need-text">
                  <span className="t">{need.title}</span>
                  <span className="need-sub">{need.sub}</span>
                </span>
                <span className="need-when num">{need.when}</span>
                <Icon glyph={CaretRightIcon} className="icon need-go" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export function OverviewView({ overview }: { overview: Overview }) {
  return (
    <>
      {overview.latest.some((run) => isUnfinished(run.status)) && (
        <AutoRefresh everyMs={LIST_REFRESH_MS} />
      )}
      <div className="title-row">
        <div>
          <h1>Overview</h1>
          <Finding overview={overview} />
        </div>
        <div className="title-actions">
          <Link className="btn btn-secondary" href={routes.runs}>
            All runs
          </Link>
          <Link className="btn btn-primary" href={routes.newRun}>
            <Icon glyph={PlusIcon} />
            New run
          </Link>
        </div>
      </div>
      <Kpis overview={overview} />
      <div className="overview-row">
        <Card
          id="chart-title"
          title={OVERVIEW_CARD.chart}
          aside={`Last ${overview.history.length} runs`}
        >
          <FixesChart
            points={overview.history.map((run) => ({
              run: `#${run.id}`,
              fixed: run.verified,
              open: run.found - run.verified,
            }))}
          />
        </Card>
        <BySeverity overview={overview} />
      </div>
      <div className="overview-row">
        <NeedsYou overview={overview} />
        <Repositories runs={overview.latest} />
      </div>
    </>
  )
}
