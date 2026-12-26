import { describe, expect, it } from 'vitest'
import { createEmptyData, upgradeData } from './defaults'
import { addDays, monthGrid, weekday } from './dates'
import { dayMoney, dayProgress, goalPercent, extraTotal, monthMoney, roundUpDays, occursOn, postLength, streak, wakeStreak, screenStreak, hoursMinutes, reportRange, buildReport } from './stats'

const TODAY = '2026-12-20'

describe('dates', () => {
  it('crosses months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })
  it('treats Monday as the first day', () => {
    expect(weekday('2026-12-21')).toBe(0)
    expect(weekday(monthGrid('2026-12')[0])).toBe(0)
  })
})

describe('repeating events', () => {
  it('never happens before its first date', () => {
    expect(occursOn({ date: TODAY, repeat: 'daily' }, '2026-12-19')).toBe(false)
  })
  it('moves a monthly event on the 31st to the last day of short months', () => {
    const event = { date: '2026-12-31', repeat: 'monthly' }
    expect(occursOn(event, '2027-02-28')).toBe(true)
    expect(occursOn(event, '2027-02-27')).toBe(false)
  })
  it('skips weekends for weekday events', () => {
    const event = { date: '2026-12-14', repeat: 'weekdays' }
    expect(occursOn(event, '2026-12-18')).toBe(true)
    expect(occursOn(event, '2026-12-19')).toBe(false)
  })
})

describe('streak', () => {
  const done = new Set(['2026-12-17', '2026-12-18', '2026-12-19'])
  it('is not broken by a today that is still open', () => {
    expect(streak(TODAY, (key) => done.has(key))).toBe(3)
  })
  it('is zero after a missed day', () => {
    expect(streak('2026-12-21', (key) => done.has(key))).toBe(0)
  })
})

describe('day progress', () => {
  it('starts a new account with only water to do', () => {
    const data = createEmptyData({ name: 'Test', today: TODAY })
    expect(dayProgress(data, TODAY)).toMatchObject({ done: 0, total: 1, percent: 0 })
    expect(dayProgress(data, '2026-12-19').total).toBe(0)
  })
  it('counts habits and full water', () => {
    const data = createEmptyData({ name: 'Test', today: TODAY })
    data.habits.push({ id: 'a', name: 'Read', area: 'Study', createdAt: TODAY })
    data.days[TODAY] = { water: 8, habits: { a: true } }
    expect(dayProgress(data, TODAY)).toMatchObject({ done: 2, total: 2, percent: 100 })
  })
})

describe('money', () => {
  it('takes spending and paid bills away from income', () => {
    const data = createEmptyData({ name: 'Test', today: TODAY })
    data.money.income.push({ id: 'i', month: '2026-12', name: 'Pay', amount: 1000 })
    data.money.expenses.push({ id: 'e', date: TODAY, category: 'Food', amount: 200 })
    data.money.bills.push({ id: 'b', name: 'Net', amount: 300, day: 5, paid: { '2026-12': true } }, { id: 'c', name: 'Phone', amount: 50, day: 9, paid: {} })
    expect(monthMoney(data, '2026-12')).toMatchObject({ income: 1000, spent: 500, left: 500, billsToPay: 50 })
    data.money.investments.push({ id: 'v', month: '2026-12', name: 'SIP', amount: 100 }, { id: 'w', month: '2026-11', name: 'SIP', amount: 100 })
    expect(monthMoney(data, '2026-12')).toMatchObject({ invested: 100, left: 400 })
  })
})

describe('screen time', () => {
  it('counts days in a row with a time noted', () => {
    const data = createEmptyData({ name: 'S', today: TODAY })
    data.days[TODAY] = { screen: 0, wake: '07:00' }
    data.days[addDays(TODAY, -1)] = { screen: 180 }
    data.days[addDays(TODAY, -3)] = { screen: 90, wake: '06:00' }
    expect(screenStreak(data, TODAY)).toBe(2)
    expect(wakeStreak(data, TODAY)).toBe(1)
    expect(hoursMinutes(185)).toBe('3h 05m')
  })
})

describe('report', () => {
  it('covers the month so far, or from the first day of use', () => {
    const data = createEmptyData({ name: 'R', today: '2026-12-10' })
    expect(reportRange(data, '2026-12', '2026-12-21')).toMatchObject({ start: '2026-12-10', end: '2026-12-21', kind: 'From your first day so far' })
    expect(reportRange(data, '2026-11', '2026-12-21')).toBeNull()
    data.days['2026-11-03'] = { wake: '07:00' }
    expect(reportRange(data, '2026-11', '2026-12-21')).toMatchObject({ start: '2026-11-03', end: '2026-11-30', kind: 'From your first day' })
    expect(reportRange(data, '2026-12', '2026-12-21')).toMatchObject({ start: '2026-12-01', kind: 'Month so far' })
    expect(reportRange(data, '2026-12', '2026-12-21').days).toHaveLength(21)
  })
  it('adds up wake-up, screen time and focus', () => {
    const data = createEmptyData({ name: 'R', today: '2026-12-01' })
    data.days['2026-12-01'] = { wake: '06:00', screen: 120 }
    data.days['2026-12-02'] = { wake: '07:00', screen: 60 }
    data.studies.sessions.push({ id: 's', date: '2026-12-02', subjectId: null, minutes: 50 })
    const report = buildReport(data, reportRange(data, '2026-12', '2026-12-03'))
    expect(report.wake).toMatchObject({ noted: 2, average: 390, earliest: 360, latest: 420 })
    expect(report.screen).toMatchObject({ noted: 2, total: 180, average: 90 })
    expect(report.focus).toMatchObject({ total: 50, activeDays: 1 })
  })
})

describe('money on one day', () => {
  it('adds expenses, bills and investments of that day only', () => {
    const data = createEmptyData({ name: 'M', today: '2026-12-01' })
    data.money.expenses.push({ id: 'a', date: '2026-12-21', category: 'Food', amount: 100 }, { id: 'b', date: '2026-12-22', category: 'Food', amount: 7 })
    data.money.bills.push({ id: 'c', name: 'Net', amount: 500, day: 5, paid: { '2026-12': '2026-12-21' } }, { id: 'd', name: 'Rent', amount: 900, day: 1, paid: { '2026-12': true, '2026-11': true } })
    data.money.investments.push({ id: 'e', month: '2026-12', date: '2026-12-21', name: 'SIP', amount: 1000 }, { id: 'f', month: '2026-12', name: 'Gold', amount: 50 })
    expect(dayMoney(data, '2026-12-21')).toMatchObject({ spent: 100, bills: 500, invested: 1000, total: 1600, undated: 950 })
    expect(dayMoney(data, '2026-12-22')).toMatchObject({ total: 7 })
    expect(monthMoney(data, '2026-12')).toMatchObject({ spent: 1507, invested: 1050 })
  })
})

describe('round up', () => {
  const withSpending = () => {
    const data = createEmptyData({ name: 'M', today: '2026-12-01' })
    data.money.income.push({ id: 'i', month: '2026-12', name: 'Pay', amount: 1000 })
    data.money.expenses.push({ id: 'a', date: '2026-12-25', category: 'Food', amount: 151 }, { id: 'b', date: '2026-12-26', category: 'Food', amount: 111 }, { id: 'c', date: '2026-12-26', category: 'Food', amount: 30 })
    return data
  }
  it('takes the day to the next ten and collects the difference', () => {
    const data = withSpending()
    expect(dayMoney(data, '2026-12-26')).toMatchObject({ total: 141, toRound: 9, extra: 0 })
    data.money.roundUps['2026-12-25'] = true
    expect(dayMoney(data, '2026-12-25')).toMatchObject({ paid: 151, extra: 9, total: 160 })
    data.money.roundUps['2026-12-26'] = true
    expect(dayMoney(data, '2026-12-26')).toMatchObject({ paid: 141, extra: 9, total: 150 })
    expect(extraTotal(roundUpDays(data, '2026-12'))).toBe(18)
    expect(roundUpDays(data, '2026-12').map((d) => d.date)).toEqual(['2026-12-26', '2026-12-25'])
  })
  it('starts at zero each month and leaves the rest of the month alone', () => {
    const data = withSpending()
    data.money.roundUps = { '2026-12-25': true, '2026-12-26': true }
    expect(extraTotal(roundUpDays(data, '2027-01'))).toBe(0)
    data.money.expenses.push({ id: 'j', date: '2027-01-01', category: 'Food', amount: 45 })
    data.money.roundUps['2027-01-01'] = true
    expect(extraTotal(roundUpDays(data, '2027-01'))).toBe(5)
    expect(monthMoney(data, '2026-12')).toMatchObject({ spent: 292, invested: 0, extra: 18, left: 708 })
  })
  it('stays round when the day changes later', () => {
    const data = withSpending()
    data.money.roundUps['2026-12-26'] = true
    data.money.expenses.push({ id: 'd', date: '2026-12-26', category: 'Food', amount: 25 })
    expect(dayMoney(data, '2026-12-26')).toMatchObject({ extra: 4, total: 170 })
  })
  it('adds nothing to round or empty days, or because of paise', () => {
    const data = createEmptyData({ name: 'M', today: '2026-12-01' })
    expect(dayMoney(data, '2026-12-21').toRound).toBe(0)
    data.money.expenses.push({ id: 'a', date: '2026-12-21', category: 'Food', amount: 149.7 }, { id: 'b', date: '2026-12-21', category: 'Food', amount: 0.1 }, { id: 'c', date: '2026-12-21', category: 'Food', amount: 0.2 })
    expect(dayMoney(data, '2026-12-21').toRound).toBe(0)
  })
})

describe('older saved data', () => {
  it('gets the new fields without losing anything', () => {
    const old = createEmptyData({ name: 'Old', today: TODAY })
    delete old.money.investments
    delete old.money.investTarget
    delete old.money.roundUps
    old.money.expenses.push({ id: 'e', date: TODAY, category: 'Food', amount: 5 })
    const data = upgradeData(old)
    expect(data.money.investments).toEqual([])
    expect(data.money.roundUps).toEqual({})
    expect(data.money.expenses).toHaveLength(1)
    expect(data.profile.name).toBe('Old')
  })
})

describe('small helpers', () => {
  it('counts post length like X', () => {
    expect(postLength('hello')).toBe(5)
    expect(postLength('see https://example.com/a/very/long/link/that/goes/on')).toBe(27)
    expect(postLength('👩‍💻')).toBe(2)
  })
  it('uses steps first, then the number target', () => {
    expect(goalPercent({ steps: [{ done: true }, { done: false }], measure: { current: 9, target: 10 } })).toBe(50)
    expect(goalPercent({ steps: [], measure: { current: 9, target: 10 } })).toBe(90)
  })
})
