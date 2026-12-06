import { describe, expect, it } from 'vitest'
import {
  ageBreakdown,
  maskDateInput,
  nextBirthday,
  parseYMD,
  preciseAge,
  validateBirthdate,
  type YMD
} from '@shared/date'

const d = (s: string): YMD => parseYMD(s)!
const today = d('2026/11/26')

describe('validateBirthdate', () => {
  it('accepts strict YYYY/MM/DD', () => {
    expect(validateBirthdate('1996/04/21', today)).toEqual({ ok: true, value: { y: 1996, m: 4, d: 21 } })
  })
  it.each(['1996-04-21', '96/04/21', '1996/4/21', '1996/04/21x', ''])('rejects bad format %s', (s) => {
    expect(validateBirthdate(s, today).ok).toBe(false)
  })
  it('rejects impossible dates', () => {
    expect(validateBirthdate('2023/02/29', today).ok).toBe(false)
    expect(validateBirthdate('2023/02/30', today).ok).toBe(false)
    expect(validateBirthdate('2023/13/01', today).ok).toBe(false)
    expect(validateBirthdate('2023/04/31', today).ok).toBe(false)
  })
  it('accepts leap days in leap years only', () => {
    expect(validateBirthdate('2000/02/29', today).ok).toBe(true)
    expect(validateBirthdate('1900/02/29', today).ok).toBe(false)
  })
  it('rejects future dates and very old years', () => {
    expect(validateBirthdate('2026/11/27', today).ok).toBe(false)
    expect(validateBirthdate('2026/11/26', today).ok).toBe(true)
    expect(validateBirthdate('1899/12/31', today).ok).toBe(false)
  })
})

describe('ageBreakdown', () => {
  it('counts exact years, months and days', () => {
    expect(ageBreakdown(d('1990/05/15'), today)).toMatchObject({ years: 36, months: 6, days: 11 })
  })
  it('is exact on the birthday', () => {
    expect(ageBreakdown(d('1990/11/26'), today)).toMatchObject({ years: 36, months: 0, days: 0 })
  })
  it('the day before a birthday', () => {
    expect(ageBreakdown(d('1990/11/27'), today)).toMatchObject({ years: 35, months: 11, days: 30 })
  })
  it('handles month-end birthdays', () => {
    // Born Jan 31: month steps clamp to month-end, so Feb 28 counts as one full month.
    expect(ageBreakdown(d('2025/01/31'), d('2025/02/27'))).toMatchObject({ years: 0, months: 0, days: 27 })
    expect(ageBreakdown(d('2025/01/31'), d('2025/02/28'))).toMatchObject({ years: 0, months: 1, days: 0 })
    expect(ageBreakdown(d('2025/01/31'), d('2025/03/01'))).toMatchObject({ years: 0, months: 1, days: 1 })
    expect(ageBreakdown(d('2025/01/31'), d('2025/03/31'))).toMatchObject({ years: 0, months: 2, days: 0 })
  })
  it('handles leap-day birthdays in non-leap years', () => {
    expect(ageBreakdown(d('2000/02/29'), d('2025/02/27'))).toMatchObject({ years: 24, months: 11, days: 29 })
    expect(ageBreakdown(d('2000/02/29'), d('2025/02/28'))).toMatchObject({ years: 25, months: 0, days: 0 })
    expect(ageBreakdown(d('2000/02/29'), d('2024/02/29'))).toMatchObject({ years: 24, months: 0, days: 0 })
  })
  it('born today is zero', () => {
    expect(ageBreakdown(today, today)).toEqual({ years: 0, months: 0, days: 0, totalDays: 0 })
  })
})

describe('nextBirthday', () => {
  it('counts down within the year', () => {
    expect(nextBirthday(d('1990/12/25'), today)).toEqual({ date: d('2026/12/25'), daysUntil: 29, turning: 36 })
  })
  it('rolls over to next year', () => {
    expect(nextBirthday(d('1990/01/01'), today)).toMatchObject({ date: d('2027/01/01'), daysUntil: 36, turning: 37 })
  })
  it('is zero today', () => {
    expect(nextBirthday(d('1990/11/26'), today)).toMatchObject({ daysUntil: 0, turning: 36 })
  })
  it('observes Feb 29 on Feb 28 in non-leap years', () => {
    expect(nextBirthday(d('2000/02/29'), today).date).toEqual(d('2027/02/28'))
    expect(nextBirthday(d('2000/02/29'), d('2027/03/01')).date).toEqual(d('2028/02/29'))
  })
})

describe('helpers', () => {
  it('masks digits into YYYY/MM/DD', () => {
    expect(maskDateInput('1996')).toBe('1996')
    expect(maskDateInput('19960')).toBe('1996/0')
    expect(maskDateInput('19960421')).toBe('1996/04/21')
    expect(maskDateInput('1996-04-21-99')).toBe('1996/04/21')
  })
  it('precise age is between whole years', () => {
    const age = preciseAge(d('1990/05/26'), today)
    expect(age).toBeGreaterThan(36.4)
    expect(age).toBeLessThan(36.6)
  })
})
