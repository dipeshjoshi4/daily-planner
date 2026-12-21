import { describe, expect, it } from 'vitest'
import { createEmptyData, upgradeData } from './defaults'
import { addDays, monthGrid, weekday } from './dates'
import { dayProgress, goalPercent, monthMoney, occursOn, postLength, streak, wokeOnTime, underScreenLimit, screenStreak, hoursMinutes } from './stats'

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
  it('counts days at or under the limit', () => {
    const data = createEmptyData({ name: 'S', today: TODAY })
    data.days[TODAY] = { screen: 200, screenTarget: 180 }
    data.days[addDays(TODAY, -1)] = { screen: 180, screenTarget: 180 }
    data.days[addDays(TODAY, -2)] = { screen: 90, screenTarget: 180 }
    expect(underScreenLimit(data.days[TODAY])).toBe(false)
    expect(screenStreak(data, TODAY)).toBe(2)
    expect(hoursMinutes(185)).toBe('3h 05m')
  })
})

describe('older saved data', () => {
  it('gets the new fields without losing anything', () => {
    const old = createEmptyData({ name: 'Old', today: TODAY })
    delete old.money.investments
    delete old.money.investTarget
    old.money.expenses.push({ id: 'e', date: TODAY, category: 'Food', amount: 5 })
    const data = upgradeData(old)
    expect(data.money.investments).toEqual([])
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
  it('gives 15 minutes of grace for waking up', () => {
    expect(wokeOnTime({ wake: '06:45', wakeTarget: '06:30' })).toBe(true)
    expect(wokeOnTime({ wake: '06:46', wakeTarget: '06:30' })).toBe(false)
  })
})
