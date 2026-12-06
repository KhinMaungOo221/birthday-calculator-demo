import {
  ageBreakdown,
  nextBirthday,
  parseYMD,
  preciseAge,
  ymdToDate,
  type AgeBreakdown,
  type NextBirthday,
  type YMD
} from '@shared/date'
import type { Person } from '@shared/types'

/** Monochrome marks: 4 shapes × 3 fills = 12 distinct decade markers (ages 0–119) without colour. */
export type Fill = 'solid' | 'outline' | 'dot'
export type Shape = 'circle' | 'square' | 'diamond' | 'star'

const SHAPES: Shape[] = ['circle', 'square', 'diamond', 'star']
const FILLS: Fill[] = ['solid', 'outline', 'dot']

export interface PersonView extends Person {
  birth: YMD
  birthDate: Date
  age: AgeBreakdown
  exactAge: number
  next: NextBirthday
  decade: number
  fill: Fill
  shape: Shape
}

export const fillForDecade = (decade: number): Fill => FILLS[Math.floor(decade / 4) % 3]
export const shapeForDecade = (decade: number): Shape => SHAPES[decade % 4]

export function viewPeople(people: Person[], today: YMD): PersonView[] {
  return people.flatMap((p) => {
    const birth = parseYMD(p.birthdate)
    if (!birth) return []
    const age = ageBreakdown(birth, today)
    const decade = Math.floor(age.years / 10)
    return [
      {
        ...p,
        birth,
        birthDate: ymdToDate(birth),
        age,
        exactAge: preciseAge(birth, today),
        next: nextBirthday(birth, today),
        decade,
        fill: fillForDecade(decade),
        shape: shapeForDecade(decade)
      }
    ]
  })
}

export const countdownLabel = (days: number): string =>
  days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`

export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`
