import type { AlarmOption, Person } from './types'
import { addMonthsClamped, daysInMonth, parseYMD, type YMD } from './date'

const CRLF = '\r\n'
const encoder = new TextEncoder()

export const ALARM_LABELS: Record<AlarmOption, string> = {
  none: 'No alert',
  morning: 'Morning of (9:00 AM)',
  dayBefore: '1 day before (9:00 AM)',
  weekBefore: '1 week before (9:00 AM)'
}

/** Triggers are relative to DTSTART, which is local midnight for an all-day event. */
const ALARM_TRIGGERS: Record<Exclude<AlarmOption, 'none'>, string> = {
  morning: 'PT9H',
  dayBefore: '-PT15H',
  weekBefore: '-P6DT15H'
}

/** RFC 5545 §3.3.11 TEXT escaping. */
export const escapeText = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** RFC 5545 §3.1 line folding at 75 octets, never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const parts: string[] = []
  let current = ''
  let octets = 0
  let limit = 75
  for (const char of line) {
    const size = encoder.encode(char).length
    if (octets + size > limit) {
      parts.push(current)
      current = ''
      octets = 0
      limit = 74 // continuation lines start with a space
    }
    current += char
    octets += size
  }
  parts.push(current)
  return parts.join(CRLF + ' ')
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0')
const icsDate = ({ y, m, d }: YMD): string => `${pad(y, 4)}${pad(m)}${pad(d)}`

const icsTimestamp = (date: Date): string =>
  `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
  `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`

const nextDay = (date: YMD): YMD =>
  date.d < daysInMonth(date.y, date.m) ? { ...date, d: date.d + 1 } : addMonthsClamped({ ...date, d: 1 }, 1)

export function buildEvent(person: Person, alarm: AlarmOption, now: Date): string[] {
  const birth = parseYMD(person.birthdate)
  if (!birth) throw new Error(`Invalid birthdate for ${person.name}: ${person.birthdate}`)
  const isLeapDay = birth.m === 2 && birth.d === 29
  const name = person.name.trim()

  const lines = [
    'BEGIN:VEVENT',
    `UID:${person.id}@birthday-counter.local`,
    `DTSTAMP:${icsTimestamp(now)}`,
    `DTSTART;VALUE=DATE:${icsDate(birth)}`,
    `DTEND;VALUE=DATE:${icsDate(nextDay(birth))}`,
    // Leap-day birthdays land on the last day of February every year.
    isLeapDay ? 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1' : 'RRULE:FREQ=YEARLY',
    `SUMMARY:${escapeText(`${name}'s Birthday`)}`,
    `DESCRIPTION:${escapeText(`${name} was born on ${person.birthdate}. Added from Birthday Counter.`)}`,
    'CATEGORIES:Birthday',
    'TRANSP:TRANSPARENT',
    'STATUS:CONFIRMED'
  ]

  if (alarm !== 'none') {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`${name}'s birthday`)}`,
      `TRIGGER:${ALARM_TRIGGERS[alarm]}`,
      'END:VALARM'
    )
  }

  lines.push('END:VEVENT')
  return lines
}

export function buildCalendar(people: Person[], alarm: AlarmOption, now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Birthday Counter//Birthday Counter 1.0//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Birthdays',
    ...people.flatMap((p) => buildEvent(p, alarm, now)),
    'END:VCALENDAR'
  ]
  return lines.map(foldLine).join(CRLF) + CRLF
}

/** A filesystem-safe .ics file name. */
export const icsFileName = (label: string): string =>
  `${label.trim().replace(/[^\p{L}\p{N} _-]+/gu, '').replace(/\s+/g, '-') || 'birthday'}.ics`
