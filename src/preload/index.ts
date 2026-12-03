import { contextBridge, ipcRenderer } from 'electron'
import type { IpcResult } from '../shared/types'

const api = {
  invoke: (channel: string, payload?: unknown): Promise<IpcResult> =>
    ipcRenderer.invoke(channel, payload),
  on: (channel: string, listener: (payload: unknown) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: unknown) => listener(payload)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.off(channel, handler)
  },
  platform: process.platform,
}

contextBridge.exposeInMainWorld('fzxdf', api)

export type FzxdfBridge = typeof api
