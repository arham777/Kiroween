'use client'
import { useOptimistic, useState, useTransition } from 'react'
import { toggleRule } from './actions'

/** A §10.3 switch that saves at once; the row keeps its place so an off rule can be turned back on. */
export function RuleSwitch({ id, name, enabled }: { id: number; name: string; enabled: boolean }) {
  const [isOn, setOptimistic] = useOptimistic(enabled)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, startTransition] = useTransition()

  // A second click while saving would send a second toggle racing the first.
  const flip = () => {
    if (saving) return
    startTransition(async () => {
      setOptimistic(!isOn)
      const result = await toggleRule(id, !isOn)
      setProblem(result.ok ? null : result.message)
    })
  }

  return (
    <>
      <button
        className="switch"
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-label={name}
        aria-busy={saving}
        onClick={flip}
      >
        <span />
      </button>
      {problem && (
        <span className="off-note bad" role="alert">
          {problem}
        </span>
      )}
    </>
  )
}
