import {
  WebContentsView,
  session,
  shell,
  type BrowserWindow,
  type WebContents,
} from 'electron'
import { safeLog } from './logger'
import { isAllowedOjUrl } from '../../shared/oj-url'

export const OJ_PARTITION = 'persist:oj'
export const OJ_HOME = 'https://code.xdf.cn/oj'

export interface OjBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface OjState {
  url: string
  title: string
  canGoBack: boolean
  canGoForward: boolean
  loading: boolean
}

/**
 * 第一阶段 OJ 网页容器：独立 session + WebContentsView。
 * 不接管 OJ 凭证、不直调 API；注入入口仅预留，默认不启用。
 */
export class OjViewManager {
  private view: WebContentsView | null = null
  private visible = false
  private owner: BrowserWindow | null = null
  private listener: ((state: OjState) => void) | null = null

  attach(win: BrowserWindow): void {
    if (this.view) return
    this.owner = win
    const view = new WebContentsView({
      webPreferences: {
        partition: OJ_PARTITION,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    })
    this.view = view
    view.setBackgroundColor('#ffffff')
    view.setVisible(false)
    this.bindEvents(view.webContents)
    void view.webContents.loadURL(OJ_HOME)
  }

  private bindEvents(contents: WebContents): void {
    contents.setWindowOpenHandler(({ url }) => {
      if (isAllowedOjUrl(url)) void contents.loadURL(url)
      else if (url.startsWith('https:')) void shell.openExternal(url)
      return { action: 'deny' }
    })
    contents.on('will-navigate', (event, url) => {
      if (isAllowedOjUrl(url)) return
      event.preventDefault()
      if (url.startsWith('https:')) void shell.openExternal(url)
    })
    const emit = () => this.emitState()
    contents.on('did-start-loading', emit)
    contents.on('did-stop-loading', emit)
    contents.on('did-navigate', emit)
    contents.on('did-navigate-in-page', emit)
    contents.on('page-title-updated', emit)
  }

  private emitState(): void {
    if (!this.view || !this.listener) return
    this.listener(this.currentState()!)
  }

  onState(listener: (state: OjState) => void): void {
    this.listener = listener
  }

  setBounds(bounds: OjBounds): void {
    if (!this.view) return
    this.view.setBounds(bounds)
    if (!this.owner) return
    const attached = this.owner.contentView.children.includes(this.view)
    if (this.visible && !attached) this.owner.contentView.addChildView(this.view)
    if (!this.visible && attached) this.owner.contentView.removeChildView(this.view)
  }

  setVisible(visible: boolean): void {
    this.visible = visible
    this.view?.setVisible(visible)
    if (!this.view || !this.owner) return
    const attached = this.owner.contentView.children.includes(this.view)
    if (visible && !attached) this.owner.contentView.addChildView(this.view)
    if (!visible && attached) this.owner.contentView.removeChildView(this.view)
  }

  navigate(
    action: 'back' | 'forward' | 'reload' | 'home' | 'open' | 'devtools',
    url?: string,
  ): OjState | null {
    const contents = this.view?.webContents
    if (!contents) return null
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
      case 'open':
        if (url && isAllowedOjUrl(url)) void contents.loadURL(url)
        break
      case 'devtools':
        contents.openDevTools({ mode: 'detach' })
        break
    }
    return this.currentState()
  }

  currentState(): OjState | null {
    const contents = this.view?.webContents
    if (!contents) return null
    return {
      url: contents.getURL(),
      title: contents.getTitle(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
      loading: contents.isLoading(),
    }
  }

  /** 预留注入入口：默认不调用。调用方必须保证只读、失败降级。 */
  async inject(script: string): Promise<unknown> {
    if (!this.view) throw new Error('OJ view not attached')
    safeLog('info', 'oj injection requested', { length: script.length })
    return this.view.webContents.executeJavaScript(script, true)
  }

  async clearSession(): Promise<void> {
    const target = session.fromPartition(OJ_PARTITION)
    await target.clearStorageData()
    await target.clearCache()
    await target.clearAuthCache()
    safeLog('info', 'oj partition cleared')
  }

  destroy(): void {
    this.view?.webContents.close()
    this.view = null
    this.owner = null
    this.listener = null
  }
}
