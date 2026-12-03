export type ThemeMode = 'system' | 'light' | 'dark'

export type CredentialState = 'valid' | 'expiring' | 'expired' | 'missing' | 'error'

export interface CredentialStatus {
  id: string
  type: string
  source: string
  status: CredentialState
  expiresAt: number | null
  updatedAt: number
  message?: string
}

export interface CredentialInput {
  id: string
  type: string
  source: string
  value: string
  expiresAt?: number | null
}

export interface CredentialHealth {
  source: string
  status: CredentialState
  expiresAt: number | null
  message?: string
}

export interface AppInfo {
  name: string
  version: string
  platform: string
  arch: string
  electron: string
  isPackaged: boolean
}

export interface DatabaseInfo {
  path: string
  ready: boolean
  version: string
}

export interface IpcResult<T = unknown> {
  ok: boolean
  data?: T
  error?: string
}

export interface LessonRecord {
  id: string
  source: string
  title: string
  teacher: string | null
  startAt: number
  endAt: number
  location: string | null
  rawJson: string | null
  syncedAt: number
}

export interface ClassRecord {
  id: string
  name: string
  teamIdsJson: string
  primaryTeam: string | null
  createdAt: number
}

export interface SupervisionRecord {
  id: string
  teacher: string
  course: string
  scoreAbility: number | null
  scoreBehavior: number | null
  draftJson: string | null
  status: 'draft' | 'submitted'
  createdAt: number
}

export interface ResourceRecord {
  id: string
  source: string
  name: string
  path: string
  size: number | null
  modifiedAt: number | null
  favorite: number
}

export interface OjTab {
  id: string
  title: string
  url: string
}

export interface OjTabsState {
  tabs: OjTab[]
  activeId: string | null
  navigation: OjNavigationState | null
}

export interface OjNavigationState {
  url: string
  title: string
  canGoBack: boolean
  canGoForward: boolean
  loading: boolean
}
