import { app, BrowserWindow, ipcMain, nativeTheme, shell } from 'electron'
import { join } from 'node:path'
import { loadStore, savePeople, saveSettings } from './store'
import { exportIcs, openInCalendar, shareFile, showInFolder } from './ics-export'

app.setName('Birthday Counter')

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Birthday Counter',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#000000' : '#FFFFFF',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 18 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())

  // Local-first: never navigate away or open new windows inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) event.preventDefault()
  })

  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

const senderWindow = (e: Electron.IpcMainInvokeEvent) => BrowserWindow.fromWebContents(e.sender)

app.whenReady().then(() => {
  ipcMain.handle('store:load', () => loadStore())
  ipcMain.handle('store:savePeople', (_e, people) => savePeople(people))
  ipcMain.handle('store:saveSettings', (_e, settings) => saveSettings(settings))
  ipcMain.handle('ics:export', (e, args) => exportIcs(senderWindow(e), args ?? {}))
  ipcMain.handle('ics:share', (e, path) => shareFile(senderWindow(e), path))
  ipcMain.handle('ics:openInCalendar', (_e, path) => openInCalendar(path))
  ipcMain.handle('ics:showInFolder', (_e, path) => showInFolder(path))

  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
