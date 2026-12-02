import { describe, expect, it } from 'vitest'
import { formatEvent, resumeFrom } from './sse'

describe('live event stream', () => {
  it('writes the row id as the SSE id so the browser resumes after it', () => {
    const text = formatEvent({
      id: 42,
      kind: 'log',
      stage: 'fix',
      message: 'Patch for #1.',
      data: {},
      createdAt: new Date('2026-12-02T09:14:02Z'),
    })
    expect(text.startsWith('id: 42\nevent: log\ndata: ')).toBe(true)
    expect(text.endsWith('\n\n')).toBe(true)
    expect(JSON.parse(text.split('data: ')[1] ?? '').message).toBe('Patch for #1.')
  })

  it('resumes from Last-Event-ID first, then ?after=, and never from garbage', () => {
    expect(resumeFrom('17', '3')).toBe(17)
    expect(resumeFrom(null, '3')).toBe(3)
    expect(resumeFrom(null, null)).toBe(0)
    expect(resumeFrom('abc', null)).toBe(0)
    expect(resumeFrom('-5', null)).toBe(0)
  })
})
