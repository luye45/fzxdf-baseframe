import { app, BrowserWindow, ipcMain, shell } from 'electron'
import path from 'node:path'
import { CredentialVault } from './core/credentials'
import { openDatabase } from './core/db'
import type { MainFeatureContext } from './core/context'
import { guard } from './core/ipc'
import { safeLog } from './core/logger'
import { OjViewManager } from './core/oj-view'
import { IPC } from '../shared/ipc'
import type { AppInfo, CredentialHealth, DatabaseInfo } from '../shared/types'

let mainWindow: BrowserWindow | null = null
let ojView: OjViewManager | null = null
let db: ReturnType<typeof openDatabase> | null = null
let credentials: CredentialVault | null = null

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    title: '教师工作台',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 14, y: 12 },
    backgroundColor: '#f6f7f9',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    void win.loadURL(process.env.VITE_DEV_SERVER_URL)
    if (process.env.FZXDF_DEVTOOLS === '1') win.webContents.openDevTools()
  } else {
    void win.loadFile(path.join(__dirname, '../../dist/index.html'))
  }

  ojView = new OjViewManager()
  ojView.attach(win)

  if (process.env.FZXDF_SMOKE === '1') {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const snapshot = (await win.webContents.executeJavaScript(`({
            title: document.title,
            sidebar: Boolean(document.querySelector('aside')),
            text: (document.body.innerText || '').slice(0, 400)
          })`)) as { title: string; sidebar: boolean; text: string }
          safeLog('info', 'smoke snapshot', snapshot)
          const image = await win.webContents.capturePage()
          const { writeFileSync } = await import('node:fs')
          writeFileSync(path.join(app.getPath('temp'), 'fzxdf-baseframe.png'), image.toPNG())
        } catch (error) {
          safeLog('error', 'smoke failed', { error: String(error) })
        } finally {
          app.quit()
        }
      }, 2500)
    })
  }
  return win
}

function registerCoreIpc(): void {
  ipcMain.handle(
    IPC.appInfo,
    guard(
      (): AppInfo => ({
        name: app.getName(),
        version: app.getVersion(),
        platform: process.platform,
        arch: process.arch,
        electron: process.versions.electron,
        isPackaged: app.isPackaged,
      }),
    ),
  )

  ipcMain.handle(
    IPC.databaseInfo,
    guard(
      (): DatabaseInfo => ({
        path: db?.path ?? '',
        ready: Boolean(db),
        version: db?.version ?? '0',
      }),
    ),
  )

  ipcMain.handle(IPC.credentialsList, guard(() => credentials?.list() ?? []))
  ipcMain.handle(
    IPC.credentialsSave,
    guard((input: unknown) => credentials?.save(input as never)),
  )
  ipcMain.handle(
    IPC.credentialsRemove,
    guard((input: unknown) => {
      const { id, source } = input as { id: string; source: string }
      credentials?.remove(id, source)
      return true
    }),
  )
  ipcMain.handle(
    IPC.credentialsHealth,
    guard((input: unknown) => credentials?.health((input as { source: string }).source)),
  )
  ipcMain.handle(
    IPC.credentialsHealthAll,
    guard((): CredentialHealth[] => {
      const sources = new Set((credentials?.list() ?? []).map((item) => item.source))
      return [...sources]
        .map((source) => credentials?.health(source))
        .filter((item): item is CredentialHealth => Boolean(item))
    }),
  )

  ipcMain.handle(
    IPC.logout,
    guard(async () => {
      await ojView?.clearSession()
      safeLog('info', 'logout completed; drafts and run records preserved')
      return true
    }),
  )

  ipcMain.handle(
    IPC.themeSet,
    guard((input: unknown) => {
      const mode = (input as { mode?: string })?.mode
      if (mode === 'light' || mode === 'dark' || mode === 'system') {
        safeLog('info', 'theme changed', { mode })
      }
      return true
    }),
  )
}

function registerOjIpc(): void {
  ipcMain.handle(IPC.ojTabsList, guard(() => []))
  ipcMain.handle(IPC.ojTabsSave, guard(() => true))
  ipcMain.handle(
    IPC.ojPartitionClear,
    guard(async () => {
      await ojView?.clearSession()
      return true
    }),
  )
}

async function bootstrap(): Promise<void> {
  db = openDatabase()
  credentials = new CredentialVault()
  registerCoreIpc()
  registerOjIpc()

  const ctx: MainFeatureContext = {
    db,
    credentials,
    ipc: ipcMain,
    userDataPath: app.getPath('userData'),
    log: (message, meta) => safeLog('info', message, meta),
  }
  const { mainModules } = await import('./registry')
  for (const module of mainModules) await module.register(ctx)

  mainWindow = createWindow()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app
    .whenReady()
    .then(bootstrap)
    .catch((error) => {
      safeLog('error', 'bootstrap failed', { error: String(error) })
      app.quit()
    })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) mainWindow = createWindow()
  })

  app.on('window-all-closed', () => {
    ojView?.destroy()
    if (process.platform !== 'darwin') app.quit()
  })
}
