// The ONLY file that knows where data lives.
//
// Today it is this browser: IndexedDB for data, localStorage for "who is
// logged in". To move to a cloud backend later (for example Supabase), keep
// these function names and change what is inside them. Nothing else in the app
// touches storage directly.

import { get, set, del, update } from 'idb-keyval'

// 'cairn' was the app's first name. Changing these keys would hide everyone's saved data.
const ACCOUNTS = 'cairn:accounts'
const SESSION = 'cairn:session'
const dataKey = (userId) => `cairn:data:${userId}`

// Tells other open tabs of the same site that data changed.
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('cairn') : null

export const storage = {
  /** Shown in the interface, so people always know where their data is. */
  label: 'Saved on this browser',

  getAccounts: async () => (await get(ACCOUNTS)) ?? {},
  /** Changes the accounts in one step, so two tabs cannot overwrite each other. */
  updateAccounts: (change) => update(ACCOUNTS, (accounts) => change({ ...accounts })),

  loadData: (userId) => get(dataKey(userId)),
  async saveData(userId, data) {
    await set(dataKey(userId), data)
    channel?.postMessage({ userId })
  },
  deleteData: (userId) => del(dataKey(userId)),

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
}
