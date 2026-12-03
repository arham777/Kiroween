import { Bar, Loading } from '@/components/ui/skeleton'
import { RulesHead } from './rules-view'

const ROWS = [0, 1, 2, 3, 4]

/** The Rules screen while it loads (ui-design §11.6): headings at once, values as flat bars. */
export function RulesSkeleton() {
  return (
    <Loading label="Loading rules">
      <div className="title-row">
        <div>
          <h1>Rules</h1>
          <p className="finding">
            <Bar width="min(480px, 100%)" height={14} />
          </p>
        </div>
      </div>
      <section className="rules-group" data-skeleton>
        <h2>
          <Bar width={200} height={16} />
        </h2>
        <table className="rules-table">
          <RulesHead />
          <tbody>
            {ROWS.map((row) => (
              <tr key={row}>
                <td className="c-switch">
                  <Bar width={28} height={16} />
                </td>
                <td className="c-rule">
                  <Bar width={`${80 - row * 8}%`} height={14} />
                </td>
                <td className="c-src">
                  <Bar width={120} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Loading>
  )
}
