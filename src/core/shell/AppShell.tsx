import { useEffect, useState } from 'react'
import { invoke } from '../ipc-bus'
import { readRouteHash } from '../navigation'
import {
  getRoute,
  modules as registeredModules,
  requiredCredentialSources,
} from '../registry'
import { initTheme, isModuleLocked, useShell } from '../store'
import { Button, EmptyState, Spinner } from '../ui'
import { CommandPalette } from './CommandPalette'
import { Sidebar } from './Sidebar'
import { StatusBar } from './StatusBar'
import { TitleBar } from './TitleBar'

export function AppShell() {
  const activePath = useShell((state) => state.activePath)
  const navigate = useShell((state) => state.navigate)
  const setModules = useShell((state) => state.setModules)
  const refreshCredentialHealth = useShell((state) => state.refreshCredentialHealth)
  const credentialHealth = useShell((state) => state.credentialHealth)
  const navigateToSettings = () => navigate('/settings')
  const [dbReady, setDbReady] = useState(false)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    initTheme()
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        setModules(registeredModules)
        navigate(readRouteHash(registeredModules[0]?.routes[0]?.path ?? '/'))
        const info = await invoke<{ ready: boolean }>('core:database-info')
        if (!cancelled) setDbReady(Boolean(info?.ready))
        if (!cancelled) await refreshCredentialHealth(requiredCredentialSources())
      } catch {
        if (!cancelled) setDbReady(false)
      } finally {
        if (!cancelled) setBooting(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [navigate, refreshCredentialHealth, setModules])

  const matched = getRoute(activePath)
  const Route = matched?.route.element
  const fullBleed = matched?.route.fullBleed ?? false
  const locked = matched ? isModuleLocked(matched.module, credentialHealth) : false

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
      <TitleBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto">
          {booting ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <Spinner />
            </div>
          ) : locked && matched ? (
            <div className="p-8">
              <EmptyState
                title={`${matched.module.name} 暂不可用`}
                description="该模块依赖的凭证缺失、过期或校验失败。请到设置中检查凭证状态。"
                action={
                  <Button variant="primary" onClick={navigateToSettings}>
                    去设置
                  </Button>
                }
              />
            </div>
          ) : Route ? (
            <div
              className={
                fullBleed
                  ? 'h-full w-full'
                  : 'mx-auto w-full max-w-6xl px-6 py-6'
              }
            >
              <Route />
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="页面不存在"
                description={`没有注册路径 ${activePath}，请检查模块 registry。`}
              />
            </div>
          )}
        </main>
      </div>
      <StatusBar dbReady={dbReady} />
      <CommandPalette />
    </div>
  )
}
