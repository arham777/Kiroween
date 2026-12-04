import { describe, expect, it } from 'vitest'
import { matchesQuery, runsHref } from './filter'

const run = { repo: 'arham777/guardian-demo', branch: 'main' }

describe('matchesQuery', () => {
  it('keeps every run when nothing is chosen', () => {
    expect(matchesQuery(run)).toBe(true)
  })

  it('filters by repository exactly', () => {
    expect(matchesQuery(run, 'arham777/guardian-demo')).toBe(true)
    expect(matchesQuery(run, 'octocat/Hello-World')).toBe(false)
  })

  it('searches repository and branch, ignoring case and spaces around', () => {
    expect(matchesQuery(run, '', '  DEMO ')).toBe(true)
    expect(matchesQuery(run, '', 'main')).toBe(true)
    expect(matchesQuery(run, '', 'release')).toBe(false)
  })
})

describe('runsHref', () => {
  it('leaves out empty parts and the default tab', () => {
    expect(runsHref({ tab: 'all', repo: '', q: ' ' })).toBe('/runs')
  })

  it('keeps the tab, repository and search together', () => {
    expect(runsHref({ tab: 'needs-you', repo: 'a/b', q: 'main' })).toBe(
      '/runs?tab=needs-you&repo=a%2Fb&q=main',
    )
  })
})
