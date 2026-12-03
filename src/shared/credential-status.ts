import type { CredentialHealth, CredentialState } from './types'

export const EXPIRING_WINDOW_MS = 48 * 60 * 60 * 1000

export interface CredentialStatusInput {
  id: string
  type: string
  source: string
  expiresAt: number | null
  updatedAt: number
  now?: number
}

export function describeCredentialStatus(input: CredentialStatusInput) {
  const now = input.now ?? Date.now()
  let status: CredentialState = 'valid'
  let message: string | undefined
  if (input.expiresAt) {
    const remaining = input.expiresAt - now
    if (remaining <= 0) {
      status = 'expired'
      message = '凭证已过期'
    } else if (remaining <= EXPIRING_WINDOW_MS) {
      status = 'expiring'
      message = '凭证即将过期'
    }
  }
  return {
    id: input.id,
    type: input.type,
    source: input.source,
    status,
    expiresAt: input.expiresAt,
    updatedAt: input.updatedAt,
    message,
  }
}

export function aggregateCredentialHealth(
  source: string,
  entries: Array<{ status: CredentialState; expiresAt: number | null }>,
): CredentialHealth {
  if (entries.length === 0) return { source, status: 'missing', expiresAt: null }
  const statuses = entries.map((entry) => entry.status)
  const status: CredentialState = statuses.includes('expired')
    ? 'expired'
    : statuses.includes('error')
      ? 'error'
      : statuses.includes('expiring')
        ? 'expiring'
        : 'valid'
  const expiresAt =
    entries
      .map((entry) => entry.expiresAt)
      .filter((value): value is number => typeof value === 'number')
      .sort((a, b) => a - b)[0] ?? null
  return { source, status, expiresAt }
}

const SEVERITY: Record<CredentialState, number> = {
  valid: 0,
  expiring: 1,
  error: 2,
  expired: 3,
  missing: 4,
}

/**
 * Builds a per-source status map for module gating. Sources that a module
 * requires but that have no saved credential are explicitly reported as
 * `missing` instead of being absent from the map.
 */
export function summarizeCredentialHealth(
  entries: Array<{ source: string; status: CredentialState }>,
  requiredSources: Iterable<string> = [],
): Record<string, CredentialState> {
  const health: Record<string, CredentialState> = {}
  for (const entry of entries) {
    const current = health[entry.source]
    if (!current || SEVERITY[entry.status] > SEVERITY[current]) {
      health[entry.source] = entry.status
    }
  }
  for (const source of requiredSources) {
    if (!(source in health)) health[source] = 'missing'
  }
  return health
}
