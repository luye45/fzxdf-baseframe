import { describe, expect, it } from 'vitest'
import { redact } from '../src/shared/redact'

describe('log redaction', () => {
  it('redacts secret keys at any depth', () => {
    const result = redact({
      token: 'abc',
      nested: { password: 'p@ss', cookie: 'e2mf=123' },
      safe: 'ok',
    }) as Record<string, unknown>
    expect(result.token).toBe('[redacted]')
    expect(result.safe).toBe('ok')
    expect((result.nested as Record<string, unknown>).password).toBe('[redacted]')
    expect((result.nested as Record<string, unknown>).cookie).toBe('[redacted]')
  })

  it('redacts JWT-like string values', () => {
    const result = redact({
      header: 'eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiIxIn0.sig',
      e2mf: '0123456789abcdef0123456789abcdef',
    }) as Record<string, unknown>
    expect(result.header).toBe('[redacted]')
    expect(result.e2mf).toBe('[redacted]')
  })

  it('keeps ordinary text', () => {
    expect(redact({ message: 'lesson 12 ready' })).toEqual({
      message: 'lesson 12 ready',
    })
  })
})
