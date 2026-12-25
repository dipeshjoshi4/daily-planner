import { describe, expect, it } from 'vitest'
import { merge, same } from './merge'
import { newMeta, syncPlanner } from './sync'

const item = (id, more) => ({ id, ...more })

describe('merge', () => {
  it('keeps additions from both sides', () => {
    expect(merge([item('a')], [item('a'), item('phone')], [item('a'), item('laptop')]).map((x) => x.id).sort()).toEqual(['a', 'laptop', 'phone'])
  })
  it('keeps a delete, but not when the other side changed the item', () => {
    expect(merge([item('a'), item('b')], [item('b')], [item('a'), item('b')])).toEqual([item('b')])
    expect(merge([item('a', { n: 1 })], [], [item('a', { n: 2 })])).toEqual([item('a', { n: 2 })])
    expect(merge({ x: 1, y: 1 }, { y: 1 }, { x: 1, y: 2 })).toEqual({ y: 2 })
  })
  it('joins changes to different fields of one item', () => {
    expect(merge([item('a', { n: 1, m: 1 })], [item('a', { n: 2, m: 1 })], [item('a', { n: 1, m: 2 })])).toEqual([item('a', { n: 2, m: 2 })])
  })
  it('lets this device win when both changed the same value', () => {
    expect(merge({ n: 1 }, { n: 2 }, { n: 3 })).toEqual({ n: 2 })
  })
  it('loses nothing when the two sides never agreed before', () => {
    const joined = merge(undefined, { days: { d1: { wake: '06:00', screen: null } }, list: [item('a')] }, { days: { d1: { screen: 90 }, d2: {} }, list: [item('b')] })
    expect(joined.days).toEqual({ d1: { wake: '06:00', screen: 90 }, d2: {} })
    expect(joined.list).toHaveLength(2)
  })
  it('follows the side that reordered, and puts items back in place', () => {
    const [a, b, c] = ['a', 'b', 'c'].map((id) => item(id))
    expect(merge([a, b, c], [c, a, b], [a, b, c, item('d')]).map((x) => x.id)).toEqual(['c', 'd', 'a', 'b'])
    // This is what Undo does: from "b deleted" back to "b there", on top of a newer list.
    expect(merge([a, c], [a, b, c], [a, c, item('d')]).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd'])
  })
  it('compares content, not key order', () => {
    expect(same({ a: 1, b: [1] }, { b: [1], a: 1, c: undefined })).toBe(true)
    expect(same([1], { 0: 1 })).toBe(false)
    expect(same(null, {})).toBe(false)
  })
})

/* ---------- Two devices and a pretend online table ---------- */

function fakeRemote() {
  const rows = new Map()
  const copy = (value) => JSON.parse(JSON.stringify(value))
  return {
    rows,
    beforeWrite: null, // lets a test slip in between a read and a write
    async versions() {
      return [...rows].map(([part, row]) => ({ part, version: row.version }))
    },
    async read(parts) {
      return parts.map((part) => ({ part, ...copy(rows.get(part)) }))
    },
    async create(fresh) {
      if (fresh.some((row) => rows.has(row.part))) return false
      fresh.forEach((row) => rows.set(row.part, copy({ data: row.data, version: 1 })))
      return true
    },
    async replace(part, data, version) {
      const slipIn = this.beforeWrite
      this.beforeWrite = null
      await slipIn?.()
      if (rows.get(part).version !== version) return false
      rows.set(part, copy({ data, version: version + 1 }))
      return true
    },
  }
}

function device(data) {
  let state = { data, meta: newMeta() }
  return {
    get: () => state,
    set: (next) => void (state = { ...state, ...next }),
    edit: (recipe) => {
      const next = structuredClone(state.data)
      recipe(next)
      state = { ...state, data: next }
    },
  }
}

const planner = () => ({ money: { expenses: [], savings: 0 }, habits: [item('h', { name: 'Yoga' })], days: {} })

describe('two devices', () => {
  async function pair() {
    const remote = fakeRemote()
    const laptop = device(planner())
    const phone = device({})
    await syncPlanner(remote, laptop)
    await syncPlanner(remote, phone)
    return { remote, laptop, phone }
  }

  it('gives a new device the whole planner', async () => {
    const { phone } = await pair()
    expect(phone.get().data).toEqual(planner())
  })
  it('shows phone spending on the laptop, and keeps what the laptop did meanwhile', async () => {
    const { remote, laptop, phone } = await pair()
    phone.edit((d) => d.money.expenses.push(item('lunch', { amount: 120 })))
    laptop.edit((d) => d.money.expenses.push(item('bus', { amount: 30 })))
    laptop.edit((d) => (d.days['2026-12-25'] = { habits: { h: true } }))
    await syncPlanner(remote, phone)
    await syncPlanner(remote, laptop)
    await syncPlanner(remote, phone)
    expect(laptop.get().data).toEqual(phone.get().data)
    expect(phone.get().data.money.expenses.map((e) => e.id).sort()).toEqual(['bus', 'lunch'])
    expect(phone.get().data.days['2026-12-25'].habits.h).toBe(true)
  })
  it('passes deletes on, and does not bring them back', async () => {
    const { remote, laptop, phone } = await pair()
    laptop.edit((d) => (d.habits = []))
    await syncPlanner(remote, laptop)
    await syncPlanner(remote, phone)
    await syncPlanner(remote, laptop)
    expect(phone.get().data.habits).toEqual([])
    expect(laptop.get().data.habits).toEqual([])
  })
  it('merges when the other device writes at the same moment', async () => {
    const { remote, laptop, phone } = await pair()
    phone.edit((d) => d.money.expenses.push(item('lunch')))
    laptop.edit((d) => d.money.expenses.push(item('bus')))
    remote.beforeWrite = () => syncPlanner(remote, phone)
    await syncPlanner(remote, laptop)
    expect(remote.rows.get('money').data.expenses).toHaveLength(2)
  })
  it('keeps a change made while a sync is under way', async () => {
    const { remote, laptop, phone } = await pair()
    laptop.edit((d) => (d.money.savings = 10))
    remote.beforeWrite = () => laptop.edit((d) => d.money.expenses.push(item('late')))
    await syncPlanner(remote, laptop)
    expect(laptop.get().data.money.expenses).toHaveLength(1)
    await syncPlanner(remote, laptop)
    await syncPlanner(remote, phone)
    expect(phone.get().data.money).toEqual({ expenses: [item('late')], savings: 10 })
  })
  it('joins two copies that came from the same backup', async () => {
    const remote = fakeRemote()
    const laptop = device(planner())
    const phone = device(planner())
    laptop.edit((d) => d.money.expenses.push(item('bus')))
    phone.edit((d) => d.money.expenses.push(item('lunch')))
    await syncPlanner(remote, laptop)
    await syncPlanner(remote, phone)
    await syncPlanner(remote, laptop)
    expect(laptop.get().data.money.expenses).toHaveLength(2)
    expect(laptop.get().data.habits).toHaveLength(1)
  })
  it('sends nothing when nothing changed', async () => {
    const { remote, laptop } = await pair()
    const before = JSON.stringify([...remote.rows])
    await syncPlanner(remote, laptop)
    expect(JSON.stringify([...remote.rows])).toBe(before)
  })
})
