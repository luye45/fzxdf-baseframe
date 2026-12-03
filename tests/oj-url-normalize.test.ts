import { describe, expect, it } from 'vitest'
import { normalizeOjUrl } from '../src/shared/oj-url'

describe('OJ address bar normalization', () => {
  it('anchors bare paths to the OJ home', () => {
    expect(normalizeOjUrl('/oj/problem/1001')).toBe('https://code.xdf.cn/oj/problem/1001')
  })

  it('prefixes https for bare hosts', () => {
    expect(normalizeOjUrl('code.xdf.cn/oj/training')).toBe(
      'https://code.xdf.cn/oj/training',
    )
  })

  it('keeps an existing https url', () => {
    expect(normalizeOjUrl('https://code-file.xdf.cn/files/oj/a.png')).toBe(
      'https://code-file.xdf.cn/files/oj/a.png',
    )
  })

  it('rejects blank, non-https and off-site urls', () => {
    expect(normalizeOjUrl('   ')).toBeNull()
    expect(normalizeOjUrl('http://code.xdf.cn/oj')).toBeNull()
    expect(normalizeOjUrl('https://example.com/oj')).toBeNull()
    expect(normalizeOjUrl('javascript:alert(1)')).toBeNull()
  })
})
