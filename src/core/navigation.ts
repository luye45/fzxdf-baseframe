export function routeHash(path: string): string {
  return `#${path}`
}

export function readRouteHash(fallback = '/'): string {
  const raw = window.location.hash.replace(/^#/, '')
  return raw.startsWith('/') ? raw : fallback
}
