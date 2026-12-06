/**
 * Browser stand-in for the Electron preload bridge, used by the web demo.
 * Data lives in localStorage; calendar files download through the browser.
 */
import { buildCalendar, icsFileName } from '@shared/ics'
import { DEFAULT_SETTINGS, type AppApi, type Person, type StoreData } from '@shared/types'

const KEY = 'birthday-counter-demo'

const year = new Date().getFullYear()
const iso = new Date().toISOString()
const soon = new Date(Date.now() + 5 * 86_400_000)
const soonMD = `${String(soon.getMonth() + 1).padStart(2, '0')}/${String(soon.getDate()).padStart(2, '0')}`
const sample = (name: string, birthdate: string): Person => ({ id: crypto.randomUUID(), name, birthdate, createdAt: iso })

const seed = (): StoreData => ({
  version: 1,
  people: [
    sample('Grandpa Joe', `1952/${soonMD === '02/29' ? '02/28' : soonMD}`),
    sample('Grandma Rose', '1948/03/22'),
    sample('Sam', `${year - 31}/07/04`),
    sample('Mia', '2016/02/29'),
    sample('Leo', `${year - 2}/10/15`)
  ],
  settings: { ...DEFAULT_SETTINGS }
})

const read = (): StoreData => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = JSON.parse(raw) as StoreData
      if (Array.isArray(data.people)) return { version: 1, people: data.people, settings: { ...DEFAULT_SETTINGS, ...data.settings } }
    }
  } catch {
    /* fall through to sample data */
  }
  const data = seed()
  write(data)
  return data
}

function write(data: StoreData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

const files = new Map<string, File>()

const download = (file: File): void => {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const fileFor = (name: string): File => {
  const file = files.get(name)
  if (!file) throw new Error('Unknown export file')
  return file
}

export const webApi: AppApi = {
  load: async () => read(),
  savePeople: async (people) => write({ ...read(), people }),
  saveSettings: async (settings) => write({ ...read(), settings }),
  exportIcs: async ({ people, alarm, suggestedName }) => {
    if (people.length === 0) return { status: 'error', error: 'Nothing to export yet.' }
    const name = icsFileName(suggestedName)
    const file = new File([buildCalendar(people, alarm)], name, { type: 'text/calendar' })
    files.set(name, file)
    download(file)
    return { status: 'saved', filePath: name }
  },
  shareFile: async (name) => {
    const file = fileFor(name)
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
    else download(file)
  },
  openInCalendar: async (name) => {
    download(fileFor(name))
    return ''
  },
  showInFolder: async (name) => download(fileFor(name))
}

export const resetDemo = (): void => {
  localStorage.removeItem(KEY)
  location.reload()
}
