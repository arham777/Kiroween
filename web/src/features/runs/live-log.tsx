'use client'
import { ArrowDownIcon } from '@phosphor-icons/react/ssr'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui/icon'
import type { RunStatus } from '@/db/schema'
import { formatClock } from '@/lib/format'
import { routes } from '@/lib/routes'
import { RUN_CARD } from './labels'
import { RUN_STATUS, TERMINAL_STATUSES } from './status'

type LogLine = { id: number; at: string; stage: string | null; message: string }

const STAGE_AGENT: Record<string, string> = {
  ingest: 'Ingestion',
  detect: 'Detection',
  fix: 'Fixer',
  pr: 'Pull request',
}
const FOLLOW_SLACK_PX = 24
const REFRESH_MS = 800

/**
 * Tells someone on another tab that the run they started has ended: the tab title always, and a
 * browser notification when they allowed it on Start run. Only for a run that ends while watched.
 */
function announceEnd(runId: number, status: RunStatus) {
  const { label } = RUN_STATUS[status]
  document.title = `${label} · Run #${runId} · Guardian`
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted')
    new Notification(`Guardian run #${runId}: ${label}`, {
      body: 'Open Guardian to see the result.',
    })
}

/**
 * Terminal order, newest at the bottom; follows the newest line until the person scrolls up (ui-design §10).
 * Log lines append here; any status change re-renders the server parts of the page.
 */
export function LiveLog({ runId, isDone }: { runId: number; isDone: boolean }) {
  const router = useRouter()
  const [lines, setLines] = useState<LogLine[]>([])
  const [streaming, setStreaming] = useState(!isDone)
  const [following, setFollowing] = useState(true)
  const listRef = useRef<HTMLOListElement>(null)
  const isDoneAtOpen = useRef(isDone)

  useEffect(() => {
    const source = new EventSource(routes.runEvents(runId))
    // A run already finished when the page opened replays its old events; those announce nothing.
    const wasDone = isDoneAtOpen.current
    if (!wasDone) document.title = `${RUN_STATUS.running.label} · Run #${runId} · Guardian`
    let refreshTimer: ReturnType<typeof setTimeout> | undefined
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => router.refresh(), REFRESH_MS)
    }
    const onLine = (event: MessageEvent<string>) => {
      const payload = JSON.parse(event.data) as {
        stage: string | null
        message: string
        at: string
        data: Record<string, unknown>
      }
      // Stats-only updates refresh the pipeline numbers; they are not sentences for the log.
      if ('stats' in payload.data) return
      const id = Number(event.lastEventId)
      const line = { id, at: payload.at, stage: payload.stage, message: payload.message }
      setLines((current) => (current.some((l) => l.id === id) ? current : [...current, line]))
    }
    source.addEventListener('log', onLine)
    source.addEventListener('run', (event) => {
      onLine(event)
      const status = (JSON.parse(event.data) as { data: { status?: RunStatus } }).data.status
      if (!wasDone && status && TERMINAL_STATUSES.includes(status)) announceEnd(runId, status)
      scheduleRefresh()
    })
    source.addEventListener('violation', (event) => {
      onLine(event)
      scheduleRefresh()
    })
    source.addEventListener('end', () => {
      source.close()
      setStreaming(false)
      router.refresh()
    })
    return () => {
      clearTimeout(refreshTimer)
      source.close()
    }
  }, [runId, router])

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-pin to the newest line whenever one arrives
  useEffect(() => {
    if (following && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [lines, following])

  const onScroll = () => {
    const el = listRef.current
    if (el) setFollowing(el.scrollHeight - el.scrollTop - el.clientHeight <= FOLLOW_SLACK_PX)
  }

  return (
    <section className="well log" aria-labelledby="log-title">
      <div className="well-head">
        <h2 id="log-title">{RUN_CARD.log}</h2>
        <div className="aside">
          {streaming ? (
            <span className="live">
              <span className="pulse" />
              Streaming
            </span>
          ) : (
            'Finished'
          )}
        </div>
      </div>
      <ol className="log-list" aria-live="polite" ref={listRef} onScroll={onScroll}>
        {lines.map((line, index) => (
          <li className={index === lines.length - 1 ? 'entry now' : 'entry'} key={line.id}>
            <time dateTime={line.at}>{formatClock(new Date(line.at))}</time>
            <div>
              <div className="agent">{(line.stage && STAGE_AGENT[line.stage]) ?? 'Guardian'}</div>
              <p>{line.message}</p>
            </div>
          </li>
        ))}
      </ol>
      {!following && (
        <button className="btn btn-sm jump" type="button" onClick={() => setFollowing(true)}>
          Jump to latest
          <Icon glyph={ArrowDownIcon} />
        </button>
      )}
    </section>
  )
}
