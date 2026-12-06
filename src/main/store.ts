import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseYMD } from '@shared/date'
import { DEFAULT_SETTINGS, type AlarmOption, type Person, type Settings, type StoreData } from '@shared/types'

const ALARMS: AlarmOption[] = ['none', 'morning', 'dayBefore', 'weekBefore']

const dataFile = (): string => join(app.getPath('userData'), 'birthdays.json')

/** The app used to be called "Lofi Birthdays"; carry its data over once. */
async function migrateLegacyData(): Promise<void> {
  const target = dataFile()
  const legacy = join(dirname(app.getPath('userData')), 'Lofi Birthdays', 'birthdays.json')
  try {
    await fs.access(target)
    return
  } catch {
    /* no current data file */
  }
  try {
    await fs.mkdir(app.getPath('userData'), { recursive: true })
    await fs.copyFile(legacy, target)
  } catch {
    /* nothing to migrate */
  }
}

const isPerson = (p: unknown): p is Person => {
  if (!p || typeof p !== 'object') return false
  const o = p as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    o.id.length > 0 &&
    typeof o.name === 'string' &&
    o.name.trim().length > 0 &&
    o.name.length <= 120 &&
    typeof o.birthdate === 'string' &&
    parseYMD(o.birthdate) !== null
  )
}

export const sanitizePeople = (input: unknown): Person[] =>
  Array.isArray(input)
    ? input.filter(isPerson).map((p) => ({
        id: p.id,
        name: p.name.trim(),
        birthdate: p.birthdate,
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString()
      }))
    : []

export const sanitizeSettings = (input: unknown): Settings => {
  const o = (input && typeof input === 'object' ? input : {}) as Partial<Settings>
  return {
    defaultAlarm: ALARMS.includes(o.defaultAlarm as AlarmOption) ? (o.defaultAlarm as AlarmOption) : DEFAULT_SETTINGS.defaultAlarm
  }
}

let cache: StoreData | null = null
let writeQueue: Promise<void> = Promise.resolve()

export async function loadStore(): Promise<StoreData> {
  if (cache) return cache
  await migrateLegacyData()
  const file = dataFile()
  try {
    const parsed = JSON.parse(await fs.readFile(file, 'utf8'))
    cache = { version: 1, people: sanitizePeople(parsed.people), settings: sanitizeSettings(parsed.settings) }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      // Keep the unreadable file for recovery instead of overwriting it.
      await fs.rename(file, join(app.getPath('userData'), `birthdays.corrupt-${Date.now()}.json`)).catch(() => {})
    }
    cache = { version: 1, people: [], settings: { ...DEFAULT_SETTINGS } }
  }
  return cache
}

/** Atomic write (temp file + rename), serialized so saves never interleave. */
function persist(data: StoreData): Promise<void> {
  const file = dataFile()
  const tmp = `${file}.tmp`
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      await fs.mkdir(app.getPath('userData'), { recursive: true })
      await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8')
      await fs.rename(tmp, file)
    })
  return writeQueue
}

export async function savePeople(people: unknown): Promise<void> {
  const data = await loadStore()
  cache = { ...data, people: sanitizePeople(people) }
  await persist(cache)
}

export async function saveSettings(settings: unknown): Promise<void> {
  const data = await loadStore()
  cache = { ...data, settings: sanitizeSettings(settings) }
  await persist(cache)
}
