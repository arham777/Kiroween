'use client'
import { XIcon } from '@phosphor-icons/react/ssr'
import { useEffect, useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { loadBranches } from './actions'
import { branchOptions } from './branches'
import { NEW_RUN_FIELD } from './labels'

type Branches = string[] | 'loading' | 'failed'

const HELP = {
  loading: 'Loading branches from GitHub…',
  failed: "Couldn't load the branches. Type the branch name instead.",
  ready: 'Guardian reads this branch and opens its pull request against it.',
} as const

/**
 * The branch picker for a connected repository: a typo can no longer fail a run after it starts.
 * Falls back to a text field when GitHub cannot list the branches, so a run can still begin.
 */
export function BranchField({
  installationId,
  repo,
  defaultBranch,
  value,
  onChange,
  error,
}: {
  installationId: number
  repo: string
  defaultBranch: string
  value: string
  onChange: (branch: string) => void
  error?: string
}) {
  const [branches, setBranches] = useState<Branches>('loading')

  useEffect(() => {
    // A slower answer for the previous repository must not overwrite this one's list.
    let isCurrent = true
    setBranches('loading')
    loadBranches(installationId, repo).then(
      (result) => {
        if (isCurrent) setBranches(result.ok ? result.branches : 'failed')
      },
      (failure: unknown) => {
        console.error('Loading branches failed', failure)
        if (isCurrent) setBranches('failed')
      },
    )
    return () => {
      isCurrent = false
    }
  }, [installationId, repo])

  const status = Array.isArray(branches) ? 'ready' : branches
  const field = {
    id: 'f-branch',
    name: 'branch',
    value,
    'aria-invalid': Boolean(error),
    'aria-describedby': 'f-branch-msg',
  }
  return (
    <div className="field">
      <label htmlFor="f-branch">{NEW_RUN_FIELD.branch}</label>
      {status === 'failed' ? (
        <input
          {...field}
          className="input code-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <select
          {...field}
          className="input code-input"
          aria-busy={status === 'loading'}
          onChange={(event) => onChange(event.target.value)}
        >
          {branchOptions(Array.isArray(branches) ? branches : [], defaultBranch, value).map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      )}
      <p className={error ? 'help error' : 'help'} id="f-branch-msg" aria-live="polite">
        {error && <Icon glyph={XIcon} />}
        {error ?? HELP[status]}
      </p>
    </div>
  )
}
