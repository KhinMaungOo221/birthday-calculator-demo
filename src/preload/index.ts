import { contextBridge, ipcRenderer } from 'electron'
import type { AppApi } from '@shared/types'

const api: AppApi = {
  load: () => ipcRenderer.invoke('store:load'),
  savePeople: (people) => ipcRenderer.invoke('store:savePeople', people),
  saveSettings: (settings) => ipcRenderer.invoke('store:saveSettings', settings),
  exportIcs: (args) => ipcRenderer.invoke('ics:export', args),
  shareFile: (filePath) => ipcRenderer.invoke('ics:share', filePath),
  openInCalendar: (filePath) => ipcRenderer.invoke('ics:openInCalendar', filePath),
  showInFolder: (filePath) => ipcRenderer.invoke('ics:showInFolder', filePath)
}

contextBridge.exposeInMainWorld('api', api)
