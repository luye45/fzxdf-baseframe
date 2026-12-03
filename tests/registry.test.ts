import { describe, expect, it } from 'vitest'
import { allCommands, getModule, getRoute, modules } from '../src/core/registry'

describe('feature registry', () => {
  it('registers the example module', () => {
    expect(getModule('example')?.name).toBe('示例模块')
    expect(getRoute('/example')?.route.title).toBe('示例模块')
  })

  it('exposes commands with module names', () => {
    expect(allCommands().some((command) => command.module === '示例模块')).toBe(true)
  })

  it('keeps module ids unique', () => {
    const ids = modules.map((module) => module.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
