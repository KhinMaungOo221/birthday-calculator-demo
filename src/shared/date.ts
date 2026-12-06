export interface YMD {
  y: number
  m: number // 1-12
  d: number
}

const DATE_RE = /^(\d{4})\/(\d{2})\/(\d{2})$/
export const MIN_YEAR = 1900
const MS_PER_DAY = 86_400_000

export const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

export const daysInMonth = (y: number, m: number): number =>
  [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]

const pad = (n: number, w = 2): string => String(n).padStart(w, '0')

export const formatYMD = ({ y, m, d }: YMD): string => `${pad(y, 4)}/${pad(m)}/${pad(d)}`

export const compareYMD = (a: YMD, b: YMD): number => a.y - b.y || a.m - b.m || a.d - b.d

const toUTC = ({ y, m, d }: YMD): number => Date.UTC(y, m - 1, d)

export const diffDays = (from: YMD, to: YMD): number => Math.round((toUTC(to) - toUTC(from)) / MS_PER_DAY)

export const todayYMD = (now: Date = new Date()): YMD => ({
  y: now.getFullYear(),
  m: now.getMonth() + 1,
  d: now.getDate()
})

export const ymdToDate = ({ y, m, d }: YMD): Date => new Date(y, m - 1, d)

/** Parse a strict YYYY/MM/DD string; returns null when malformed or not a real date. */
export function parseYMD(input: string): YMD | null {
  const match = DATE_RE.exec(input.trim())
  if (!match) return null
  const [y, m, d] = match.slice(1).map(Number)
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null
  return { y, m, d }
}

export type ValidationResult = { ok: true; value: YMD } | { ok: false; error: string }

export function validateBirthdate(input: string, today: YMD = todayYMD()): ValidationResult {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, error: 'Add a birthdate as YYYY/MM/DD.' }
  if (!DATE_RE.test(trimmed)) return { ok: false, error: 'Use the format YYYY/MM/DD, e.g. 1996/04/21.' }
  const value = parseYMD(trimmed)
  if (!value) return { ok: false, error: "That date doesn't exist on the calendar." }
  if (value.y < MIN_YEAR) return { ok: false, error: `Pick a year from ${MIN_YEAR} onward.` }
  if (compareYMD(value, today) > 0) return { ok: false, error: "That date hasn't happened yet." }
  return { ok: true, value }
}

/** Add n months to a date, clamping the day to the target month's length. */
export function addMonthsClamped(base: YMD, n: number): YMD {
  const total = base.y * 12 + (base.m - 1) + n
  const y = Math.floor(total / 12)
  const m = (total % 12) + 1
  return { y, m, d: Math.min(base.d, daysInMonth(y, m)) }
}

/**
 * The day a birthday is celebrated in a given year.
 * Feb 29 birthdays are observed on Feb 28 in non-leap years.
 */
export const observedBirthday = (birth: YMD, year: number): YMD => ({
  y: year,
  m: birth.m,
  d: Math.min(birth.d, daysInMonth(year, birth.m))
})

export interface AgeBreakdown {
  years: number
  months: number
  days: number
  totalDays: number
}

export function ageBreakdown(birth: YMD, today: YMD): AgeBreakdown {
  let years = today.y - birth.y
  if (compareYMD(observedBirthday(birth, today.y), today) > 0) years -= 1
  years = Math.max(0, years)

  // Anchor at the last birthday, keeping the original day so month steps clamp correctly.
  const anchor: YMD = { y: birth.y + years, m: birth.m, d: birth.d }
  let months = 0
  while (months < 11 && compareYMD(addMonthsClamped(anchor, months + 1), today) <= 0) months++
  const days = Math.max(0, diffDays(addMonthsClamped(anchor, months), today))

  return { years, months, days, totalDays: diffDays(birth, today) }
}

export interface NextBirthday {
  date: YMD
  daysUntil: number
  turning: number
}

export function nextBirthday(birth: YMD, today: YMD): NextBirthday {
  let date = observedBirthday(birth, today.y)
  if (compareYMD(date, today) < 0) date = observedBirthday(birth, today.y + 1)
  return { date, daysUntil: diffDays(today, date), turning: date.y - birth.y }
}

/** Fractional age in years, for plotting. */
export const preciseAge = (birth: YMD, today: YMD): number => {
  const { years } = ageBreakdown(birth, today)
  const last = observedBirthday(birth, birth.y + years)
  const next = observedBirthday(birth, birth.y + years + 1)
  return years + diffDays(last, today) / Math.max(1, diffDays(last, next))
}

/** Progressive input mask: keeps digits only and inserts slashes as YYYY/MM/DD. */
export function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 4) return digits
  if (digits.length <= 6) return `${digits.slice(0, 4)}/${digits.slice(4)}`
  return `${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6)}`
}
