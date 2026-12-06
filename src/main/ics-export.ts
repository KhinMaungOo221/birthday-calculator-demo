import { BrowserWindow, ShareMenu, dialog, shell, app } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { buildCalendar, icsFileName } from '@shared/ics'
import type { AlarmOption, ExportResult } from '@shared/types'
import { sanitizePeople } from './store'

const ALARMS: AlarmOption[] = ['none', 'morning', 'dayBefore', 'weekBefore']

/** Paths this session has written, so the renderer can only ask to share/open files we created. */
const exported = new Set<string>()

export async function exportIcs(
  win: BrowserWindow | null,
  args: { people: unknown; alarm: unknown; suggestedName: unknown }
): Promise<ExportResult> {
  const people = sanitizePeople(args.people)
  if (people.length === 0) return { status: 'error', error: 'Nothing to export yet.' }
  const alarm = ALARMS.includes(args.alarm as AlarmOption) ? (args.alarm as AlarmOption) : 'none'
  const name = icsFileName(typeof args.suggestedName === 'string' ? args.suggestedName : 'Birthdays')

  const options = {
    title: 'Save calendar file',
    defaultPath: join(app.getPath('downloads'), name),
    filters: [{ name: 'iCalendar', extensions: ['ics'] }]
  }
  const result = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return { status: 'cancelled' }

  try {
    await fs.writeFile(result.filePath, buildCalendar(people, alarm), 'utf8')
    exported.add(result.filePath)
    return { status: 'saved', filePath: result.filePath }
  } catch (err) {
    return { status: 'error', error: (err as Error).message }
  }
}

const assertExported = (filePath: unknown): string => {
  if (typeof filePath !== 'string' || !exported.has(filePath)) throw new Error('Unknown export file')
  return filePath
}

/** macOS share sheet — AirDrop, Messages, Mail. */
export function shareFile(win: BrowserWindow | null, filePath: unknown): void {
  const path = assertExported(filePath)
  const menu = new ShareMenu({ filePaths: [path] })
  menu.popup(win ? { window: win } : {})
}

export async function openInCalendar(filePath: unknown): Promise<string> {
  return shell.openPath(assertExported(filePath))
}

export function showInFolder(filePath: unknown): void {
  shell.showItemInFolder(assertExported(filePath))
}
