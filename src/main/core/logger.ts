import log from 'electron-log/main'
import { redact } from '../../shared/redact'

log.initialize()
log.transports.file.level = 'info'
log.transports.console.level = 'debug'

export function safeLog(
  level: 'info' | 'warn' | 'error' | 'debug',
  message: string,
  meta?: unknown,
): void {
  if (meta === undefined) log[level](message)
  else log[level](message, redact(meta))
}

export { log as logger }
