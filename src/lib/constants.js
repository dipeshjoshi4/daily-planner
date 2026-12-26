// Fixed lists used across the app.

/** Short words for how an online account is doing. */
export const SYNC_LABELS = {
  synced: 'Synced',
  syncing: 'Syncing…',
  offline: 'Offline',
  error: 'Not synced',
  signedout: 'Log in again',
}

export const APP_NAME = 'Dipesh'

export const MOODS = [
  { id: 'burgundy', name: 'Burgundy', swatch: '#8d2f4d' },
  { id: 'terracotta', name: 'Terracotta', swatch: '#b4603f' },
  { id: 'sand', name: 'Sand', swatch: '#b39a74' },
  { id: 'olive', name: 'Olive', swatch: '#7c8048' },
  { id: 'mustard', name: 'Mustard', swatch: '#bd8c2b' },
  { id: 'cream', name: 'Cream', swatch: '#d9c8ae' },
]

// Colours live in index.css as --cat-1 … --cat-7. The order is checked so that
// neighbours stay easy to tell apart for colour-blind readers; keep it fixed.
export const AREAS = ['Work', 'Study', 'Money', 'Family', 'Creative', 'Health', 'Travel']
export const areaColor = (area) => `var(--cat-${AREAS.indexOf(area) + 1 || 'other'})`

export const SPEND_CATEGORIES = ['Food', 'Travel', 'Study', 'Bills', 'Fun', 'Health', 'Family', 'Other']
export const spendColor = (category) => {
  const i = SPEND_CATEGORIES.indexOf(category)
  return i >= 0 && i < 7 ? `var(--cat-${i + 1})` : 'var(--cat-other)'
}

// Invested money gets stripes instead of a ninth colour, so it never looks like a spending category.
export const INVEST_FILL = 'repeating-linear-gradient(135deg, var(--ink) 0 3px, color-mix(in oklab, var(--ink) 55%, transparent) 3px 6px)'
export const outColor = (label) => (label === 'Invested' ? INVEST_FILL : spendColor(label))

export const MOOD_WORDS = ['Heavy', 'Low', 'Okay', 'Good', 'Bright']
export const ENERGY_WORDS = ['Low', 'Slow', 'Steady', 'Good', 'Great']

// The five pebbles on the Today page, bottom to top.
export const SECTIONS = [
  { id: 'habits', label: 'Habits', color: '#8fb487' },
  { id: 'trackers', label: 'Trackers', color: '#f0a3a8' },
  { id: 'care', label: 'Skin & Hair', color: '#ee8a3c' },
  { id: 'focus', label: 'Focus', color: '#86a7c0' },
  { id: 'schedule', label: 'Schedule', color: '#cbb592' },
]

export const CARE_PARTS = [
  { id: 'morning', label: 'Morning' },
  { id: 'night', label: 'Night' },
  { id: 'hair', label: 'Hair' },
]

export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

export const REPEATS = [
  { id: 'none', label: 'Does not repeat' },
  { id: 'daily', label: 'Every day' },
  { id: 'weekdays', label: 'Monday to Friday' },
  { id: 'weekly', label: 'Every week' },
  { id: 'monthly', label: 'Every month' },
]

export const PROJECT_STAGES = ['Idea', 'Building', 'Shipped']
export const JOB_STAGES = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed']

export const POST_LIMIT = 280
