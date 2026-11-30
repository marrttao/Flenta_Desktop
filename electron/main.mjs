import { app, BrowserWindow, dialog, shell } from 'electron'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const outDir = join(root, 'dist-electron')
const host = '127.0.0.1'
const port = 5191
const rendererOrigin = `http://${host}:${port}`
const verificationOrigin = 'https://verify.didit.me'
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  `frame-src ${verificationOrigin}`,
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ')

app.setName('Flenta Desktop')
app.enableSandbox()
app.setPath('userData', join(app.getPath('appData'), 'Flenta Desktop Local'))

let mainWindow

function backendOrigin() {
  const url = URL.parse(process.env.FLENTA_DESKTOP_API ?? 'http://127.0.0.1:5080')
  if (!url || url.protocol !== 'http:' || url.hostname !== host ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      url.origin === rendererOrigin) {
    throw new Error('FLENTA_DESKTOP_API must be a loopback origin, for example http://127.0.0.1:5080.')
  }
  return url.origin
}

async function serveRenderer() {
  const target = backendOrigin()
  await build({
    root,
    envDir: false,
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/') },
    build: { outDir, emptyOutDir: true },
  })
  await preview({
    root,
    configFile: false,
    envDir: false,
    build: { outDir },
    preview: {
      host,
      port,
      strictPort: true,
      cors: false,
      headers: { 'Content-Security-Policy': csp },
      proxy: { '^/api(?:/|$)': { target, changeOrigin: true } },
    },
  })
}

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
    if (event.isMainFrame && URL.parse(event.url)?.origin !== rendererOrigin) {
      event.preventDefault()
    }
  }

  webContents.on('will-navigate', restrictNavigation)
  webContents.on('will-redirect', restrictNavigation)
  webContents.setWindowOpenHandler(({ url }) => {
    const destination = URL.parse(url)
    if (destination?.origin === verificationOrigin && !destination.username && !destination.password) {
      void shell.openExternal(destination.href).catch(() => {
        dialog.showErrorBox('Flenta Desktop', 'Could not open Didit in the browser. Use the verification QR code.')
      })
    }
    return { action: 'deny' }
  })
  window.once('ready-to-show', () => window.show())
  window.on('closed', () => { mainWindow = undefined })
  return window.loadURL(rendererOrigin)
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore()
    mainWindow?.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(serveRenderer).then(createWindow).catch(error => {
    dialog.showErrorBox('Flenta Desktop failed to start', error.message)
    app.exit(1)
  })
} else {
  app.quit()
}
