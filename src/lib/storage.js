// What this browser keeps: IndexedDB for data, localStorage for "who is logged in".
//
// Online accounts are saved here too, so the planner opens at once and works
// offline. Their extra "meta" remembers what the online copy last looked like
// (see sync.js). It is always written together with the data it describes.

import { delMany, get, getMany, set, setMany, update } from 'idb-keyval'

// 'cairn' was the app's first name. Changing these keys would hide everyone's saved data.
const ACCOUNTS = 'cairn:accounts'
const SESSION = 'cairn:session'
const ONLINE_USER = 'cairn:online-user'
const JOINING = 'cairn:joining'
const dataKey = (userId) => `cairn:data:${userId}`
const metaKey = (userId) => `cairn:meta:${userId}`

const readJson = (key) => JSON.parse(localStorage.getItem(key) ?? 'null')
const writeJson = (key, value) => (value ? localStorage.setItem(key, JSON.stringify(value)) : localStorage.removeItem(key))

// Tells other open tabs of the same site that data changed.
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('cairn') : null

export const storage = {
  getAccounts: async () => (await get(ACCOUNTS)) ?? {},
  /** Changes the accounts in one step, so two tabs cannot overwrite each other. */
  updateAccounts: (change) => update(ACCOUNTS, (accounts) => change({ ...accounts })),

  loadData: (userId) => get(dataKey(userId)),
  /** For online accounts: { data, meta }, or null when this browser has no copy. */
  async loadSynced(userId) {
    const [data, meta] = await getMany([dataKey(userId), metaKey(userId)])
    return data && meta ? { data, meta } : null
  },
  async saveData(userId, data, meta) {
    if (meta) await setMany([[dataKey(userId), data], [metaKey(userId), meta]])
    else await set(dataKey(userId), data)
    channel?.postMessage({ userId })
  },
  deleteData: (userId) => delMany([dataKey(userId), metaKey(userId)]),

  /** Runs `callback` when another tab saves. Returns an unsubscribe function. */
  onOtherTabSave(callback) {
    if (!channel) return () => {}
    const listener = (event) => callback(event.data.userId)
    channel.addEventListener('message', listener)
    return () => channel.removeEventListener('message', listener)
  },

  getSession: () => localStorage.getItem(SESSION),
  setSession: (userId) => localStorage.setItem(SESSION, userId),
  clearSession: () => localStorage.removeItem(SESSION),
  /** Runs `callback(userId or null)` when another tab logs in or out. */
  onOtherTabSession: (callback) => window.addEventListener('storage', (event) => event.key === SESSION && callback(event.newValue)),

  /** The online account in use here: { id, email, name }. */
  getOnlineUser: () => readJson(ONLINE_USER),
  setOnlineUser: (user) => writeJson(ONLINE_USER, user),

  /** A planner on this browser that is moving to an online account: { userId, email }. */
  getJoining: () => readJson(JOINING),
  setJoining: (joining) => writeJson(JOINING, joining),
}
