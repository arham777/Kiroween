import type { Report, ReportFinding } from './report-content'

// The on-screen report. Same data as the PDF (report-content.ts), styled with the app's own tokens.

function Finding({ item }: { item: ReportFinding }) {
  return (
    <section className="report-finding">
      <div className="report-finding-head">
        <span className="report-badge" data-sev={item.severity}>
          {item.severityLabel}
        </span>
        <h4>
          {item.number}. {item.title}
        </h4>
      </div>
      <dl className="report-facts">
        <div>
          <dt>Weakness</dt>
          <dd>
            {item.cweUrl ? (
              <a className="text-link" href={item.cweUrl} target="_blank" rel="noopener noreferrer">
                {item.cwe}
              </a>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>Where</dt>
          <dd>
            <code>{item.location}</code>
          </dd>
        </div>
        <div>
          <dt>Found by</dt>
          <dd>{item.foundBy}</dd>
        </div>
        <div>
          <dt>Result</dt>
          <dd className={item.isFixed ? 'ok' : 'bad'}>{item.result}</dd>
        </div>
      </dl>
      <p>
        <strong>The problem.</strong> {item.problem}
      </p>
      {item.fix && (
        <p>
          <strong>{item.diff.length ? 'The fix.' : 'Not fixed.'}</strong> {item.fix}
        </p>
      )}
      {item.diff.length > 0 && (
        <div className="diff">
          <table aria-label={`Change for finding ${item.number}`}>
            <tbody>
              {item.diff.map((row, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: diff rows are static for a given attempt
                <tr className={row.kind} key={index}>
                  <td className="ln">{row.oldLine ?? ''}</td>
                  <td className="ln">{row.newLine ?? ''}</td>
                  <td className="sign">
                    {row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ''}
                  </td>
                  <td className="code-cell">{row.code}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {item.checked && (
        <p>
          <strong>How it was checked.</strong> {item.checked}
        </p>
      )}
    </section>
  )
}

export function ReportView({ report }: { report: Report }) {
  return (
    <article className="report">
      <header className="report-head">
        <p className="report-kicker">Guardian security report</p>
        <h3>{report.repo}</h3>
        <p className="report-meta">{report.meta}</p>
        {report.prUrl && (
          <a className="text-link" href={report.prUrl} target="_blank" rel="noopener noreferrer">
            {report.prUrl}
          </a>
        )}
      </header>
      <section>
        <h4 className="report-h">Summary</h4>
        <p>{report.summary}</p>
      </section>
      <section>
        <h4 className="report-h">How fixes were verified</h4>
        <ol className="report-steps">
          {report.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="report-note">{report.note}</p>
      </section>
      <section>
        <h4 className="report-h">Findings</h4>
        {report.findings.length === 0 && <p>No problems were found on this branch.</p>}
        {report.findings.map((item) => (
          <Finding key={item.number} item={item} />
        ))}
      </section>
      {report.rules.length > 0 && (
        <section>
          <h4 className="report-h">Repository rules checked</h4>
          <ul className="report-rules">
            {report.rules.map((rule) => (
              <li key={rule.text}>
                {rule.text} <span className="report-source">({rule.sourcePath})</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
