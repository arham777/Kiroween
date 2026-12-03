import { listRules } from './queries'
import { RuleSwitch } from './rule-switch'

/** The column headings, shared with the loading layout. */
export function RulesHead() {
  return (
    <thead>
      <tr>
        <th scope="col">
          <span className="visually-hidden">On</span>
        </th>
        <th scope="col">Rule</th>
        <th scope="col">Learned from</th>
      </tr>
    </thead>
  )
}

function Finding({ total, on, files }: { total: number; on: number; files: number }) {
  if (total === 0)
    return (
      <p className="finding">
        No rules learned yet. Guardian reads README.md, CONTRIBUTING.md and .kiro/steering/ on each
        run and lists what it finds here.
      </p>
    )
  return (
    <p className="finding">
      {total} rules learned from {files} {files === 1 ? 'file' : 'files'}.{' '}
      <strong>
        {on} of {total} on.
      </strong>{' '}
      Switching one off is a Guardian setting from the next run; the file in your repository stays
      as it is.
    </p>
  )
}

export async function RulesView() {
  const groups = await listRules()
  const all = groups.flatMap((g) => g.rules)
  const files = new Set(all.map((r) => `${r.repoId}:${r.sourcePath}`)).size
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Rules</h1>
          <Finding total={all.length} on={all.filter((r) => r.enabled).length} files={files} />
        </div>
      </div>
      {groups.map((group) => (
        <section className="rules-group" key={group.repo} aria-labelledby={`rules-${group.repo}`}>
          <h2 id={`rules-${group.repo}`}>
            {group.repo}
            <span className="n num">{group.rules.length}</span>
          </h2>
          <table className="rules-table">
            <RulesHead />
            <tbody>
              {group.rules.map((rule) => (
                <tr key={rule.id} data-off={rule.enabled ? undefined : ''}>
                  <td className="c-switch">
                    <RuleSwitch id={rule.id} name={rule.text} enabled={rule.enabled} />
                  </td>
                  <td className="c-rule">
                    <span className="rule-name">{rule.text}</span>
                    <q>{rule.quote}</q>
                    {!rule.enabled && <span className="off-note">Off from the next run</span>}
                  </td>
                  <td className="c-src">
                    <span className="src">{rule.sourcePath}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  )
}
