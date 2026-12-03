import type { AppDatabase } from './db'
import type { OjTabRepository } from './oj-view'
import type { OjTab } from '../../shared/types'

interface OjTabRow {
  id: string
  title: string
  url: string
}

/** Persists OJ tabs in SQLite so the tab strip survives restarts. */
export class SqliteOjTabRepository implements OjTabRepository {
  constructor(private readonly db: AppDatabase) {}

  list(): OjTab[] {
    return this.db.raw
      .prepare('SELECT id, title, url FROM oj_tabs ORDER BY position ASC')
      .all() as OjTabRow[]
  }

  save(tabs: OjTab[]): void {
    const replace = this.db.raw.transaction((items: OjTab[]) => {
      this.db.raw.prepare('DELETE FROM oj_tabs').run()
      const insert = this.db.raw.prepare(
        'INSERT INTO oj_tabs (id, title, url, position, created_at) VALUES (?, ?, ?, ?, ?)',
      )
      const now = Date.now()
      items.forEach((tab, index) => {
        insert.run(tab.id, tab.title, tab.url, index, now)
      })
    })
    replace(tabs)
  }
}
