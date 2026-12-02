// The report as plain data. The popup and the PDF both render this, so they always say the same thing.
import { type DiffRow, parseDiff } from './diff'
import type { getReportContext, RunDetail } from './queries'
import { RUN_STATUS, VIOLATION_STATUS } from './status'

type ReportContext = Awaited<ReturnType<typeof getReportContext>>
type Severity = RunDetail['violations'][number]['severity']

export type ReportFinding = {
  number: number
  title: string
  severity: Severity
  severityLabel: string
  cwe: string | null
  cweUrl: string | null
  location: string
  foundBy: string
  result: string
  isFixed: boolean
  problem: string
  fix: string | null
  diff: DiffRow[]
  checked: string | null
}

export type Report = {
  repo: string
  meta: string
  prUrl: string | null
  summary: string
  steps: string[]
  note: string
  findings: ReportFinding[]
  rules: { text: string; sourcePath: string }[]
  fileName: string
}

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}
const CWE_PREFIX = /^(CWE-(\d+))\.\s*/

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function finding(violation: RunDetail['violations'][number], index: number): ReportFinding {
  const match = CWE_PREFIX.exec(violation.explanation)
  const attempt = violation.latestAttempt
  const lines =
    violation.lineStart === violation.lineEnd
      ? `${violation.lineStart}`
      : `${violation.lineStart}–${violation.lineEnd}`
  const retries = violation.attempts > 1 ? ` It took ${violation.attempts} attempts.` : ''
  return {
    number: index + 1,
    title: violation.title,
    severity: violation.severity,
    severityLabel: SEVERITY_LABEL[violation.severity],
    cwe: match?.[1] ?? null,
    cweUrl: match ? `https://cwe.mitre.org/data/definitions/${match[2]}.html` : null,
    location: `${violation.filePath}:${lines}`,
    foundBy: `${violation.checker} ${violation.ruleCode}`,
    result: VIOLATION_STATUS[violation.status],
    isFixed: violation.status === 'verified',
    problem: match ? violation.explanation.slice(match[0].length) : violation.explanation,
    fix: attempt?.rootCause ?? violation.skipReason,
    diff: attempt ? parseDiff(attempt.diff) : [],
    checked: attempt
      ? attempt.ok
        ? `The repository's own checks passed (${plural(attempt.testsPassed, 'test')}, ${attempt.seconds} s) and a re-scan with ${violation.checker} no longer reports ${violation.ruleCode} in this file.${retries}`
        : `The last attempt did not pass: ${plural(attempt.testsFailed, 'test')} failed. This fix is not in the pull request.${retries}`
      : null,
  }
}

export function buildReport(run: RunDetail, context: ReportContext, generatedAt: Date): Report {
  const count = (status: RunDetail['violations'][number]['status']) =>
    run.violations.filter((v) => v.status === status).length
  const failed = count('failed')
  const skipped = count('skipped')
  const date = generatedAt.toISOString().slice(0, 10)
  const sha = run.sha ? ` at ${run.sha.slice(0, 7)}` : ''
  return {
    repo: run.repo,
    meta: `Branch ${run.branch}${sha} · Run #${run.id} · ${RUN_STATUS[run.status].label} · ${date}`,
    prUrl: run.prUrl,
    summary: [
      `Guardian found ${plural(run.violations.length, 'problem')} and fixed ${count('verified')}.`,
      failed
        ? `${plural(failed, 'fix')} failed its checks and ${failed === 1 ? 'was' : 'were'} left out.`
        : '',
      skipped ? `${skipped} ${skipped === 1 ? 'was' : 'were'} not attempted.` : '',
      `It checked the code against ${plural(context.rules.length, 'rule')} from the repository's own documents and used ${plural(context.modelCalls, 'model call')}.`,
    ]
      .filter(Boolean)
      .join(' '),
    steps: [
      'Each fix may change only the file with the problem and the tests that cover it.',
      run.stats.sealed_sandbox === 1
        ? "The repository's own tests and linter ran in a container with no network access."
        : "The repository's own tests and linter ran in local test mode, not a sealed container.",
      'The same scanner re-checked the file and had to stop reporting the problem.',
      'Fixes that hid a finding instead of fixing it, for example with a "nosec" comment, were rejected.',
    ],
    note: 'These checks lower the risk of a bad change but do not replace review. Read each change before merging.',
    findings: run.violations.map(finding),
    rules: context.rules,
    fileName: `guardian-report-${run.repo.replace('/', '-')}-run-${run.id}.pdf`,
  }
}
