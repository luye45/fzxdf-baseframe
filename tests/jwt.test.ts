import { describe, expect, it } from 'vitest'
import { decodeJwtPayload, jwtExpiresAt } from '../src/main/core/jwt'

function jwt(payload: Record<string, unknown>): string {
  const encode = (value: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'HS512', typ: 'JWT' })}.${encode(payload)}.signature`
}

describe('jwt helpers', () => {
  it('decodes a base64url payload', () => {
    const token = jwt({ sub: '27002002', exp: 1792492254 })
    expect(decodeJwtPayload(token)).toMatchObject({ sub: '27002002', exp: 1792492254 })
  })

  it('converts exp seconds to milliseconds', () => {
    const token = jwt({ exp: 1792492254 })
    expect(jwtExpiresAt(token)).toBe(1792492254000)
  })

  it('returns null for opaque tokens', () => {
    expect(jwtExpiresAt('gk_mcp_token')).toBeNull()
    expect(decodeJwtPayload('not-a-jwt')).toBeNull()
  })

  it('returns null when exp is missing', () => {
    expect(jwtExpiresAt(jwt({ sub: 'x' }))).toBeNull()
  })
})
