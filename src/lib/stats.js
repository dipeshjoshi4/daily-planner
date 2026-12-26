// Pure functions that turn the saved data into numbers for the screen.
// No React in here, which makes them easy to test (see stats.test.js).

import { SECTIONS } from './constants'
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

/** Wake-up and screen time have no target: a streak is days in a row with a time noted. */
export const wakeStreak = (data, today) => streak(today, (key) => Boolean(data.days[key]?.wake))
/** Screen time is in minutes. */
export const screenStreak = (data, today) => streak(today, (key) => typeof data.days[key]?.screen === 'number')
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
    // Not taken out of `left`: it is added to the investments by hand, and would count twice.
    extra: extraTotal(roundUpDays(data, month)),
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

/** What is missing to the next ₹10: 9 for ₹141, 0 for ₹150. Works on whole rupees, like the screen. */
const toNextTen = (amount) => Math.ceil(Math.round(amount) / 10) * 10 - Math.round(amount)

/**
 * Everything paid on one day: expenses, bills and investments.
 * Bills and investments saved before they had a date cannot be placed on a day, so they are added up in `undated`.
 *
 * `money.roundUps` only holds which days were rounded up. The extra is worked out here from what was paid,
 * so it stays right when an expense of that day is added or deleted later.
 */
export function dayMoney(data, key) {
  const { expenses, bills, investments } = data.money
  const month = monthOf(key)
  const spentItems = expenses.filter((e) => e.date === key)
  const paidBills = bills.filter((b) => Object.values(b.paid ?? {}).includes(key))
  const investedItems = investments.filter((i) => i.date === key)
  const parts = { spent: sum(spentItems), bills: sum(paidBills), invested: sum(investedItems) }
  const paid = parts.spent + parts.bills + parts.invested
  const toRound = toNextTen(paid)
  const extra = data.money.roundUps[key] ? toRound : 0
  return {
    ...parts,
    paid,
    toRound,
    extra,
    total: paid + extra,
    items: [
      ...spentItems.map((e) => ({ id: e.id, name: e.note || e.category, label: e.category, amount: e.amount })),
      ...paidBills.map((b) => ({ id: b.id, name: b.name, label: 'Bills', amount: b.amount })),
      ...investedItems.map((i) => ({ id: i.id, name: i.name, label: 'Invested', amount: i.amount })),
    ],
    undated: sum(bills.filter((b) => b.paid?.[month] === true)) + sum(investments.filter((i) => i.month === month && !i.date)),
  }
}

/** The days of one month that were rounded up and what each one added to Extra investment, newest first. */
export const roundUpDays = (data, month) =>
  Object.keys(data.money.roundUps)
    .filter((date) => monthOf(date) === month)
    .sort()
    .reverse()
    .map((date) => ({ date, ...dayMoney(data, date) }))
    .filter((d) => d.extra > 0)

export const extraTotal = (days) => days.reduce((total, d) => total + d.extra, 0)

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

/* ---------- Report ---------- */

const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null)
/** Minutes after midnight back to "HH:MM". */
export const clockTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** The first day anything was noted: the account's start, or an older day if one has data. */
export function firstUse(data) {
  return Object.keys(data.days).reduce((first, key) => (key < first ? key : first), data.createdAt)
}

/**
 * The days a month's report covers: from the 1st, or the first day of use if later,
 * to the last day of the month, or today if the month is not over. Null when nothing is covered.
 */
export function reportRange(data, month, today) {
  const first = `${month}-01`
  const last = `${month}-${String(daysInMonth(month)).padStart(2, '0')}`
  const startedOn = firstUse(data)
  const start = first < startedOn ? startedOn : first
  const end = last > today ? today : last
  if (start > end) return null
  const days = []
  for (let key = start; key <= end; key = addDays(key, 1)) days.push(key)
  const kind = start === first && end === last ? 'Full month' : start === first ? 'Month so far' : end === last ? 'From your first day' : 'From your first day so far'
  return { month, start, end, days, kind }
}

/** Everything the Report page shows, for the days of one range. */
export function buildReport(data, range) {
  const { days, start, end, month } = range
  const inRange = (key) => key && key >= start && key <= end
  const series = (read) => days.map((key) => ({ key, value: read(data.days[key] ?? {}, key) }))

  const wake = series((d) => (d.wake ? toMinutes(d.wake) : null))
  const wakeNoted = wake.map((w) => w.value).filter((v) => v !== null)
  const screen = series((d) => (typeof d.screen === 'number' ? d.screen : null))
  const screenNoted = screen.map((x) => x.value).filter((v) => v !== null)
  const focus = series((_, key) => minutesOn(data, key))
  const focusTotal = focus.reduce((total, f) => total + f.value, 0)
  const progress = series((_, key) => dayProgress(data, key).percent)

  const sessions = data.studies.sessions.filter((x) => inRange(x.date))
  const bySubject = {}
  for (const x of sessions) bySubject[x.subjectId ?? ''] = (bySubject[x.subjectId ?? ''] ?? 0) + x.minutes
  const subjects = Object.entries(bySubject)
    .map(([id, minutes]) => ({ name: data.studies.subjects.find((x) => x.id === id)?.name ?? 'No subject', minutes }))
    .sort((a, b) => b.minutes - a.minutes)

  const habits = data.habits.map((habit) => {
    const active = days.filter((key) => !habit.createdAt || key >= habit.createdAt)
    const done = active.filter((key) => data.days[key]?.habits?.[habit.id]).length
    return { id: habit.id, name: habit.name, done, total: active.length, percent: percent(done, active.length) }
  })
  const best = (list) => list.reduce((top, item) => (item.value !== null && (top === null || item.value > top.value) ? item : top), null)

  return {
    wake: { days: wake, noted: wakeNoted.length, average: average(wakeNoted), earliest: wakeNoted.length ? Math.min(...wakeNoted) : null, latest: wakeNoted.length ? Math.max(...wakeNoted) : null },
    screen: { days: screen, noted: screenNoted.length, total: screenNoted.reduce((a, b) => a + b, 0), average: average(screenNoted), highest: best(screen) },
    focus: { days: focus, total: focusTotal, average: Math.round(focusTotal / days.length), activeDays: focus.filter((f) => f.value > 0).length, best: focusTotal ? best(focus) : null, subjects },
    habits: { list: habits, percent: habitPercent(data, days) },
    progress: { days: progress, average: average(progress.map((p) => p.value)), best: best(progress) },
    money: monthMoney(data, month),
    jobsSent: data.jobs.filter((j) => j.stage !== 'Saved' && inRange(j.date)).length,
    posted: data.posts.filter((p) => p.status === 'posted' && inRange(p.postedAt)).length,
    projects: Object.fromEntries(['Idea', 'Building', 'Shipped'].map((stage) => [stage, data.projects.filter((p) => p.stage === stage).length])),
  }
}
