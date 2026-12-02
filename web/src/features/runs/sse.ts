// The wire format of the live log (design.md §4.3). Pure, so it is tested without a database.

export type StreamedEvent = {
  id: number
  kind: 'log' | 'violation' | 'run'
  stage: string | null
  message: string
  data: Record<string, unknown>
  createdAt: Date
}

export function formatEvent(event: StreamedEvent): string {
  const payload = {
    stage: event.stage,
    message: event.message,
    data: event.data,
    at: event.createdAt.toISOString(),
  }
  return `id: ${event.id}\nevent: ${event.kind}\ndata: ${JSON.stringify(payload)}\n\n`
}

export const END_EVENT = 'event: end\ndata: {}\n\n'

/** Where to resume: the browser's Last-Event-ID header wins, then ?after=, else the start. */
export function resumeFrom(lastEventId: string | null, after: string | null): number {
  const value = Number(lastEventId ?? after ?? 0)
  return Number.isSafeInteger(value) && value >= 0 ? value : 0
}
