import { create } from 'zustand'
import type { FeatureModule } from './contract'
import type { CredentialState, CredentialStatus, ThemeMode } from '../shared/types'
import { summarizeCredentialHealth } from '../shared/credential-status'
import { invoke } from './ipc-bus'

const THEME_KEY = 'fzxdf.theme'

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function readTheme(): ThemeMode {
  const value = safeStorage()?.getItem(THEME_KEY)
  return value === 'light' || value === 'dark' ? value : 'system'
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  const dark = mode === 'dark' || (mode === 'system' && prefersDark)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

interface ShellState {
  modules: FeatureModule[]
  activeModuleId: string
  activePath: string
  sidebarCollapsed: boolean
  theme: ThemeMode
  commandOpen: boolean
  credentialsHealthy: boolean
  credentialHealth: Record<string, CredentialState>
  setModules: (modules: FeatureModule[]) => void
  navigate: (path: string) => void
  toggleSidebar: () => void
  setTheme: (theme: ThemeMode) => void
  setCommandOpen: (open: boolean) => void
  refreshCredentialHealth: (requiredSources?: Iterable<string>) => Promise<void>
}

export const useShell = create<ShellState>((set, get) => ({
  modules: [],
  activeModuleId: '',
  activePath: '/',
  sidebarCollapsed: false,
  theme: readTheme(),
  commandOpen: false,
  credentialsHealthy: true,
  credentialHealth: {},
  setModules: (modules) => {
    if (modules.length === 0) return
    const current =
      modules.find((item) => item.id === get().activeModuleId) ?? modules[0]
    const activePath = current.routes.some((route) => route.path === get().activePath)
      ? get().activePath
      : current.routes[0]?.path ?? '/'
    set({ modules, activeModuleId: current.id, activePath })
  },
  navigate: (path) => {
    const module = get().modules.find((item) =>
      item.routes.some((route) => route.path === path),
    )
    if (!module) return
    set({ activePath: path, activeModuleId: module.id })
    window.history.replaceState(null, '', `#${path}`)
  },
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setTheme: (theme) => {
    safeStorage()?.setItem(THEME_KEY, theme)
    applyTheme(theme)
    set({ theme })
  },
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  refreshCredentialHealth: async (requiredSources = []) => {
    try {
      const list = await invoke<CredentialStatus[]>('core:credentials-list')
      if (!Array.isArray(list)) return
      set({
        credentialHealth: summarizeCredentialHealth(list, requiredSources),
        credentialsHealthy: list.every((item) => item.status !== 'expired'),
      })
    } catch {
      // keep the last known health when the bridge is unavailable
    }
  },
}))

export function isModuleLocked(
  module: FeatureModule,
  health: Record<string, CredentialState>,
): boolean {
  if (module.enabled === false) return true
  return (module.requiresCredentials ?? []).some((source) => {
    const state = health[source]
    return state === 'expired' || state === 'error' || state === 'missing'
  })
}

export function initTheme(): void {
  if (typeof window === 'undefined') return
  applyTheme(useShell.getState().theme)
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (useShell.getState().theme === 'system') applyTheme('system')
  })
}

/**
 * Periodically re-derives credential health so the title-bar light and
 * module gating flip to "expired" even when the app stays open across a
 * token's expiry. Returns an unsubscribe function.
 */
export function startCredentialHealthPolling(
  requiredSources: Iterable<string>,
  intervalMs = 60_000,
): () => void {
  const sources = [...requiredSources]
  const tick = () => void useShell.getState().refreshCredentialHealth(sources)
  tick()
  const timer = setInterval(tick, intervalMs)
  return () => clearInterval(timer)
}
