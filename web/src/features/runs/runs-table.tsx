import { PlusIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { AutoRefresh } from '@/components/ui/auto-refresh'
import { Icon } from '@/components/ui/icon'
import { formatWhen } from '@/lib/format'
import { routes } from '@/lib/routes'
import { matchesQuery, type RunsQuery, runsHref } from './filter'
import { listRuns, type RunSummary } from './queries'
import { RunsFilter } from './runs-filter'
import {
  groupOf,
  hasFoundCount,
  isUnfinished,
  LIST_REFRESH_MS,
  RUN_GROUPS,
  type RunGroup,
} from './status'
import { StatusPill } from './status-pill'

const GROUP_ORDER = Object.keys(RUN_GROUPS) as RunGroup[]
const isGroup = (tab: string | undefined): tab is RunGroup => tab !== undefined && tab in RUN_GROUPS

/** The column headings, shared with the loading layout. */
export function RunsHead() {
  return (
    <thead>
      <tr>
        <th scope="col">Run</th>
        <th scope="col">Status</th>
        <th scope="col" className="num">
          Found
        </th>
        <th scope="col" className="num">
          Fixed
        </th>
        <th scope="col">Progress</th>
        <th scope="col">Pull request</th>
        <th scope="col" className="num">
          Started
        </th>
      </tr>
    </thead>
  )
}

function Dash() {
  return <span className="dash">—</span>
}

function Progress({ run }: { run: RunSummary }) {
  if (!run.found) return <Dash />
  const parts = [
    ['done', run.verified],
    ['fail', run.failed],
    ['live', run.live],
  ] as const
  return (
    <div className="bar" aria-hidden="true">
      {parts.map(([kind, n]) =>
        n ? <i key={kind} className={kind} style={{ width: `${(n / run.found) * 100}%` }} /> : null,
      )}
    </div>
  )
}

/** Running first, then what needs a person, then done; newest first inside each (ui-design §11.3). */
function inReadingOrder(runs: RunSummary[]): RunSummary[] {
  const rank = (run: RunSummary) => GROUP_ORDER.indexOf(groupOf(run.status))
  return [...runs].sort((a, b) => rank(a) - rank(b) || b.id - a.id)
}

function Tabs({
  runs,
  current,
  repo,
  q,
}: {
  runs: RunSummary[]
  current: RunGroup | 'all'
  repo: string
  q: string
}) {
  const tabs = [
    { key: 'all', label: 'All', n: runs.length, href: runsHref({ repo, q }) },
    ...GROUP_ORDER.map((key) => ({
      key,
      label: RUN_GROUPS[key].label,
      n: runs.filter((r) => groupOf(r.status) === key).length,
      href: runsHref({ tab: key, repo, q }),
    })),
  ]
  return (
    <nav className="tabs runs-tabs" aria-label="Filter runs">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          className="tab"
          href={tab.href}
          aria-current={tab.key === current ? 'page' : undefined}
        >
          {tab.label}
          <span className="n num">{tab.n}</span>
        </Link>
      ))}
    </nav>
  )
}

function Finding({ runs }: { runs: RunSummary[] }) {
  if (runs.length === 0)
    return <p className="finding">No runs yet. Start one to scan a repository.</p>
  const running = runs.filter((r) => groupOf(r.status) === 'running').length
  const waiting = runs.filter((r) => r.status === 'review' || r.status === 'ready').length
  const failed = runs.filter((r) => r.status === 'unfixed' || r.status === 'error').length
  return (
    <p className="finding">
      {running} running
      {waiting > 0 && (
        <>
          ,{' '}
          <strong>
            {waiting} pull {waiting === 1 ? 'request' : 'requests'} waiting for review
          </strong>
        </>
      )}
      {failed > 0 && `, ${failed} ${failed === 1 ? 'run' : 'runs'} with no fix`}.
    </p>
  )
}

export async function RunsTable({ tab, repo = '', q = '' }: RunsQuery) {
  const runs = await listRuns()
  const current = isGroup(tab) ? tab : 'all'
  const repos = [...new Set(runs.map((r) => r.repo))].sort((a, b) => a.localeCompare(b))
  const matching = runs.filter((r) => matchesQuery(r, repo, q))
  const isFiltered = matching.length !== runs.length
  const shown = inReadingOrder(
    current === 'all' ? matching : matching.filter((r) => groupOf(r.status) === current),
  )
  return (
    <>
      {runs.some((run) => isUnfinished(run.status)) && <AutoRefresh everyMs={LIST_REFRESH_MS} />}
      <div className="title-row">
        <div>
          <h1>Runs</h1>
          <Finding runs={runs} />
        </div>
        <div className="title-actions">
          <Link className="btn btn-primary" href={routes.newRun}>
            <Icon glyph={PlusIcon} />
            New run
          </Link>
        </div>
      </div>
      {runs.length > 0 && (
        <div className="runs-bar">
          <Tabs runs={matching} current={current} repo={repo} q={q} />
          <RunsFilter tab={current} repo={repo} q={q} repos={repos} />
        </div>
      )}
      {runs.length > 0 && shown.length === 0 && (
        <div className="empty">
          {isFiltered ? (
            <>
              <strong>No runs match</strong>
              Nothing in {repo || 'any repository'}
              {q.trim() && ` matches “${q.trim()}”`}.{' '}
              <Link className="text-link" href={runsHref({ tab: current })}>
                Clear the filters
              </Link>
            </>
          ) : (
            <>
              <strong>No runs here</strong>Runs move into this tab as their status changes.
            </>
          )}
        </div>
      )}
      {shown.length > 0 && (
        <div className="table-frame">
          <table className="runs-table">
            <RunsHead />
            <tbody>
              {shown.map((run) => {
                const [owner, name] = run.repo.split('/')
                return (
                  <tr key={run.id}>
                    <td className="c-run">
                      <Link className="run-name" href={routes.run(run.id)}>
                        {name}
                        <span className="run-no num"> #{run.id}</span>
                      </Link>
                      <span className="sub code">
                        {owner} · {run.branch}
                      </span>
                    </td>
                    <td className="c-status">
                      <StatusPill status={run.status} />
                      {run.reason && <span className="sub bad">{run.reason}</span>}
                    </td>
                    <td className="c-found num">
                      {hasFoundCount(run.status, run.found) ? run.found : <Dash />}
                    </td>
                    <td className="c-fixed num">
                      {run.found ? (
                        <>
                          {run.verified}
                          <span className="of"> / {run.found}</span>
                        </>
                      ) : (
                        <Dash />
                      )}
                    </td>
                    <td className="c-progress">
                      <Progress run={run} />
                    </td>
                    <td className="c-pr">
                      {run.prUrl ? (
                        <a
                          className="num text-link"
                          href={run.prUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          #{run.prNumber}
                        </a>
                      ) : (
                        <Dash />
                      )}
                    </td>
                    <td className="c-when num">{formatWhen(run.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="runs-count num">
            {shown.length === runs.length
              ? `All ${runs.length} runs`
              : `${shown.length} of ${runs.length} runs`}
          </p>
        </div>
      )}
    </>
  )
}
