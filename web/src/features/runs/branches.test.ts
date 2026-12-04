import { describe, expect, it } from 'vitest'
import { branchOptions } from './branches'

describe('branchOptions', () => {
  it('lists the default branch first, then the others by name', () => {
    expect(branchOptions(['zeta', 'main', 'alpha'], 'main', 'main')).toEqual([
      'main',
      'alpha',
      'zeta',
    ])
  })

  it('keeps the chosen branch even when GitHub did not return it', () => {
    expect(branchOptions(['main'], 'main', 'release/1.2')).toEqual(['main', 'release/1.2'])
  })

  it('lists each branch once', () => {
    expect(branchOptions(['main', 'dev'], 'main', 'dev')).toEqual(['main', 'dev'])
  })
})
