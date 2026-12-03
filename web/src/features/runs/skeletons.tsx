import { Bar, Loading } from '@/components/ui/skeleton'
import { KPI_LABEL, NEW_RUN_FIELD, OVERVIEW_CARD, RUN_CARD, STAGE_NAMES } from './labels'
import { RunPlan } from './new-run-form'
import { RunsHead } from './runs-table'

/*
 * Loading layouts (ui-design §11.6): each screen's final layout with its headings shown at once
 * and every value as a flat bar at its real size, so nothing moves when the data lands.
 */

const ROWS = [0, 1, 2, 3, 4]

function TitleBars({ heading }: { heading?: string }) {
  return (
    <div className="title-row">
      <div>
        <h1>{heading ?? <Bar width={260} height={28} />}</h1>
        <p className="finding">
          <Bar width="min(480px, 100%)" height={14} />
        </p>
      </div>
    </div>
  )
}

function CardBars({ title, rows = 4 }: { title: string; rows?: number }) {
  return (
    <section className="well" data-skeleton>
      <div className="well-head">
        <h2>{title}</h2>
      </div>
      <div className="skel-stack">
        {ROWS.slice(0, rows).map((row) => (
          <Bar key={row} width={`${90 - row * 12}%`} height={16} />
        ))}
      </div>
    </section>
  )
}

export function OverviewSkeleton() {
  return (
    <Loading label="Loading the overview">
      <TitleBars heading="Overview" />
      <section className="kpis">
        {Object.values(KPI_LABEL).map((label) => (
          <div className="kpi" key={label} data-skeleton>
            <div className="kpi-top">
              <span className="kpi-label">{label}</span>
            </div>
            <div className="kpi-value">
              <Bar width={64} height={32} />
            </div>
            <div className="kpi-lead">
              <Bar width={140} />
            </div>
            <div className="kpi-note">
              <Bar width={180} />
            </div>
          </div>
        ))}
      </section>
      <div className="overview-row">
        <CardBars title={OVERVIEW_CARD.chart} rows={5} />
        <CardBars title={OVERVIEW_CARD.severity} />
      </div>
      <div className="overview-row">
        <CardBars title={OVERVIEW_CARD.needs} />
        <CardBars title={OVERVIEW_CARD.repos} />
      </div>
    </Loading>
  )
}

export function RunsSkeleton() {
  return (
    <Loading label="Loading runs">
      <TitleBars heading="Runs" />
      <div className="table-frame" data-skeleton>
        <table className="runs-table">
          <RunsHead />
          <tbody>
            {ROWS.map((row) => (
              <tr key={row}>
                <td className="c-run">
                  <Bar width={160} height={14} />
                </td>
                <td className="c-status">
                  <Bar width={88} height={22} />
                </td>
                <td className="c-found num">
                  <Bar width={20} />
                </td>
                <td className="c-fixed num">
                  <Bar width={36} />
                </td>
                <td className="c-progress">
                  <Bar width={112} height={6} />
                </td>
                <td className="c-pr">
                  <Bar width={32} />
                </td>
                <td className="c-when num">
                  <Bar width={72} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Loading>
  )
}

export function RunSkeleton() {
  return (
    <Loading label="Loading the run">
      <TitleBars />
      <section className="pipeline">
        {STAGE_NAMES.map((name) => (
          <div className="stage" key={name} data-skeleton>
            <div className="stage-head">{name}</div>
            <div className="stage-value">
              <Bar width={48} height={24} />
            </div>
            <div className="stage-note">
              <Bar width={96} />
            </div>
          </div>
        ))}
      </section>
      <div className="review">
        <CardBars title={RUN_CARD.violations} rows={5} />
        <CardBars title={RUN_CARD.patch} rows={5} />
      </div>
      <div className="below">
        <CardBars title={RUN_CARD.pullRequest} />
        <CardBars title={RUN_CARD.log} />
      </div>
    </Loading>
  )
}

/** Only the form waits (on the GitHub connection); the plan is static and shown as it is. */
export function NewRunFormSkeleton() {
  return (
    <Loading label="Checking your GitHub connection">
      <div className="setup">
        <div className="run-form" data-skeleton>
          {Object.values(NEW_RUN_FIELD).map((label) => (
            <div className="field" key={label}>
              <span className="label">{label}</span>
              <Bar width="100%" height={40} />
            </div>
          ))}
        </div>
        <RunPlan />
      </div>
    </Loading>
  )
}
