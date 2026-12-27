import { app, BrowserWindow, dialog, ipcMain, session, shell } from 'electron'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderer } from './renderer.mjs'
import { backendOrigin, navigate, rendererOrigin, trusted, verificationOrigin } from './navigation.mjs'

app.setName('Flenta Desktop')
app.enableSandbox()
app.setPath('userData', join(app.getPath('appData'), app.isPackaged ? 'Flenta Desktop' : 'Flenta Desktop Local'))

let mainWindow

function syncHistory(contents) {
  if (!contents || contents.isDestroyed() || !trusted(contents.getURL())) return
  const history = contents.navigationHistory
  contents.send('flenta:history', history.canGoBack(), history.canGoForward())
}

ipcMain.handle('flenta:navigate', (event, ...args) =>
  args.length === 1 && navigate(mainWindow?.webContents, event, args[0]))
ipcMain.on('flenta:history-request', event => {
  if (event.sender === mainWindow?.webContents && event.senderFrame === event.sender.mainFrame) syncHistory(event.sender)
})

function createWindow() {
  const window = new BrowserWindow({
    title: 'Flenta Desktop',
    width: 1440,
    height: 1024,
    minWidth: 820,
    minHeight: 600,
    backgroundColor: '#17161f',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(import.meta.dirname, 'preload.cjs'),
      devTools: !app.isPackaged,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
    },
  })
  mainWindow = window
  const { webContents } = window
  webContents.session.setPermissionCheckHandler(() => false)
  webContents.session.setPermissionRequestHandler((_contents, _permission, respond) => respond(false))

  function restrictNavigation(event) {
    if (event.isMainFrame && !trusted(event.url)) {
      event.preventDefault()
    }
  }

  webContents.on('will-navigate', restrictNavigation)
  webContents.on('will-redirect', restrictNavigation)
  webContents.setWindowOpenHandler(({ url }) => {
    const destination = URL.parse(url)
    if (destination && trusted(url, verificationOrigin)) {
      void shell.openExternal(destination.href).catch(() => {
        dialog.showErrorBox('Flenta Desktop', 'Could not open Didit in the browser. Use the verification QR code.')
      })
    }
    return { action: 'deny' }
  })
  webContents.on('did-navigate-in-page', () => syncHistory(webContents))
  webContents.on('did-finish-load', () => syncHistory(webContents))
  window.once('ready-to-show', () => window.show())
  window.on('closed', () => { mainWindow = undefined })
  return window.loadURL(rendererOrigin)
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore()
    mainWindow?.focus()
  })
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
  app.whenReady().then(() => {
    // The build stores the default API address in package.json; the environment variable overrides it.
    const { flenta } = JSON.parse(readFileSync(join(app.getAppPath(), 'package.json'), 'utf8'))
    session.defaultSession.protocol.handle('http', renderer(
      join(app.getAppPath(), 'dist-electron'), backendOrigin(process.env.FLENTA_DESKTOP_API || flenta?.api)))
    app.on('activate', () => { if (!mainWindow) void createWindow() })
    return createWindow()
  }).catch(error => {
    dialog.showErrorBox('Flenta Desktop failed to start', error.message)
    app.exit(1)
  })
} else {
  app.quit()
}
