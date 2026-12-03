import { Database, Moon, Sun, SunMoon } from 'lucide-react'
import { useShell } from '../store'
import type { ThemeMode } from '../../shared/types'

const THEME_ORDER: ThemeMode[] = ['system', 'light', 'dark']
const THEME_LABEL: Record<ThemeMode, string> = {
  system: '跟随系统',
  light: '浅色',
  dark: '深色',
}

export function StatusBar({ dbReady }: { dbReady: boolean }) {
  const theme = useShell((state) => state.theme)
  const setTheme = useShell((state) => state.setTheme)
  const healthy = useShell((state) => state.credentialsHealthy)
  const Icon = theme === 'system' ? SunMoon : theme === 'dark' ? Moon : Sun

  return (
    <footer className="flex h-[28px] shrink-0 items-center gap-4 border-t border-border bg-card/80 px-3 text-[11px] text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`h-1.5 w-1.5 rounded-full ${healthy ? 'bg-emerald-500' : 'bg-red-500'}`}
        />
        {healthy ? '凭证健康' : '需登录'}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Database size={11} />
        SQLite {dbReady ? '已连接' : '未连接'}
      </span>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => {
          const index = THEME_ORDER.indexOf(theme)
          setTheme(THEME_ORDER[(index + 1) % THEME_ORDER.length])
        }}
        className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-muted hover:text-foreground"
      >
        <Icon size={11} />
        {THEME_LABEL[theme]}
      </button>
    </footer>
  )
}
