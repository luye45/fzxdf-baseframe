import { app } from 'electron'
import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { safeLog } from './logger'
import { applyMigrations } from './db-schema'

export interface AppDatabase {
  raw: Database.Database
  path: string
  version: string
}

export { applyMigrations }
export { MIGRATIONS } from './db-schema'
export type { Migration } from './db-schema'

export function openDatabase(file?: string): AppDatabase {
  const target = file ?? path.join(app.getPath('userData'), 'workbench.sqlite')
  mkdirSync(path.dirname(target), { recursive: true })
  const db = new Database(target)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  applyMigrations(db)
  safeLog('info', 'database ready', {
    file: target,
    version: String(db.pragma('user_version', { simple: true }) ?? 0),
  })
  return {
    raw: db,
    path: target,
    version: String(db.pragma('user_version', { simple: true }) ?? 0),
  }
}
