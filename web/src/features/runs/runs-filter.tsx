'use client'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/ssr'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Icon } from '@/components/ui/icon'
import { runsHref } from './filter'

const TYPING_PAUSE_MS = 300

/** Repository and search filters for the Runs list; each change replaces the URL and the server filters. */
export function RunsFilter({
  tab,
  repo,
  q,
  repos,
}: {
  tab: string
  repo: string
  q: string
  repos: string[]
}) {
  const router = useRouter()
  const [searching, startSearch] = useTransition()
  const [text, setText] = useState(q)
  const pause = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const go = (next: { repo?: string; q?: string }) =>
    startSearch(() => router.replace(runsHref({ tab, repo, q: text, ...next }), { scroll: false }))

  useEffect(() => () => clearTimeout(pause.current), [])

  return (
    <search className="runs-filter" aria-busy={searching}>
      {repos.length > 1 && (
        <select
          className="input"
          aria-label="Repository"
          value={repo}
          onChange={(event) => go({ repo: event.target.value })}
        >
          <option value="">All repositories</option>
          {repos.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      )}
      <label className="search-field">
        <Icon glyph={MagnifyingGlassIcon} className="icon search-icon" />
        <span className="visually-hidden">Search runs</span>
        <input
          className="input"
          type="search"
          placeholder="Search repository or branch"
          value={text}
          onChange={(event) => {
            const value = event.target.value
            setText(value)
            clearTimeout(pause.current)
            pause.current = setTimeout(() => go({ q: value }), TYPING_PAUSE_MS)
          }}
        />
      </label>
    </search>
  )
}
