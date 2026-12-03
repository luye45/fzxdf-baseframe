import {
  WebContentsView,
  session,
  shell,
  type BrowserWindow,
  type Rectangle,
} from 'electron'
import type { OjNavigationState, OjTab, OjTabsState } from '../../shared/types'
import { isAllowedOjUrl, normalizeOjUrl, OJ_HOME } from '../../shared/oj-url'
import { safeLog } from './logger'

export const OJ_PARTITION = 'persist:oj'
export { OJ_HOME }

export interface OjTabRepository {
  list(): OjTab[]
  save(tabs: OjTab[]): void
}

export interface OjViewManagerOptions {
  repo: OjTabRepository
  onState: (state: OjTabsState) => void
}

interface TabView {
  tab: OjTab
  view: WebContentsView
  navigation: OjNavigationState
}

function newId(): string {
  return `oj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function safeTitle(url: string): string {
  try {
    const parsed = new URL(url)
    const last = parsed.pathname.split('/').filter(Boolean).pop()
    return last ? `${parsed.hostname}/${last}` : parsed.hostname
  } catch {
    return url
  }
}

/**
 * 第一阶段 OJ 网页容器：独立 session + 多标签 WebContentsView。
 * 不接管 OJ 凭证、不直调 API；注入入口仅预留，默认不启用。
 */
export class OjViewManager {
  private readonly repo: OjTabRepository
  private readonly onState: (state: OjTabsState) => void
  private readonly tabs = new Map<string, TabView>()
  private owner: BrowserWindow | null = null
  private activeId: string | null = null
  private bounds: Rectangle = { x: 0, y: 0, width: 0, height: 0 }
  private visible = false

  constructor(options: OjViewManagerOptions) {
    this.repo = options.repo
    this.onState = options.onState
  }

  attach(win: BrowserWindow): void {
    this.owner = win
    const saved = this.repo.list()
    for (const tab of saved) this.ensureView(tab)
    if (saved.length > 0) this.activeId = saved[0].id
    else this.open(OJ_HOME)
    this.emit()
  }

  private ensureView(tab: OjTab): TabView {
    const existing = this.tabs.get(tab.id)
    if (existing) return existing
    const view = new WebContentsView({
      webPreferences: {
        partition: OJ_PARTITION,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    })
    view.setBackgroundColor('#ffffff')
    view.setVisible(false)
    const entry: TabView = {
      tab,
      view,
      navigation: {
        url: tab.url,
        title: tab.title,
        canGoBack: false,
        canGoForward: false,
        loading: false,
      },
    }
    this.bindEvents(entry)
    this.tabs.set(tab.id, entry)
    if (isAllowedOjUrl(tab.url)) void view.webContents.loadURL(tab.url)
    return entry
  }

  private bindEvents(entry: TabView): void {
    const contents = entry.view.webContents
    contents.setWindowOpenHandler(({ url }) => {
      if (isAllowedOjUrl(url)) this.open(url)
      else if (url.startsWith('https:')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    contents.on('will-navigate', (event, url) => {
      if (isAllowedOjUrl(url)) return
      event.preventDefault()
      if (url.startsWith('https:')) void shell.openExternal(url)
    })
    const sync = () => this.syncNavigation(entry)
    contents.on('did-start-loading', sync)
    contents.on('did-stop-loading', sync)
    contents.on('did-navigate', sync)
    contents.on('did-navigate-in-page', sync)
    contents.on('page-title-updated', sync)
  }

  private syncNavigation(entry: TabView): void {
    const contents = entry.view.webContents
    const url = contents.getURL()
    entry.navigation = {
      url: url || entry.tab.url,
      title: contents.getTitle() || safeTitle(url || entry.tab.url),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
      loading: contents.isLoading(),
    }
    if (url && isAllowedOjUrl(url)) {
      entry.tab = { ...entry.tab, url, title: entry.navigation.title }
      this.persist()
    }
    this.emit()
  }

  private persist(): void {
    this.repo.save([...this.tabs.values()].map((entry) => entry.tab))
  }

  private emit(): void {
    this.onState(this.snapshot())
  }

  snapshot(): OjTabsState {
    const tabs = [...this.tabs.values()].map((entry) => entry.tab)
    const active = this.activeId ? this.tabs.get(this.activeId) : undefined
    return {
      tabs,
      activeId: active ? active.tab.id : null,
      navigation: active ? active.navigation : null,
    }
  }

  open(url: string): OjTabsState {
    const target = normalizeOjUrl(url) ?? OJ_HOME
    const tab: OjTab = { id: newId(), title: safeTitle(target), url: target }
    const entry = this.ensureView(tab)
    this.activeId = tab.id
    this.persist()
    if (this.activeId) this.applyVisibility()
    entry.view.webContents.focus()
    this.emit()
    return this.snapshot()
  }

  close(id: string): OjTabsState {
    const entry = this.tabs.get(id)
    if (!entry) return this.snapshot()
    this.tabs.delete(id)
    if (this.owner && this.owner.contentView.children.includes(entry.view)) {
      this.owner.contentView.removeChildView(entry.view)
    }
    try {
      entry.view.webContents.close()
    } catch {
      // ignore teardown races
    }
    if (this.activeId === id) {
      this.activeId = this.tabs.keys().next().value ?? null
      if (!this.activeId) return this.open(OJ_HOME)
    }
    this.persist()
    this.applyVisibility()
    this.emit()
    return this.snapshot()
  }

  activate(id: string): OjTabsState {
    if (!this.tabs.has(id)) return this.snapshot()
    this.activeId = id
    this.persist()
    this.applyVisibility()
    this.tabs.get(id)?.view.webContents.focus()
    this.emit()
    return this.snapshot()
  }

  navigate(action: 'back' | 'forward' | 'reload' | 'home' | 'open', url?: string): OjTabsState {
    const active = this.activeId ? this.tabs.get(this.activeId) : undefined
    const contents = active?.view.webContents
    if (!active || !contents) return this.snapshot()
    switch (action) {
      case 'back':
        if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack()
        break
      case 'forward':
        if (contents.navigationHistory.canGoForward()) contents.navigationHistory.goForward()
        break
      case 'reload':
        contents.reload()
        break
      case 'home':
        void contents.loadURL(OJ_HOME)
        break
      case 'open': {
        const target = url ? normalizeOjUrl(url) : null
        if (target) void contents.loadURL(target)
        break
      }
    }
    this.emit()
    return this.snapshot()
  }

  setBounds(bounds: Rectangle): void {
    this.bounds = bounds
    this.applyVisibility()
  }

  setVisible(visible: boolean): void {
    this.visible = visible
    this.applyVisibility()
  }

  private applyVisibility(): void {
    if (!this.owner) return
    for (const [id, entry] of this.tabs) {
      const shouldShow = this.visible && id === this.activeId
      entry.view.setVisible(shouldShow)
      if (shouldShow) {
        entry.view.setBounds(this.bounds)
        const attached = this.owner.contentView.children.includes(entry.view)
        if (!attached) this.owner.contentView.addChildView(entry.view)
      } else {
        const attached = this.owner.contentView.children.includes(entry.view)
        if (attached) this.owner.contentView.removeChildView(entry.view)
      }
    }
  }

  currentState(): OjNavigationState | null {
    const active = this.activeId ? this.tabs.get(this.activeId) : undefined
    return active ? active.navigation : null
  }

  /** 预留注入入口：默认不调用。调用方必须保证只读、失败降级。 */
  async inject(script: string): Promise<unknown> {
    const active = this.activeId ? this.tabs.get(this.activeId) : undefined
    if (!active) throw new Error('OJ view not attached')
    safeLog('info', 'oj injection requested', { length: script.length })
    return active.view.webContents.executeJavaScript(script, true)
  }

  async clearSession(): Promise<void> {
    const target = session.fromPartition(OJ_PARTITION)
    await target.clearStorageData()
    await target.clearCache()
    await target.clearAuthCache()
    safeLog('info', 'oj partition cleared')
  }

  destroy(): void {
    for (const entry of this.tabs.values()) {
      try {
        entry.view.webContents.close()
      } catch {
        // ignore teardown races
      }
    }
    this.tabs.clear()
    this.owner = null
    this.activeId = null
  }
}
