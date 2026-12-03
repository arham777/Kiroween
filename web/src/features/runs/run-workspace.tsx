'use client'
import { CheckIcon, FileCodeIcon, XIcon } from '@phosphor-icons/react/ssr'
import { useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { parseDiff } from './diff'
import { DiffTable } from './diff-table'
import { RUN_CARD } from './labels'
import type { RunDetail } from './queries'
import { SeverityMark } from './severity-mark'
import { JOURNEY, VIOLATION_STATUS } from './status'

type Violation = RunDetail['violations'][number]

const CAP = 6

function Patch({ violation }: { violation: Violation }) {
  const attempt = violation.latestAttempt
  const head = (
    <div className="well-head">
      <h2 id="p-title">{RUN_CARD.patch}</h2>
      <div className="patch-file">
        <Icon glyph={FileCodeIcon} />
        <code>{violation.filePath}</code>
      </div>
    </div>
  )
  if (!attempt) {
    const waiting: Record<string, string> = {
      queued: 'Queued behind the fixes ahead of it.',
      patching: 'The fixer is writing this patch now.',
      testing: 'Patch written. Waiting for the sandbox result.',
      skipped: violation.skipReason ?? 'Skipped for this run.',
    }
    return (
      <section className="well" aria-labelledby="p-title">
        {head}
        <div className="empty">
          <strong>No diff to review yet</strong>
          {waiting[violation.status] ?? violation.explanation}
        </div>
      </section>
    )
  }
  return (
    <section className="well" aria-labelledby="p-title">
      {head}
      <p className="why">
        <strong>Why this fix.</strong> {attempt.rootCause}
      </p>
      <DiffTable rows={parseDiff(attempt.diff)} label="Unified diff" />
      {!attempt.ok && <pre className="stderr">{attempt.outputTail}</pre>}
      <div className="verify">
        {attempt.ok ? (
          <>
            <span className="ok">
              <Icon glyph={CheckIcon} />
              Passed in sandbox
            </span>
            <span className="num">
              {attempt.testsPassed} tests, {attempt.seconds} s
            </span>
          </>
        ) : (
          <>
            <span className="bad">
              <Icon glyph={XIcon} />
              {violation.status === 'failed'
                ? `Failed after ${violation.attempts - 1} retries`
                : 'Attempt failed, retrying'}
            </span>
            <span className="num">
              {attempt.testsPassed} passed, {attempt.testsFailed} failed
            </span>
          </>
        )}
      </div>
    </section>
  )
}

export function RunWorkspace({ violations }: { violations: Violation[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(violations[0]?.id ?? null)
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? violations : violations.slice(0, CAP)
  const selected = violations.find((v) => v.id === selectedId) ?? violations[0]

  return (
    <>
      <section className="well" aria-labelledby="v-title">
        <div className="well-head">
          <h2 id="v-title">{RUN_CARD.violations}</h2>
          <div className="aside">Sorted by severity</div>
        </div>
        {violations.length === 0 ? (
          <div className="empty">
            <strong>Nothing found yet</strong>Violations appear here as Semgrep and Bandit report
            them.
          </div>
        ) : (
          <ul className="rows" aria-label="Violations">
            {shown.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  className="row"
                  aria-pressed={selected?.id === v.id}
                  onClick={() => setSelectedId(v.id)}
                >
                  <SeverityMark severity={v.severity} />
                  <div className="row-main">
                    <div className="row-title">{v.title}</div>
                    <div className="row-path">
                      <code>{v.filePath}</code>
                      <span className="num">
                        L{v.lineStart === v.lineEnd ? v.lineStart : `${v.lineStart}–${v.lineEnd}`}
                      </span>
                      <span className="cat">{v.checker}</span>
                    </div>
                  </div>
                  <div className="row-end">
                    <span className="status" data-s={v.status}>
                      <span className="dot" />
                      {VIOLATION_STATUS[v.status]}
                    </span>
                    <span
                      className="journey"
                      role="img"
                      aria-label={`Progress: ${VIOLATION_STATUS[v.status]}`}
                    >
                      {JOURNEY[v.status].map((kind, step) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: the four journey steps are fixed positions
                        <i key={step} className={kind} />
                      ))}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {violations.length > CAP && (
          <div className="list-foot">
            <span className="num">
              {shown.length} of {violations.length}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show fewer' : `Show all ${violations.length}`}
            </button>
          </div>
        )}
      </section>
      {selected && <Patch violation={selected} />}
    </>
  )
}
