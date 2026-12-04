import { createHmac } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('./connection', () => ({ endSessionsOf: vi.fn(), forgetInstallation: vi.fn() }))

const { isSignedByGitHub } = await import('./webhook')
const sign = (body: string, secret: string) =>
  `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`

describe('isSignedByGitHub', () => {
  const body = '{"action":"revoked"}'

  it('accepts the exact body signed with the shared secret', () => {
    expect(isSignedByGitHub(body, sign(body, 'shh'), 'shh')).toBe(true)
  })

  it('refuses another secret, a changed body, no signature or no secret', () => {
    expect(isSignedByGitHub(body, sign(body, 'other'), 'shh')).toBe(false)
    expect(isSignedByGitHub(`${body} `, sign(body, 'shh'), 'shh')).toBe(false)
    expect(isSignedByGitHub(body, null, 'shh')).toBe(false)
    expect(isSignedByGitHub(body, sign(body, ''), '')).toBe(false)
  })
})
