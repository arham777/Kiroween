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

  it('orders numbers by value, so run-2 comes before run-10', () => {
    expect(branchOptions(['guardian/run-10', 'guardian/run-2'], 'main', 'main')).toEqual([
      'main',
      'guardian/run-2',
      'guardian/run-10',
    ])
  })

  it('lists each branch once', () => {
    expect(branchOptions(['main', 'dev'], 'main', 'dev')).toEqual(['main', 'dev'])
  })
})
