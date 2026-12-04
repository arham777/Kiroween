import { eventsAfter, isMyRun, isRunTerminal } from '@/features/runs/queries'
import { END_EVENT, formatEvent, resumeFrom } from '@/features/runs/sse'

// Vercel Hobby stops a function at 300 s; the stream ends itself first and EventSource reconnects
// with Last-Event-ID, so a long run is several streams the user never notices (design.md §4.3).
export const maxDuration = 300
const STREAM_MS = 280_000
const POLL_MS = 1_000

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const runId = Number((await params).id)
  // Checked once, here: the stream below runs after the request scope that holds the cookies.
  if (!Number.isSafeInteger(runId) || !(await isMyRun(runId)))
    return new Response('Not found', { status: 404 })
  let lastId = resumeFrom(
    request.headers.get('last-event-id'),
    new URL(request.url).searchParams.get('after'),
  )
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))
      const deadline = Date.now() + STREAM_MS
      try {
        // ponytail: one DB poll per second per open stream; LISTEN/NOTIFY past ~50 viewers
        while (!request.signal.aborted && Date.now() < deadline) {
          const rows = await eventsAfter(runId, lastId)
          for (const row of rows) {
            send(formatEvent(row))
            lastId = row.id
          }
          if (rows.length === 0 && (await isRunTerminal(runId))) {
            send(END_EVENT)
            break
          }
          await sleep(POLL_MS)
        }
      } catch (error) {
        console.error(`Event stream for run ${runId} failed`, error)
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
