// What a new account starts with, plus the ideas offered during setup.

import { planningYear, todayKey } from './dates'

export const newId = () => crypto.randomUUID().slice(0, 8)

export const DATA_VERSION = 1

export function createEmptyData({ name, today = todayKey() }) {
  return {
    version: DATA_VERSION,
    createdAt: today,
    profile: {
      name,
      year: planningYear(),
      word: '',
      mood: 'burgundy',
      mode: 'night', // 'night' glows, 'paper' is light
      lang: 'en',
      waterTarget: 8,
      setupDone: false,
    },
    days: {}, // one entry per date: energy, mood, water, habits done, notes …
    events: [], // calendar and timed plan share one list
    reminders: [],
    habits: [],
    trackers: [],
    wake: { hidden: false },
    screen: { hidden: false },
    goals: [],
    groceries: { lists: [{ id: 'groceries', name: 'Groceries', items: [] }], meals: {} },
    care: { types: [], week: Array(7).fill(null), swaps: {}, products: [] },
    notebook: { pages: [] },
    money: { income: [], expenses: [], bills: [], investments: [], investTarget: 0, roundUps: {}, savings: { label: 'Savings', current: 0, target: 0 } },
    studies: { dailyTarget: 120, subjects: [], sessions: [] },
    projects: [],
    jobs: [],
    posts: [],
    rules: [],
  }
}

/**
 * Saved data from an older version may miss newer fields, like money.investments.
 * This fills them in with empty values and keeps everything that is there.
 */
export function upgradeData(data) {
  const empty = createEmptyData({ name: data.profile?.name ?? '' })
  const upgraded = { ...empty, ...data }
  for (const key of Object.keys(empty)) {
    const value = empty[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) upgraded[key] = { ...value, ...upgraded[key] }
  }
  upgraded.profile = { ...empty.profile, ...data.profile }
  return upgraded
}

export const GOAL_IDEAS = [
  { title: 'Get a job I like', area: 'Work' },
  { title: 'Learn one skill deeply', area: 'Study' },
  { title: 'Finish a real project', area: 'Creative' },
  { title: 'Build a savings fund', area: 'Money' },
  { title: 'Get stronger', area: 'Health' },
  { title: 'More time with family', area: 'Family' },
  { title: 'Take one big trip', area: 'Travel' },
  { title: 'Read 12 books', area: 'Study' },
  { title: 'Share my work online', area: 'Creative' },
]

export const HABIT_IDEAS = [
  { name: 'Wake up on time', area: 'Health' },
  { name: 'Study for an hour', area: 'Study' },
  { name: 'Write some code', area: 'Work' },
  { name: 'Walk 20 minutes', area: 'Health' },
  { name: 'Read 10 pages', area: 'Study' },
  { name: 'No phone in bed', area: 'Health' },
  { name: 'Stretch', area: 'Health' },
  { name: 'Note what I spent', area: 'Money' },
  { name: 'Call home', area: 'Family' },
]

export const WORD_IDEAS = ['Steady', 'Brave', 'Focus', 'Grow', 'Build', 'Calm']

/** The routine that "Use the starter routine" and "Reset to default" load. */
export function starterCare() {
  const step = (part, name, note = '') => ({ id: newId(), part, name, note, toBuy: false })
  const simple = {
    id: newId(),
    name: 'Simple day',
    steps: [
      step('morning', 'Face wash', 'Gentle, not soap'),
      step('morning', 'Moisturiser'),
      step('morning', 'Sunscreen', 'Two fingers, even indoors'),
      step('night', 'Face wash'),
      step('night', 'Moisturiser'),
    ],
  }
  const wash = {
    id: newId(),
    name: 'Hair wash day',
    steps: [
      ...simple.steps.map((s) => ({ ...s, id: newId() })),
      step('hair', 'Oil', '30 minutes before washing'),
      step('hair', 'Shampoo'),
      step('hair', 'Conditioner', 'Ends only'),
    ],
  }
  const rest = {
    id: newId(),
    name: 'Rest day',
    steps: [step('morning', 'Rinse with water'), step('morning', 'Sunscreen'), step('night', 'Face wash'), step('night', 'Moisturiser')],
  }
  return {
    types: [simple, wash, rest],
    week: [simple.id, simple.id, wash.id, simple.id, simple.id, wash.id, rest.id],
    swaps: {},
    products: [
      { id: newId(), name: 'Sunscreen SPF 50', note: 'Morning', toBuy: false },
      { id: newId(), name: 'Gentle face wash', note: 'Morning and night', toBuy: false },
    ],
  }
}
