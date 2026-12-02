import { describe, expect, it } from 'vitest'
import { normaliseRepo } from './repo-name'

describe('normaliseRepo', () => {
  it('accepts owner/repo and github links', () => {
    expect(normaliseRepo('kestrel-io/backend-api')).toBe('kestrel-io/backend-api')
    expect(normaliseRepo('https://github.com/kestrel-io/backend-api.git/')).toBe(
      'kestrel-io/backend-api',
    )
    expect(normaliseRepo(' github.com/a/b ')).toBe('a/b')
  })

  it('rejects anything that is not one owner and one repo', () => {
    expect(normaliseRepo('backend-api')).toBeNull()
    expect(normaliseRepo('a/b/c')).toBeNull()
    expect(normaliseRepo('')).toBeNull()
  })
})
