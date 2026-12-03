import { describe, expect, it } from 'vitest'
import { isAllowedOjUrl } from '../src/shared/oj-url'

describe('OJ navigation allow-list', () => {
  it('allows xdf.cn OJ hosts over https', () => {
    expect(isAllowedOjUrl('https://code.xdf.cn/oj')).toBe(true)
    expect(isAllowedOjUrl('https://code-file.xdf.cn/files/oj/a.png')).toBe(true)
  })

  it('rejects other hosts, protocols and malformed urls', () => {
    expect(isAllowedOjUrl('https://example.com/oj')).toBe(false)
    expect(isAllowedOjUrl('http://code.xdf.cn/oj')).toBe(false)
    expect(isAllowedOjUrl('javascript:alert(1)')).toBe(false)
    expect(isAllowedOjUrl('not a url')).toBe(false)
  })
})
