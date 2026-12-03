import { countRulesOn } from './queries'

/** The Rules nav count: how many learned rules Guardian checks on the next run. */
export async function RulesCount() {
  const n = await countRulesOn()
  if (n === 0) return null
  return (
    <span className="count quiet num" title={`${n} rules on`}>
      {n}
    </span>
  )
}
