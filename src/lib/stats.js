// Pure functions that turn the saved data into numbers for the screen.
// No React in here, which makes them easy to test (see stats.test.js).

import { SECTIONS, WAKE_GRACE_MINUTES } from './constants'
import { addDays, daysInMonth, monthOf, toMinutes, weekday } from './dates'

const EMPTY_DAY = { water: 0, energy: null, mood: null, top3: [], oneThing: null, trackers: {}, habits: {}, care: {}, notes: '', wake: null, screen: null }

export const getDay = (data, key) => ({ ...EMPTY_DAY, ...data.days[key] })

/* ---------- Schedule ---------- */

export function occursOn(event, key) {
  if (key < event.date) return false
  switch (event.repeat) {
    case 'daily':
      return true
    case 'weekdays':
      return weekday(key) < 5
    case 'weekly':
      return weekday(key) === weekday(event.date)
    case 'monthly': {
      // "The 31st" falls on the last day of shorter months.
      const wanted = Math.min(Number(event.date.slice(8)), daysInMonth(monthOf(key)))
      return Number(key.slice(8)) === wanted
    }
    default:
      return key === event.date
  }
}

const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99')

export const eventsOn = (data, key) => data.events.filter((e) => occursOn(e, key)).sort(byTime)

/** One-off and rare events in the days after `key`. Daily ones would only be noise. */
export function comingUp(data, key, days = 7) {
  const rare = data.events.filter((e) => e.repeat !== 'daily' && e.repeat !== 'weekdays')
  return Array.from({ length: days }, (_, i) => addDays(key, i + 1)).flatMap((date) =>
    rare
      .filter((e) => occursOn(e, date))
      .sort(byTime)
      .map((event) => ({ date, event })),
  )
}

export function nextUp(data, key, time) {
  const today = eventsOn(data, key).find((e) => !e.done?.[key] && e.time && e.time >= time)
  return today ? { date: key, event: today } : comingUp(data, key)[0]
}

/* ---------- Skin & hair ---------- */

export function careTypeFor(data, key) {
  const id = data.care.swaps[key] ?? data.care.week[weekday(key)]
  return data.care.types.find((type) => type.id === id)
}

/* ---------- One day ---------- */

const onOrBefore = (key) => (item) => !item.createdAt || item.createdAt <= key

export function dayProgress(data, key) {
  const day = getDay(data, key)
  const started = key >= data.createdAt
  const careSteps = (started && careTypeFor(data, key)?.steps) || []
  const habits = data.habits.filter(onOrBefore(key))
  const trackers = data.trackers.filter(onOrBefore(key))
  const events = eventsOn(data, key)
  const focus = [...(day.oneThing?.text ? [day.oneThing] : []), ...day.top3]

  const count = (list, isDone) => ({ done: list.filter(isDone).length, total: list.length })
  const counts = {
    schedule: count(events, (e) => e.done?.[key]),
    focus: count(focus, (item) => item.done),
    care: count(careSteps, (step) => day.care[step.id]),
    trackers: count(trackers, (t) => (day.trackers[t.id] ?? 0) >= t.target),
    habits: count(habits, (h) => day.habits[h.id]),
  }
  if (started) {
    counts.trackers.total += 1 // water is always tracked
    if (day.water >= data.profile.waterTarget) counts.trackers.done += 1
  }

  const sections = SECTIONS.map((section) => ({ ...section, ...counts[section.id] }))
  const done = sections.reduce((sum, s) => sum + s.done, 0)
  const total = sections.reduce((sum, s) => sum + s.total, 0)
  return { sections, done, total, percent: percent(done, total) }
}

export const percent = (done, total) => (total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0)

/* ---------- Streaks ---------- */

/** Days in a row up to today. Today does not break a streak until it is over. */
export function streak(today, isDone) {
  let key = isDone(today) ? today : addDays(today, -1)
  let count = 0
  while (isDone(key) && count < 3650) {
    count += 1
    key = addDays(key, -1)
  }
  return count
}

export const dayStreak = (data, today) => streak(today, (key) => key >= data.createdAt && dayProgress(data, key).done > 0)
export const habitStreak = (data, habitId, today) => streak(today, (key) => Boolean(data.days[key]?.habits?.[habitId]))

export const wokeOnTime = (day) =>
  Boolean(day?.wake) && toMinutes(day.wake) <= toMinutes(day.wakeTarget) + WAKE_GRACE_MINUTES
export const wakeStreak = (data, today) => streak(today, (key) => wokeOnTime(data.days[key]))

/** Screen time is in minutes. A day counts when it stayed at or under that day's limit. */
export const underScreenLimit = (day) => typeof day?.screen === 'number' && day.screen <= (day.screenTarget ?? Infinity)
export const screenStreak = (data, today) => streak(today, (key) => underScreenLimit(data.days[key]))
export const hoursMinutes = (minutes) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`

/* ---------- Habits ---------- */

export function habitPercent(data, days) {
  let done = 0
  let total = 0
  for (const key of days) {
    for (const habit of data.habits.filter(onOrBefore(key))) {
      total += 1
      if (data.days[key]?.habits?.[habit.id]) done += 1
    }
  }
  return percent(done, total)
}

/* ---------- Goals and areas ---------- */

export function goalPercent(goal) {
  if (goal.steps.length) return percent(goal.steps.filter((s) => s.done).length, goal.steps.length)
  return goal.measure ? percent(goal.measure.current, goal.measure.target) : 0
}

export function areaProgress(data, areas) {
  return areas
    .map((area) => {
      const goals = data.goals.filter((g) => g.area === area)
      const total = goals.reduce((sum, g) => sum + goalPercent(g), 0)
      return { area, count: goals.length, percent: goals.length ? Math.round(total / goals.length) : 0 }
    })
    .filter((row) => row.count > 0)
}

/** How many things got done per area over the given days. */
export function doneByArea(data, days, areas) {
  const counts = Object.fromEntries(areas.map((area) => [area, 0]))
  const add = (area) => {
    if (area in counts) counts[area] += 1
  }
  const inRange = new Set(days)
  for (const key of days) {
    const day = getDay(data, key)
    day.top3.forEach((item) => item.done && add(item.area))
    data.events.forEach((event) => event.done?.[key] && add(event.area))
    data.habits.forEach((habit) => day.habits[habit.id] && add(habit.area))
  }
  data.goals.forEach((goal) => goal.steps.forEach((s) => s.done && inRange.has(s.doneAt) && add(goal.area)))
  data.studies.sessions.forEach((s) => inRange.has(s.date) && add('Study'))
  return areas.map((area) => ({ label: area, value: counts[area] }))
}

/* ---------- Money ---------- */

const sum = (list) => list.reduce((total, item) => total + item.amount, 0)

export function monthMoney(data, month) {
  const { income, expenses, bills } = data.money
  const spentItems = expenses.filter((e) => monthOf(e.date) === month)
  const monthBills = bills.filter((b) => !b.from || b.from <= month)
  const paidBills = monthBills.filter((b) => b.paid?.[month])
  const incomeTotal = sum(income.filter((i) => i.month === month))
  const invested = sum(data.money.investments.filter((i) => i.month === month))

  const byCategory = {}
  spentItems.forEach((e) => (byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount))
  if (paidBills.length) byCategory.Bills = (byCategory.Bills ?? 0) + sum(paidBills)

  const weeks = Array.from({ length: Math.ceil(daysInMonth(month) / 7) }, (_, i) => ({
    label: `${i * 7 + 1}–${Math.min((i + 1) * 7, daysInMonth(month))}`,
    value: sum(spentItems.filter((e) => Math.floor((Number(e.date.slice(8)) - 1) / 7) === i)),
  }))

  const spent = sum(spentItems) + sum(paidBills)
  return {
    income: incomeTotal,
    spent,
    invested,
    left: incomeTotal - spent - invested,
    billsToPay: sum(monthBills) - sum(paidBills),
    bills: monthBills,
    items: spentItems,
    weeks,
    categories: Object.entries(byCategory)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value),
  }
}

/* ---------- Studies ---------- */

export const minutesOn = (data, key) =>
  data.studies.sessions.filter((s) => s.date === key).reduce((total, s) => total + s.minutes, 0)

export const studyStreak = (data, today) => streak(today, (key) => minutesOn(data, key) > 0)

export const hoursLabel = (minutes) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

/* ---------- X posts ---------- */

export const postStreak = (data, today) =>
  streak(today, (key) => data.posts.some((p) => p.status === 'posted' && p.postedAt === key))

/** Counts like X does: links are always 23, emoji and most non-Latin letters are 2. */
export function postLength(text) {
  const withoutLinks = text.replace(/https?:\/\/\S+/g, '')
  const links = (text.match(/https?:\/\/\S+/g) ?? []).length
  let length = links * 23
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(withoutLinks)) {
    const code = segment.codePointAt(0)
    const isEmoji = /\p{Extended_Pictographic}/u.test(segment)
    const isLight = code <= 4351 || (code >= 8192 && code <= 8205) || (code >= 8208 && code <= 8223) || (code >= 8242 && code <= 8247)
    if (isEmoji) length += 2
    else if (isLight) length += [...segment].length
    else length += 2
  }
  return length
}

/* ---------- Formatting ---------- */

export const rupees = (amount) => `${amount < 0 ? '−' : ''}₹${Math.abs(Math.round(amount)).toLocaleString('en-IN')}`
