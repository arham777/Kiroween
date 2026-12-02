import 'server-only'
import { getEnv } from '@/lib/env'

/** The doorbell (design.md §2.4). A failed ring is logged, never shown: the run is queued either way. */
export async function ringWorker(): Promise<void> {
  const { WORKER_WAKE_URL, WORKER_WAKE_SECRET } = getEnv()
  try {
    const response = await fetch(WORKER_WAKE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${WORKER_WAKE_SECRET}` },
      signal: AbortSignal.timeout(5_000),
    })
    if (response.status !== 202) console.error(`Worker doorbell answered ${response.status}`)
  } catch (error) {
    console.error('Worker doorbell failed; the hourly sweep will pick the run up.', error)
  }
}
