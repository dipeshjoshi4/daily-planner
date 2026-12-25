// Accounts that live inside one browser. Online accounts are in cloud.js.
//
// The password itself is never stored, only a salted PBKDF2 hash. This keeps
// accounts on a shared browser apart. It is not the same as a server login:
// the planner data is not encrypted on disk.

import { storage } from './storage'

const ITERATIONS = 310_000

const toHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((pair) => parseInt(pair, 16)))

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: ITERATIONS },
    key,
    256,
  )
  return toHex(bits)
}

const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)))
const cleanUsername = (username) => username.trim().toLowerCase()

export async function signUp({ name, username, password }) {
  const id = cleanUsername(username)
  if (!name.trim()) throw new Error('Please tell us what to call you.')
  if (!/^[a-z0-9._-]{3,24}$/.test(id)) throw new Error('Username needs 3 to 24 letters or numbers, with no spaces.')
  if (id === 'demo') throw new Error('That username is kept for the demo. Try another one.')
  if (password.length < 8) throw new Error('Password needs at least 8 characters.')

  const salt = newSalt()
  const hash = await hashPassword(password, salt)
  await storage.updateAccounts((accounts) => {
    if (accounts[id]) throw new Error('That username is already used on this browser. Try logging in.')
    accounts[id] = { id, name: name.trim(), salt, hash }
    return accounts
  })
  return { id, name: name.trim() }
}

export async function logIn({ username, password }) {
  const account = (await storage.getAccounts())[cleanUsername(username)]
  const hash = await hashPassword(password, account?.salt ?? newSalt())
  if (!account || hash !== account.hash) {
    throw new Error('Wrong username or password. Usernames only work on the browser where they were made. On other devices, log in with your email.')
  }
  if (account.movedTo) throw new Error(`This planner is online now. Log in with ${account.movedTo}.`)
  return { id: account.id, name: account.name }
}

/** The accounts that live on this browser, without their password hashes. */
export const listAccounts = async () =>
  Object.values(await storage.getAccounts())
    .filter((account) => !account.movedTo)
    .map(({ id, name }) => ({ id, name }))

/** Marks an account as moved online. Its old copy stays here for safety. */
export const markMoved = (userId, email) =>
  storage.updateAccounts((accounts) => {
    if (accounts[userId]) accounts[userId] = { ...accounts[userId], movedTo: email }
    return accounts
  })

/** Removes the old copies of planners that moved to this online account. */
export async function deleteMoved(email) {
  for (const account of Object.values(await storage.getAccounts())) {
    if (account.movedTo === email) await deleteAccount(account.id)
  }
}

/**
 * Sets a new password without the old one. The planner data is untouched.
 * Anyone using this browser can do this. That is a known trade: the data is not
 * encrypted here, so the password only ever kept people on one browser apart.
 */
export async function resetPassword({ username, password }) {
  const id = cleanUsername(username)
  if (password.length < 8) throw new Error('Password needs at least 8 characters.')
  const salt = newSalt()
  const hash = await hashPassword(password, salt)
  let name
  await storage.updateAccounts((accounts) => {
    if (!accounts[id]) throw new Error('That account is not on this browser.')
    name = accounts[id].name
    accounts[id] = { ...accounts[id], salt, hash }
    return accounts
  })
  return { id, name }
}

export async function changePassword(userId, current, next) {
  if (next.length < 8) throw new Error('New password needs at least 8 characters.')
  await logIn({ username: userId, password: current }).catch(() => {
    throw new Error('Current password is not right.')
  })
  const salt = newSalt()
  const hash = await hashPassword(next, salt)
  await storage.updateAccounts((accounts) => {
    accounts[userId] = { ...accounts[userId], salt, hash }
    return accounts
  })
}

export async function deleteAccount(userId) {
  await storage.updateAccounts((accounts) => {
    delete accounts[userId]
    return accounts
  })
  await storage.deleteData(userId)
}
