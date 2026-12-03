export const OJ_ALLOWED_HOSTS = ['code.xdf.cn', 'code-file.xdf.cn'] as const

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
