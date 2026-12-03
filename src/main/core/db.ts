import { app } from 'electron'
import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { safeLog } from './logger'

export interface AppDatabase {
  raw: Database.Database
  path: string
  version: string
}

export interface Migration {
  version: number
  sql: string
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS credentials (
        id TEXT NOT NULL,
        type TEXT NOT NULL,
        encrypted_value TEXT NOT NULL,
        expires_at INTEGER,
        source TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'valid',
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (id, source)
      );
      CREATE TABLE IF NOT EXISTS lessons (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        title TEXT NOT NULL,
        teacher TEXT,
        start_at INTEGER NOT NULL,
        end_at INTEGER NOT NULL,
        location TEXT,
        raw_json TEXT,
        synced_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS problems (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        title TEXT NOT NULL,
        difficulty TEXT,
        tags_json TEXT,
        content TEXT,
        limits_json TEXT,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        problem_id TEXT,
        username TEXT,
        status TEXT,
        score REAL,
        submit_at INTEGER,
        raw_json TEXT
      );
      CREATE TABLE IF NOT EXISTS problem_sets (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        problem_ids_json TEXT,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS user_problem_status (
        source TEXT NOT NULL,
        username TEXT NOT NULL,
        problem_id TEXT NOT NULL,
        status TEXT,
        attempts INTEGER DEFAULT 0,
        PRIMARY KEY (source, username, problem_id)
      );
      CREATE TABLE IF NOT EXISTS classes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        team_ids_json TEXT NOT NULL DEFAULT '[]',
        primary_team TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS supervisions (
        id TEXT PRIMARY KEY,
        teacher TEXT NOT NULL,
        course TEXT NOT NULL,
        score_ability REAL,
        score_behavior REAL,
        draft_json TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS resources (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        name TEXT NOT NULL,
        path TEXT NOT NULL,
        size INTEGER,
        modified_at INTEGER,
        favorite INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS oj_tabs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        position INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lessons_start ON lessons(start_at);
      CREATE INDEX IF NOT EXISTS idx_submissions_problem ON submissions(problem_id);
      CREATE INDEX IF NOT EXISTS idx_oj_tabs_position ON oj_tabs(position);
    `,
  },
]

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

export function applyMigrations(db: Database.Database, migrations = MIGRATIONS): void {
  const current = Number(db.pragma('user_version', { simple: true }) ?? 0)
  for (const migration of migrations) {
    if (migration.version <= current) continue
    db.transaction(() => {
      db.exec(migration.sql)
      db.pragma(`user_version = ${migration.version}`)
    })()
  }
}
