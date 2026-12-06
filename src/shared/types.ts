export interface Person {
  id: string
  name: string
  /** Strictly formatted YYYY/MM/DD */
  birthdate: string
  createdAt: string
}

export type AlarmOption = 'none' | 'morning' | 'dayBefore' | 'weekBefore'

export interface Settings {
  defaultAlarm: AlarmOption
}

export interface StoreData {
  version: 1
  people: Person[]
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = {
  defaultAlarm: 'dayBefore'
}

export interface ExportResult {
  status: 'saved' | 'cancelled' | 'error'
  filePath?: string
  error?: string
}

/** The API exposed to the renderer by the preload script. */
export interface AppApi {
  load(): Promise<StoreData>
  savePeople(people: Person[]): Promise<void>
  saveSettings(settings: Settings): Promise<void>
  exportIcs(args: { people: Person[]; alarm: AlarmOption; suggestedName: string }): Promise<ExportResult>
  shareFile(filePath: string): Promise<void>
  openInCalendar(filePath: string): Promise<string>
  showInFolder(filePath: string): Promise<void>
}
