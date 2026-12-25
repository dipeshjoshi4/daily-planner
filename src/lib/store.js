// App state, kept in one small Zustand store.
//
//   const habits = useData((data) => data.habits)       read
//   update((data) => { data.habits.push(habit) })       change (Immer)
//
// Every change is saved on this device through storage.js a moment later. For an
// online account it is then synced with the online copy (sync.js, cloud.js).

import { create } from 'zustand'
import { produce } from 'immer'
import { deleteAccount, deleteMoved, markMoved } from './auth'
import { acceptLink, deleteOnline, logInOnline, logOutOnline, remoteFor, signUpOnline, takeLink } from './cloud'
import { merge, same } from './merge'
import { newMeta, syncPlanner } from './sync'
import { storage } from './storage'
import { createDemoData } from './demo'
import { createEmptyData, upgradeData } from './defaults'

export const usePlanner = create(() => ({
  status: 'loading', // 'loading' | 'ready'
  user: null, // { id, name, isDemo, email }, email only for online accounts
  data: null,
  saveState: 'saved', // 'saved' | 'saving' | 'error'
  syncState: 'synced', // 'synced' | 'syncing' | 'offline' | 'error' | 'signedout'
  newPasswordFor: null, // the online user who opened a "new password" link
  notice: '', // shown on the welcome page
  toast: null, // { id, message, undo }
}))

const { getState, setState } = usePlanner

export const useData = (selector) => usePlanner((state) => selector(state.data))

/* ---------- Saving ---------- */

let saveTimer = null
let meta = newMeta() // what the online copy last looked like, see sync.js

async function saveNow() {
  clearTimeout(saveTimer)
  saveTimer = null
  const { user, data } = getState()
  if (!user || !data) return
  try {
    await storage.saveData(user.id, data, user.email && meta)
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
  const saved = getState().user.email ? await storage.loadSynced(userId) : { data: await storage.loadData(userId) }
  if (!saved?.data || saveTimer || getState().user?.id !== userId) return
  if (saved.meta) meta = saved.meta
  setState({ data: upgradeData(saved.data) })
})

// The planner moved online, or the online account was closed, in another tab.
storage.onOtherTabSession((userId) => {
  const { user } = getState()
  if (user && user.id !== userId && (userId ? storage.getOnlineUser()?.id === userId : user.email)) location.reload()
})

/* ---------- Syncing ---------- */

let syncTimer = null
let syncing = null // the running sync, if any
let syncAgain = false

/** The open planner, as syncPlanner() wants it. */
function openPlanner(userId) {
  const check = () => {
    if (getState().user?.id !== userId) throw new Error('The account was closed.')
  }
  return {
    get() {
      check()
      return { data: getState().data, meta }
    },
    set(next) {
      check()
      meta = next.meta
      if (next.data) setState({ data: upgradeData(next.data) })
      scheduleSave()
    },
  }
}

async function runSync(userId) {
  let syncState = 'synced'
  try {
    do {
      syncAgain = false
      await syncPlanner(remoteFor(userId), openPlanner(userId))
    } while (syncAgain)
  } catch (problem) {
    syncState = problem.kind ?? 'error'
  }
  syncing = null
  if (getState().user?.id !== userId) return
  if (syncState === 'signedout' && getState().syncState !== syncState) showToast('Sync stopped. Log out in Settings, then log in again. Your changes are safe here.')
  setState({ syncState })
}

export function syncNow() {
  const { user } = getState()
  if (!user?.email) return undefined
  clearTimeout(syncTimer)
  syncTimer = null
  if (syncing) syncAgain = true
  else syncing = runSync(user.id)
  return syncing
}

function scheduleSync() {
  if (!getState().user?.email) return
  setState({ syncState: 'syncing' })
  clearTimeout(syncTimer)
  syncTimer = setTimeout(syncNow, 1000)
}

const isFullySynced = () => Object.entries(getState().data).every(([part, value]) => value == null || same(value, meta.base[part]))

// Look for changes from other devices now and then, and whenever the page comes back.
const LOOK_EVERY = 10_000
setInterval(() => !document.hidden && getState().syncState !== 'signedout' && syncNow(), LOOK_EVERY)
window.addEventListener('online', syncNow)
document.addEventListener('visibilitychange', () => (!document.hidden || syncTimer) && syncNow())

/* ---------- Changing data ---------- */

export function update(recipe) {
  const data = produce(getState().data, (draft) => void recipe(draft))
  setState({ data, toast: null })
  scheduleSave()
  scheduleSync()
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
  const after = getState().data
  showToast(message, () => {
    // Takes back only this change. Anything that arrived from another device stays.
    setState({ data: merge(after, before, getState().data), toast: null })
    scheduleSave()
    scheduleSync()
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
  scheduleSync()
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

/**
 * Opens an online account. With a copy on this device it opens at once and syncs
 * after. Without one, the planner is fetched first, so this needs the internet.
 */
export async function openOnline({ id, email, name }) {
  await flush()
  const saved = await storage.loadSynced(id)
  const joining = storage.getJoining()
  const joinId = joining?.email === email ? joining.userId : null
  const joinData = joinId && (await storage.loadData(joinId))

  let copy = saved ?? { data: {}, meta: newMeta() }
  if (joinData) copy = { ...copy, data: merge(undefined, upgradeData(joinData), copy.data) }
  if (!saved || joinData) {
    await syncPlanner(remoteFor(id), { get: () => copy, set: (next) => void (copy = { ...copy, ...next }) })
  }
  const data = copy.data.profile ? upgradeData(copy.data) : createEmptyData({ name })

  await storage.saveData(id, data, copy.meta)
  if (joinData) await markMoved(joinId, email)
  if (joinId) storage.setJoining(null)
  storage.setOnlineUser({ id, email, name })
  storage.setSession(id)
  meta = copy.meta
  setState({ user: { id, email, name, isDemo: false }, data, syncState: 'syncing', newPasswordFor: null, notice: '', toast: null })
  syncNow()
}

/**
 * Moves the planner that is open now to an online account, new or existing.
 * Returns false when the link in the email has to be opened first. The move then
 * finishes with that link, or by calling this again with isNew: false.
 */
export async function turnOnSync({ isNew, email, password }) {
  const { user, data } = getState()
  await flush()
  await storage.saveData(user.id, data)
  const account = isNew ? await signUpOnline({ name: data.profile.name, email, password }) : await logInOnline({ email, password })
  storage.setJoining({ userId: user.id, email: account?.email ?? email.trim().toLowerCase() })
  if (!account) return false
  await openOnline(account)
  return true
}

export async function openDemo({ fresh = true } = {}) {
  await flush()
  const saved = fresh ? null : await storage.loadData('demo')
  storage.setSession('demo')
  setState({ user: { id: 'demo', name: 'Sam', isDemo: true }, data: saved ? upgradeData(saved) : createDemoData(), toast: null })
  if (!saved) scheduleSave()
}

export async function closeAccount({ save = true } = {}) {
  const { user } = getState()
  if (save) await flush()
  if (user?.email) {
    if (save) await syncNow()
    // Leave nothing behind on a shared device, unless some changes only exist here.
    const keepCopy = save && !isFullySynced()
    await logOutOnline()
    if (!keepCopy) {
      stopTimers()
      await storage.deleteData(user.id)
    }
    storage.setOnlineUser(null)
  }
  stopTimers()
  storage.clearSession()
  setState({ user: null, data: null, toast: null })
}

function stopTimers() {
  clearTimeout(saveTimer)
  clearTimeout(syncTimer)
  saveTimer = null
  syncTimer = null
}

/** Deletes the open account and its planner, online and on this browser. */
export async function removeAccount() {
  const { user } = getState()
  if (user.email) await deleteOnline(user.id)
  await closeAccount({ save: false })
  await (user.email ? deleteMoved(user.email) : deleteAccount(user.id))
}

/** Runs once when the page loads, so a refresh keeps you logged in. */
export async function restoreSession() {
  const link = takeLink() // must stay first, before the router reads the address
  try {
    if (link && (await openLink(link))) return
    const id = storage.getSession()
    const online = storage.getOnlineUser()
    if (id === 'demo') {
      await openDemo({ fresh: false })
    } else if (id && online?.id === id) {
      await openOnline(online)
    } else if (id) {
      const account = (await storage.getAccounts())[id]
      if (account) await openAccount(account)
      else storage.clearSession()
    }
  } catch (problem) {
    if (problem.kind) setState({ notice: problem.message })
    else showToast('This browser is blocking storage, so nothing can be saved here.')
  } finally {
    setState({ status: 'ready' })
  }
}

/** Handles a link from an email. Returns true when it decided what to show. */
async function openLink(link) {
  try {
    const account = await acceptLink(link)
    if (link.type === 'recovery') setState({ newPasswordFor: account })
    else await openOnline(account)
    return true
  } catch (problem) {
    setState({ notice: problem.message })
    return false
  }
}
