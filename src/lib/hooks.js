import { useEffect, useState } from 'react'
import { nowTime, todayKey } from './dates'

/** The current time, refreshed every `ms`. */
export function useNow(ms = 1000, running = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms, running])
  return now
}

/** Today's date and the clock time. Pages roll over to the new day at midnight. */
export function useToday() {
  const [value, setValue] = useState(() => ({ today: todayKey(), time: nowTime() }))
  useEffect(() => {
    const check = () =>
      setValue((old) => {
        const next = { today: todayKey(), time: nowTime() }
        return old.today === next.today && old.time === next.time ? old : next
      })
    const id = setInterval(check, 15_000)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', check)
    }
  }, [])
  return value
}
