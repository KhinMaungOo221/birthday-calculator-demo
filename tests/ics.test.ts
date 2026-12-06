import { describe, expect, it } from 'vitest'
import { buildCalendar, escapeText, foldLine, icsFileName } from '@shared/ics'
import type { Person } from '@shared/types'

const now = new Date(Date.UTC(2026, 10, 26, 12, 0, 0))
const ada: Person = { id: 'abc-123', name: 'Ada Lovelace', birthdate: '1990/12/10', createdAt: '' }
const leap: Person = { id: 'leap-1', name: 'Leap Kid', birthdate: '2000/02/29', createdAt: '' }
const yearEnd: Person = { id: 'ye', name: 'Eve', birthdate: '1999/12/31', createdAt: '' }

const unfold = (ics: string) => ics.replace(/\r\n /g, '')

describe('buildCalendar', () => {
  it('produces a compliant yearly all-day event', () => {
    const ics = buildCalendar([ada], 'dayBefore', now)
    const expected = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Birthday Counter//Birthday Counter 1.0//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Birthdays',
      'BEGIN:VEVENT',
      'UID:abc-123@birthday-counter.local',
      'DTSTAMP:20261126T120000Z',
      'DTSTART;VALUE=DATE:19901210',
      'DTEND;VALUE=DATE:19901211',
      'RRULE:FREQ=YEARLY',
      "SUMMARY:Ada Lovelace's Birthday",
      'DESCRIPTION:Ada Lovelace was born on 1990/12/10. Added from Birthday Counte',
      ' r.',
      'CATEGORIES:Birthday',
      'TRANSP:TRANSPARENT',
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      "DESCRIPTION:Ada Lovelace's birthday",
      'TRIGGER:-PT15H',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
      ''
    ]
    expect(ics).toBe(expected.join('\r\n'))
  })

  it('uses CRLF everywhere and never exceeds 75 octets per line', () => {
    const long: Person = { ...ada, name: 'Zoë 🎂 '.repeat(20) }
    const ics = buildCalendar([long, ada], 'morning', now)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(unfold(ics)).toContain(`SUMMARY:${'Zoë 🎂 '.repeat(20).trim()}'s Birthday`)
  })

  it('maps alarm options to triggers', () => {
    expect(buildCalendar([ada], 'morning', now)).toContain('TRIGGER:PT9H')
    expect(buildCalendar([ada], 'weekBefore', now)).toContain('TRIGGER:-P6DT15H')
    expect(buildCalendar([ada], 'none', now)).not.toContain('VALARM')
  })

  it('handles leap-day and year-end birthdays', () => {
    const ics = buildCalendar([leap, yearEnd], 'none', now)
    expect(ics).toContain('DTSTART;VALUE=DATE:20000229\r\nDTEND;VALUE=DATE:20000301')
    expect(ics).toContain('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1')
    expect(ics).toContain('DTSTART;VALUE=DATE:19991231\r\nDTEND;VALUE=DATE:20000101')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })

  it('escapes special characters', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\;c\\\\d\\ne')
    const ics = buildCalendar([{ ...ada, name: 'Smith, Jr; "J"' }], 'none', now)
    expect(ics).toContain("SUMMARY:Smith\\, Jr\; \"J\"'s Birthday")
  })
})

describe('helpers', () => {
  it('folds without splitting multibyte chars', () => {
    const folded = foldLine('X'.repeat(74) + 'é')
    expect(folded).toBe('X'.repeat(74) + '\r\n é')
  })
  it('makes safe file names', () => {
    expect(icsFileName("Ada Lovelace's Birthday")).toBe('Ada-Lovelaces-Birthday.ics')
    expect(icsFileName('///')).toBe('birthday.ics')
  })
})
