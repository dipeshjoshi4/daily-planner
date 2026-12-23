// Every date in the app is stored as a plain 'YYYY-MM-DD' string in local time.
// Strings sort correctly, work as object keys, and never shift across time zones.

const pad = (n) => String(n).padStart(2, '0')

export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

export const nowTime = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const addDays = (key, n) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 0 = Monday … 6 = Sunday */
export const weekday = (key) => (fromKey(key).getDay() + 6) % 7

export const weekStart = (key) => addDays(key, -weekday(key))

export const weekDays = (key) => {
  const start = weekStart(key)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** The last n days, oldest first, ending on `key`. */
export const lastDays = (key, n) => Array.from({ length: n }, (_, i) => addDays(key, i - n + 1))

export const monthOf = (key) => key.slice(0, 7)

export const addMonths = (month, n) => {
  const [y, m] = month.split('-').map(Number)
  return toKey(new Date(y, m - 1 + n, 1)).slice(0, 7)
}

export const daysInMonth = (month) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

/** Six full weeks that cover a month, for the calendar grid. */
export const monthGrid = (month) => {
  const start = weekStart(`${month}-01`)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export const format = (key, options) => fromKey(key).toLocaleDateString('en-IN', options)

export const monthName = (month) => format(`${month}-01`, { month: 'long', year: 'numeric' })

export const shortDate = (key) => format(key, { day: 'numeric', month: 'short' })

export const time12 = (time) => {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`
}

export const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** In November and December people plan the year ahead, so use the next one. */
export const planningYear = (d = new Date()) => d.getFullYear() + (d.getMonth() >= 10 ? 1 : 0)

/** "today", "yesterday" or "on 21 Dec", for use inside a sentence. */
export const dayWords = (day, today) => (day === today ? 'today' : day === addDays(today, -1) ? 'yesterday' : `on ${shortDate(day)}`)
