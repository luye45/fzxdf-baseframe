import { describe, expect, it } from 'vitest'
import {
  aggregateCredentialHealth,
  describeCredentialStatus,
  EXPIRING_WINDOW_MS,
  summarizeCredentialHealth,
} from '../src/shared/credential-status'

const now = 1_800_000_000_000

function status(expiresAt: number | null) {
  return describeCredentialStatus({
    id: 'demo-token',
    type: 'jwt',
    source: 'example',
    expiresAt,
    updatedAt: now,
    now,
  })
}

describe('credential status', () => {
  it('treats credentials without expiry as valid', () => {
    expect(status(null)).toMatchObject({ status: 'valid', message: undefined })
  })

  it('marks credentials expiring inside the 48h window', () => {
    expect(status(now + EXPIRING_WINDOW_MS - 1).status).toBe('expiring')
    expect(status(now + EXPIRING_WINDOW_MS + 1).status).toBe('valid')
  })

  it('marks credentials expired at or before now', () => {
    expect(status(now).status).toBe('expired')
    expect(status(now - 1).status).toBe('expired')
  })
})

describe('credential health aggregation', () => {
  it('reports missing when there are no credentials', () => {
    expect(aggregateCredentialHealth('example', [])).toEqual({
      source: 'example',
      status: 'missing',
      expiresAt: null,
    })
  })

  it('reports the worst status and soonest expiry', () => {
    expect(
      aggregateCredentialHealth('example', [
        { status: 'valid', expiresAt: now + 10 },
        { status: 'expired', expiresAt: now - 5 },
        { status: 'expiring', expiresAt: now + 3 },
      ]),
    ).toEqual({ source: 'example', status: 'expired', expiresAt: now - 5 })
  })

  it('ignores null expiries when choosing the soonest', () => {
    expect(
      aggregateCredentialHealth('example', [
        { status: 'valid', expiresAt: null },
        { status: 'valid', expiresAt: now + 100 },
      ]).expiresAt,
    ).toBe(now + 100)
  })
})

describe('credential health summary', () => {
  it('keeps the worst status per source', () => {
    expect(
      summarizeCredentialHealth([
        { source: 'example', status: 'valid' },
        { source: 'example', status: 'expiring' },
        { source: 'oj', status: 'expired' },
      ]),
    ).toEqual({ example: 'expiring', oj: 'expired' })
  })

  it('reports required sources without credentials as missing', () => {
    expect(
      summarizeCredentialHealth(
        [{ source: 'example', status: 'valid' }],
        ['example', 'wowctv'],
      ),
    ).toEqual({ example: 'valid', wowctv: 'missing' })
  })
})
