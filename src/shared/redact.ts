const SECRET_KEYS = /(token|cookie|password|passwd|secret|authorization|e2mf|jwt)/i
const SECRET_VALUE = /^(eyJ[\w-]*\.|[0-9a-f]{32}$)/

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[depth-limit]'
  if (typeof value === 'string') {
    return SECRET_VALUE.test(value) ? '[redacted]' : value
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1))
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      result[key] = SECRET_KEYS.test(key) ? '[redacted]' : redact(item, depth + 1)
    }
    return result
  }
  return value
}
