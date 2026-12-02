import { PlusIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { formatWhen } from '@/lib/format'
import { routes } from '@/lib/routes'
import { listRuns, type RunSummary } from './queries'
import { RUN_STATUS } from './status'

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

export async function RunsTable() {
  const runs = await listRuns()
  const running = runs.filter((r) => r.status === 'running' || r.status === 'queued').length
  const waiting = runs.filter((r) => r.status === 'review' || r.status === 'ready').length
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Runs</h1>
          <p className="finding">
            {runs.length === 0 ? (
              'No runs yet. Start one to scan a repository.'
            ) : (
              <>
                {running} running
                {waiting > 0 && (
                  <>
                    , <strong>{waiting} waiting for review</strong>
                  </>
                )}
                .
              </>
            )}
          </p>
        </div>
        <div className="title-actions">
          <Link className="btn btn-primary" href={routes.newRun}>
            <Icon glyph={PlusIcon} />
            New run
          </Link>
        </div>
      </div>
      {runs.length > 0 && (
        <div className="table-frame">
          <table className="runs-table">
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
            <tbody>
              {runs.map((run) => {
                const status = RUN_STATUS[run.status]
                return (
                  <tr key={run.id}>
                    <td className="c-run">
                      <Link className="run-name num" href={routes.run(run.id)}>
                        #{run.id}
                      </Link>
                      <span className="sub code">
                        {run.repo} · {run.branch}
                      </span>
                    </td>
                    <td className="c-status">
                      <span className="status" data-s={status.dot}>
                        <span className="dot" />
                        {status.label}
                      </span>
                      {run.error && <span className="sub bad">{run.error}</span>}
                    </td>
                    <td className="c-found num">{run.found || <Dash />}</td>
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
                        <a className="num text-link" href={run.prUrl}>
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
        </div>
      )}
    </>
  )
}
