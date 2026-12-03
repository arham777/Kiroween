import { describe, expect, it } from 'vitest'
import { groupOf, hasFoundCount, progressText, RUN_GROUPS, shortfallReason } from './status'

describe('groupOf', () => {
  it('puts every run status in exactly one tab', () => {
    const all = Object.values(RUN_GROUPS).flatMap((g) => [...g.statuses])
    expect(new Set(all).size).toBe(all.length)
    expect(groupOf('review')).toBe('needs-you')
    expect(groupOf('running')).toBe('running')
    expect(groupOf('clean')).toBe('done')
  })
})

describe('shortfallReason', () => {
  it('prefers the run error', () => {
    expect(shortfallReason('Clone failed.', ['Time limit'])).toBe('Clone failed.')
  })

  it('names the skip reason most violations share', () => {
    expect(shortfallReason(null, ['Time limit', null, 'No tests', 'Time limit'])).toBe('Time limit')
  })

  it('is null when nothing says why', () => {
    expect(shortfallReason(null, [null, null])).toBeNull()
  })
})

describe('hasFoundCount', () => {
  it('prints 0 for a clean run (ui-design §11.3 honest values)', () => {
    expect(hasFoundCount('clean', 0)).toBe(true)
  })

  it('is a dash before the scan has a count, or when the run failed first', () => {
    expect(hasFoundCount('queued', 0)).toBe(false)
    expect(hasFoundCount('running', 0)).toBe(false)
    expect(hasFoundCount('error', 0)).toBe(false)
  })

  it('prints any count the scan found', () => {
    expect(hasFoundCount('running', 3)).toBe(true)
    expect(hasFoundCount('error', 2)).toBe(true)
  })
})

describe('progressText', () => {
  const run = { found: 0, verified: 0, failed: 0, skipped: 0 }

  it('says what an unfinished run is doing', () => {
    expect(progressText({ ...run, status: 'queued' })).toBe('Waiting for the worker')
    expect(progressText({ ...run, status: 'running' })).toBe('Scanning the repository')
  })

  it('counts every violation that is settled, passed or not', () => {
    expect(progressText({ status: 'running', found: 7, verified: 2, failed: 1, skipped: 0 })).toBe(
      'Fixing 3 of 7',
    )
  })

  it('is null once the run is finished', () => {
    expect(progressText({ ...run, status: 'review' })).toBeNull()
  })
})
