export const OJ_ALLOWED_HOSTS = ['code.xdf.cn', 'code-file.xdf.cn'] as const
export const OJ_HOME = 'https://code.xdf.cn/oj'

export function isAllowedOjUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return false
    return OJ_ALLOWED_HOSTS.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
    )
  } catch {
    return false
  }
}

/**
 * Turns whatever the user typed in the OJ address bar into a navigable URL.
 * Bare hosts/paths are anchored to the OJ home. Returns null when the result
 * falls outside the allow-list so callers can reject it.
 */
export function normalizeOjUrl(input: string): string | null {
  const value = input.trim()
  if (!value) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value)
    ? value
    : value.startsWith('/')
      ? `https://code.xdf.cn${value}`
      : `https://${value}`
  return isAllowedOjUrl(withScheme) ? withScheme : null
}
