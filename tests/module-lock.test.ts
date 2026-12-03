import { describe, expect, it } from 'vitest'
import { isModuleLocked } from '../src/core/store'
import type { FeatureModule } from '../src/core/contract'
import { LayoutDashboard } from 'lucide-react'

function makeModule(overrides: Partial<FeatureModule> = {}): FeatureModule {
  return {
    id: 'demo',
    name: 'Demo',
    icon: LayoutDashboard,
    routes: [],
    nav: [],
    ...overrides,
  }
}

describe('module lock', () => {
  it('keeps modules without credential requirements enabled', () => {
    expect(isModuleLocked(makeModule(), {})).toBe(false)
  })

  it('greys out modules when a required source is expired', () => {
    const module = makeModule({ requiresCredentials: ['wowctv'] })
    expect(isModuleLocked(module, { wowctv: 'expired' })).toBe(true)
    expect(isModuleLocked(module, { wowctv: 'error' })).toBe(true)
    expect(isModuleLocked(module, { wowctv: 'missing' })).toBe(true)
  })

  it('keeps modules usable while credentials are valid or expiring', () => {
    const module = makeModule({ requiresCredentials: ['wowctv'] })
    expect(isModuleLocked(module, { wowctv: 'valid' })).toBe(false)
    expect(isModuleLocked(module, { wowctv: 'expiring' })).toBe(false)
  })

  it('honours an explicit disabled flag', () => {
    expect(isModuleLocked(makeModule({ enabled: false }), {})).toBe(true)
  })
})
