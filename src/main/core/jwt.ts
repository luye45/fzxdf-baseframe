export interface JwtPayload {
  exp?: number
  iat?: number
  [key: string]: unknown
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.trim().split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const json = Buffer.from(padded, 'base64').toString('utf8')
    const payload = JSON.parse(json) as unknown
    return payload && typeof payload === 'object' ? (payload as JwtPayload) : null
  } catch {
    return null
  }
}

/** 返回毫秒时间戳；非 JWT 或无 exp 时返回 null。 */
export function jwtExpiresAt(token: string): number | null {
  const payload = decodeJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) return null
  return payload.exp * 1000
}
