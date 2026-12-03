import type { IpcResult } from '../shared/types'

export async function invoke<T = unknown>(channel: string, payload?: unknown): Promise<T> {
  if (!window.fzxdf) throw new Error('preload bridge unavailable')
  const result = (await window.fzxdf.invoke(channel, payload)) as IpcResult<T>
  if (!result?.ok) throw new Error(result?.error ?? `IPC ${channel} failed`)
  return result.data as T
}

export function subscribe(
  channel: string,
  listener: (payload: unknown) => void,
): () => void {
  if (!window.fzxdf) return () => {}
  return window.fzxdf.on(channel, listener)
}
