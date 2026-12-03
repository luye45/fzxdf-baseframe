import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Plus,
  RotateCw,
  X,
} from 'lucide-react'
import { invoke, subscribe } from '../../core/ipc-bus'
import { useOj } from '../../core/oj'
import { Button, Input, cn } from '../../core/ui'
import type { OjNavigationState, OjTabsState } from '../../shared/types'

function useOjState(): OjTabsState {
  return useOj((store) => store.state)
}

export function OjPage() {
  const state = useOjState()
  const apply = useOj((store) => store.apply)
  const hostRef = useRef<HTMLDivElement>(null)
  const [address, setAddress] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reportBounds = useCallback(() => {
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    void invoke('oj:set-bounds', {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    const unsubscribe = subscribe('oj:state-changed', (payload) => {
      apply(payload as OjTabsState)
    })
    void invoke<OjTabsState>('oj:state')
      .catch(() => undefined)
      .then((initial) => {
        if (initial) apply(initial)
      })
    return unsubscribe
  }, [apply])

  useEffect(() => {
    reportBounds()
    void invoke('oj:show').catch(() => undefined)
    const onResize = () => reportBounds()
    window.addEventListener('resize', onResize)
    const observer = new ResizeObserver(onResize)
    if (hostRef.current) observer.observe(hostRef.current)
    return () => {
      window.removeEventListener('resize', onResize)
      observer.disconnect()
      void invoke('oj:hide').catch(() => undefined)
    }
  }, [reportBounds])

  useLayoutEffect(() => {
    if (state.navigation?.url) setAddress(state.navigation.url)
  }, [state.navigation?.url])

  const navigate = (action: 'back' | 'forward' | 'reload' | 'home', url?: string) => {
    setError(null)
    void invoke('oj:navigate', { action, url }).catch((cause) => {
      setError(cause instanceof Error ? cause.message : String(cause))
    })
  }

  const openAddress = () => {
    if (!address.trim()) return
    setError(null)
    void invoke('oj:navigate', { action: 'open', url: address })
      .then(() => reportBounds())
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : String(cause))
      })
  }

  const navigation: OjNavigationState | null = state.navigation

  return (
    <div className="flex h-full flex-col bg-background">
      <div className="flex h-[40px] shrink-0 items-center gap-1.5 border-b border-border bg-card/80 px-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={!navigation?.canGoBack}
          onClick={() => navigate('back')}
          title="后退"
        >
          <ArrowLeft size={15} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={!navigation?.canGoForward}
          onClick={() => navigate('forward')}
          title="前进"
        >
          <ArrowRight size={15} />
        </Button>
        <Button size="sm" variant="ghost" onClick={() => navigate('reload')} title="刷新">
          <RotateCw size={14} className={navigation?.loading ? 'animate-spin' : undefined} />
        </Button>
        <Button size="sm" variant="ghost" onClick={() => navigate('home')} title="OJ 首页">
          <Globe size={14} />
        </Button>
        <form
          className="min-w-0 flex-1"
          onSubmit={(event) => {
            event.preventDefault()
            openAddress()
          }}
        >
          <Input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="输入 OJ 地址，例如 /oj/problem/1001"
            spellCheck={false}
            className="h-7 rounded-md text-xs"
          />
        </form>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void invoke('oj:tabs-open', { url: address || 'https://code.xdf.cn/oj' })}
          title="新标签"
        >
          <Plus size={15} />
        </Button>
      </div>

      <div className="flex h-[34px] shrink-0 items-stretch gap-0.5 overflow-x-auto border-b border-border bg-sidebar px-1">
        {state.tabs.map((tab) => (
          <div
            key={tab.id}
            className={cn(
              'group flex max-w-[220px] items-center gap-1.5 rounded-t-md px-2.5 text-xs',
              tab.id === state.activeId
                ? 'bg-background font-medium text-foreground shadow-[inset_0_-2px_0_0_var(--color-primary)]'
                : 'text-muted-foreground hover:bg-muted',
            )}
          >
            <button
              type="button"
              onClick={() => void invoke('oj:tabs-activate', { id: tab.id })}
              className="min-w-0 flex-1 truncate py-1.5 text-left"
              title={tab.url}
            >
              {tab.title || tab.url}
            </button>
            <button
              type="button"
              onClick={() => void invoke('oj:tabs-close', { id: tab.id })}
              className="grid h-4 w-4 shrink-0 place-items-center rounded text-muted-foreground opacity-0 hover:bg-muted-foreground/20 group-hover:opacity-100"
              title="关闭标签"
            >
              <X size={11} />
            </button>
          </div>
        ))}
      </div>

      {error ? (
        <div className="shrink-0 border-b border-destructive/30 bg-destructive/10 px-3 py-1.5 text-[11px] text-destructive">
          {error}
        </div>
      ) : null}

      <div ref={hostRef} className="min-h-0 flex-1" />
    </div>
  )
}
