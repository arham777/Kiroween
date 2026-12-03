import { countNeedsYou } from './queries'

/** The Runs nav badge: only a queue to act on gets a count (ui-design §10.13). */
export async function NeedsYouCount() {
  const n = await countNeedsYou()
  if (n === 0) return null
  return (
    <span className="count num" title={`${n} runs need you`}>
      {n}
    </span>
  )
}
