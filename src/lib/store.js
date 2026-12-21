// App state, kept in one small Zustand store.
//
//   const habits = useData((data) => data.habits)       read
//   update((data) => { data.habits.push(habit) })       change (Immer)
//
// Every change is saved through storage.js a moment later.

import { create } from 'zustand'
import { produce } from 'immer'
import { storage } from './storage'
import { createDemoData } from './demo'
import { createEmptyData, upgradeData } from './defaults'

export const usePlanner = create(() => ({
  status: 'loading', // 'loading' | 'ready'
  user: null, // { id, name, isDemo }
  data: null,
  saveState: 'saved', // 'saved' | 'saving' | 'error'
  toast: null, // { id, message, undo }
}))

const { getState, setState } = usePlanner

export const useData = (selector) => usePlanner((state) => selector(state.data))

/* ---------- Saving ---------- */

let saveTimer = null

async function saveNow() {
  clearTimeout(saveTimer)
  saveTimer = null
  const { user, data } = getState()
  if (!user || !data) return
  try {
    await storage.saveData(user.id, data)
    // Something may have changed again while we were writing.
    if (!saveTimer) setState({ saveState: 'saved' })
  } catch {
    setState({ saveState: 'error' })
    showToast('Could not save. The browser may be out of space.')
  }
}

function scheduleSave() {
  clearTimeout(saveTimer)
  setState({ saveState: 'saving' })
  saveTimer = setTimeout(saveNow, 250)
}

const flush = () => (saveTimer ? saveNow() : undefined)
window.addEventListener('pagehide', flush)
document.addEventListener('visibilitychange', () => document.hidden && flush())

storage.onOtherTabSave(async (userId) => {
  if (getState().user?.id !== userId || saveTimer) return
  const data = await storage.loadData(userId)
  if (data && !saveTimer) setState({ data: upgradeData(data) })
})

/* ---------- Changing data ---------- */

export function update(recipe) {
  const data = produce(getState().data, (draft) => void recipe(draft))
  setState({ data, toast: null })
  scheduleSave()
}

/** Changes something on one date, creating that day if needed. */
export function updateDay(key, recipe) {
  update((data) => {
    data.days[key] ??= {}
    recipe(data.days[key], data)
  })
}

/** Like update(), but offers Undo for a few seconds. Used for deleting. */
export function updateWithUndo(message, recipe) {
  const before = getState().data
  update(recipe)
  showToast(message, () => {
    setState({ data: before, toast: null })
    scheduleSave()
  })
}

/** Removes one item, by id, from any list in the data. */
export const removeItem = (message, getList, id) =>
  updateWithUndo(message, (data) => {
    const list = getList(data)
    list.splice(list.findIndex((item) => item.id === id), 1)
  })

export function replaceData(data) {
  setState({ data })
  scheduleSave()
}

let toastId = 0
export function showToast(message, undo) {
  toastId += 1
  setState({ toast: { id: toastId, message, undo } })
}
export function hideToast(id) {
  if (getState().toast?.id === id) setState({ toast: null })
}

/* ---------- Opening and closing an account ---------- */

export async function openAccount({ id, name }) {
  await flush()
  const saved = await storage.loadData(id)
  const data = saved ? upgradeData(saved) : createEmptyData({ name })
  storage.setSession(id)
  setState({ user: { id, name, isDemo: false }, data, toast: null })
}

export async function openDemo({ fresh = true } = {}) {
  await flush()
  const saved = fresh ? null : await storage.loadData('demo')
  storage.setSession('demo')
  setState({ user: { id: 'demo', name: 'Sam', isDemo: true }, data: saved ? upgradeData(saved) : createDemoData(), toast: null })
  if (!saved) scheduleSave()
}

export async function closeAccount({ save = true } = {}) {
  if (save) await flush()
  clearTimeout(saveTimer)
  saveTimer = null
  storage.clearSession()
  setState({ user: null, data: null, toast: null })
}

/** Runs once when the page loads, so a refresh keeps you logged in. */
export async function restoreSession() {
  try {
    const id = storage.getSession()
    if (id === 'demo') {
      await openDemo({ fresh: false })
    } else if (id) {
      const account = (await storage.getAccounts())[id]
      if (account) await openAccount(account)
      else storage.clearSession()
    }
  } catch {
    showToast('This browser is blocking storage, so nothing can be saved here.')
  }
  setState({ status: 'ready' })
}
