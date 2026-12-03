import type { ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { CredentialSpec } from './credentials'

export interface RouteDefinition {
  path: string
  title: string
  element: ComponentType
  fullBleed?: boolean
}

export interface NavItem {
  path: string
  label: string
  icon?: LucideIcon
  order?: number
  badge?: string
}

export interface CommandDefinition {
  id: string
  title: string
  subtitle?: string
  keywords?: string[]
  icon?: LucideIcon
  run: () => void | Promise<void>
}

export interface SettingsSection {
  id: string
  title: string
  description?: string
  component: ComponentType
}

export interface FeatureModule {
  id: string
  name: string
  icon: LucideIcon
  order?: number
  description?: string
  requiresCredentials?: string[]
  routes: RouteDefinition[]
  nav: NavItem[]
  commands?: CommandDefinition[]
  settings?: SettingsSection
  credentials?: CredentialSpec[]
  enabled?: boolean
}
