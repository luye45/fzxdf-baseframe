import type { IpcMainInvokeEvent } from 'electron'
import type { IpcResult } from '../../shared/types'
import { safeLog } from './logger'

export function toIpcResult<T>(data: T): IpcResult<T> {
  return { ok: true, data }
}

export function toIpcError(error: unknown): IpcResult<never> {
  const message = error instanceof Error ? error.message : String(error)
  safeLog('error', 'ipc handler failed', { message })
  return { ok: false, error: message }
}

export function isTrustedSender(
  event: IpcMainInvokeEvent,
  allowedPrefixes: string[],
): boolean {
  const url = event.senderFrame?.url ?? ''
  if (!url) return false
  return allowedPrefixes.some((prefix) => url.startsWith(prefix))
}

export function guard<TArgs extends unknown[], TResult>(
  handler: (...args: TArgs) => TResult | Promise<TResult>,
): (event: IpcMainInvokeEvent, ...args: TArgs) => Promise<IpcResult<TResult>> {
  return async (_event: IpcMainInvokeEvent, ...args: TArgs) => {
    try {
      return toIpcResult(await handler(...args))
    } catch (error) {
      return toIpcError(error)
    }
  }
}
