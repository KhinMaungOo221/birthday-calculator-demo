import { useEffect, useState } from 'react'
import { compareYMD, todayYMD, type YMD } from '@shared/date'

/** Today's local date; refreshes just after midnight and whenever the window regains focus. */
export function useToday(): YMD {
  const [today, setToday] = useState<YMD>(() => todayYMD())

  useEffect(() => {
    const refresh = () =>
      setToday((prev) => {
        const next = todayYMD()
        return compareYMD(prev, next) === 0 ? prev : next
      })

    let timer: number
    const schedule = () => {
      const now = new Date()
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
      timer = window.setTimeout(() => {
        refresh()
        schedule()
      }, midnight.getTime() - now.getTime())
    }
    schedule()
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return today
}
