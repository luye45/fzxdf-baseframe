import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { CredentialHealth, CredentialInput, CredentialStatus } from '../../shared/types'
import {
  aggregateCredentialHealth,
  describeCredentialStatus,
} from '../../shared/credential-status'
import { jwtExpiresAt } from './jwt'
import { safeLog } from './logger'

interface VaultEntry {
  id: string
  type: string
  source: string
  encrypted: string
  expiresAt: number | null
  updatedAt: number
}

interface VaultFile {
  version: 1
  entries: VaultEntry[]
}

export class CredentialVault {
  private readonly file: string
  private entries: VaultEntry[] = []

  constructor(dir = app.getPath('userData')) {
    mkdirSync(dir, { recursive: true })
    this.file = path.join(dir, 'credentials.vault.json')
    this.load()
  }

  private load(): void {
    if (!existsSync(this.file)) return
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8')) as VaultFile
      this.entries = Array.isArray(parsed.entries) ? parsed.entries : []
    } catch (error) {
      safeLog('error', 'credential vault unreadable', { error: String(error) })
      this.entries = []
    }
  }

  private persist(): void {
    const data: VaultFile = { version: 1, entries: this.entries }
    writeFileSync(this.file, JSON.stringify(data, null, 2), { mode: 0o600 })
  }

  private encrypt(value: string): string {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('系统安全存储不可用，拒绝写入明文凭证')
    }
    return safeStorage.encryptString(value).toString('base64')
  }

  private decrypt(value: string): string {
    return safeStorage.decryptString(Buffer.from(value, 'base64'))
  }

  save(input: CredentialInput): CredentialStatus {
    const value = input.value.trim()
    if (!value) throw new Error('凭证内容不能为空')
    const expiresAt = input.expiresAt ?? (input.type === 'jwt' ? jwtExpiresAt(value) : null)
    const entry: VaultEntry = {
      id: input.id,
      type: input.type,
      source: input.source,
      encrypted: this.encrypt(value),
      expiresAt,
      updatedAt: Date.now(),
    }
    const index = this.entries.findIndex(
      (item) => item.id === input.id && item.source === input.source,
    )
    if (index >= 0) this.entries[index] = entry
    else this.entries.push(entry)
    this.persist()
    return describeCredentialStatus(entry)
  }

  remove(id: string, source: string): void {
    this.entries = this.entries.filter((item) => !(item.id === id && item.source === source))
    this.persist()
  }

  list(): CredentialStatus[] {
    return this.entries.map((entry) => describeCredentialStatus(entry))
  }

  get(id: string, source: string): string | null {
    const entry = this.entries.find((item) => item.id === id && item.source === source)
    if (!entry) return null
    try {
      return this.decrypt(entry.encrypted)
    } catch (error) {
      safeLog('error', 'credential decrypt failed', { id, source, error: String(error) })
      return null
    }
  }

  health(source: string): CredentialHealth {
    const related = this.entries
      .filter((entry) => entry.source === source)
      .map((entry) => describeCredentialStatus(entry))
    return aggregateCredentialHealth(source, related)
  }
}
