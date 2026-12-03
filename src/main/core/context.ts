import type { AppDatabase } from './db'
import type { CredentialVault } from './credentials'
import type { IpcMain } from 'electron'

export interface MainFeatureContext {
  db: AppDatabase
  credentials: CredentialVault
  ipc: Pick<IpcMain, 'handle'>
  userDataPath: string
  log: (message: string, meta?: unknown) => void
}

export interface MainFeatureModule {
  id: string
  register(ctx: MainFeatureContext): void | Promise<void>
}
