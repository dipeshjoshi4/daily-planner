// Everything that talks to the online copy: accounts and planner parts.
// The Supabase code is only downloaded when someone uses an online account.

import { CLOUD_KEY, CLOUD_URL } from './cloudConfig'

const AUTH = 'cairn:cloud-auth'

// A lost connection can leave a request waiting for ever, which would block every later sync.
// Sending gets longer, because a notebook with pictures can be big.
const fetchInTime = (url, options = {}) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(options.method === 'GET' ? 15_000 : 60_000) })

let client
const cloud = () =>
  (client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    // "implicit" lets an email link work in any browser, such as the one inside a mail app.
    createClient(CLOUD_URL, CLOUD_KEY, {
      auth: { flowType: 'implicit', detectSessionInUrl: false, storageKey: AUTH },
      db: { retry: false }, // the next sync is the retry
      global: { fetch: fetchInTime },
    }),
  ))

const homeAddress = () => location.origin + location.pathname
const cleanEmail = (email) => email.trim().toLowerCase()

/* ---------- Errors people can act on ---------- */

const MESSAGES = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Open the link we emailed you first, then log in.',
  user_already_exists: 'That email already has an account. Log in instead.',
  weak_password: 'Choose a longer or less common password.',
  same_password: 'That is already your password. Choose a different one.',
  email_address_invalid: 'That email address does not look right.',
  email_address_not_authorized: 'This planner cannot send email to that address. Use the email of its Supabase account.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait an hour, then try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  signup_disabled: 'New online accounts are switched off.',
}

const fail = (message, kind) => Object.assign(new Error(message), { kind })

function readable(error) {
  if (error.kind) return error
  const offline = !navigator.onLine || error.name === 'AuthRetryableFetchError' || /fetch|network|timed out|abort/i.test(error.message)
  if (offline) return fail('Could not reach the online planner. Check your internet and try again.', 'offline')
  return fail(MESSAGES[error.code] ?? `Something went wrong online: ${error.message}`, 'error')
}

/** Unwraps a Supabase answer, or throws. */
function ok({ data, error }) {
  if (error) throw readable(error)
  return data
}

/* ---------- Accounts ---------- */

const toUser = (user) => ({ id: user.id, email: user.email, name: user.user_metadata?.name || user.email.split('@')[0] })

/** Returns the user, or null when they first have to open the link in their email. */
export async function signUpOnline({ name, email, password }) {
  if (password.length < 8) throw fail('Password needs at least 8 characters.', 'error')
  const { user, session } = ok(
    await (await cloud()).auth.signUp({
      email: cleanEmail(email),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: homeAddress() },
    }),
  )
  // Supabase does not say "already used". It answers with a user that has no identities.
  if (user?.identities?.length === 0) throw fail(MESSAGES.user_already_exists, 'error')
  return session ? toUser(user) : null
}

export async function logInOnline({ email, password }) {
  return toUser(ok(await (await cloud()).auth.signInWithPassword({ email: cleanEmail(email), password })).user)
}

export async function sendReset(email) {
  ok(await (await cloud()).auth.resetPasswordForEmail(cleanEmail(email), { redirectTo: homeAddress() }))
}

export async function setNewPassword(password) {
  if (password.length < 8) throw fail('Password needs at least 8 characters.', 'error')
  ok(await (await cloud()).auth.updateUser({ password }))
}

export async function changeOnlinePassword(email, current, next) {
  if (next.length < 8) throw fail('New password needs at least 8 characters.', 'error')
  await logInOnline({ email, password: current }).catch((problem) => {
    throw problem.message === MESSAGES.invalid_credentials ? fail('Current password is not right.', 'error') : problem
  })
  await setNewPassword(next)
}

/** Logs this device out. Other devices stay logged in. */
export async function logOutOnline() {
  try {
    await (await cloud()).auth.signOut({ scope: 'local' })
  } catch {
    // Offline. Forgetting the login below is enough for this device.
  }
  localStorage.removeItem(AUTH)
}

/** Deletes the login and, with it, every part of the online planner. */
export async function deleteOnline(userId) {
  await checkLogin(userId)
  ok(await (await cloud()).rpc('delete_my_account'))
  await logOutOnline()
}

/* ---------- Links from emails ---------- */

/**
 * Takes a login out of the address (/#access_token=…) and cleans the address.
 * Must run before the router starts, because the router uses the same part.
 */
export function takeLink() {
  const params = new URLSearchParams(location.hash.replace(/^#\/?/, ''))
  if (!params.has('access_token') && !params.has('error_description')) return null
  history.replaceState(null, '', `${location.pathname}#/`)
  return Object.fromEntries(params)
}

export async function acceptLink({ access_token, refresh_token, error_description }) {
  if (error_description) throw fail('That link is used up or too old. Log in, or ask for a new link.', 'error')
  return toUser(ok(await (await cloud()).auth.setSession({ access_token, refresh_token })).user)
}

/* ---------- Planner parts ---------- */

/** Stops a planner from ever being mixed with someone else's login. */
async function checkLogin(userId) {
  const { session } = ok(await (await cloud()).auth.getSession())
  if (session?.user.id !== userId) throw fail('Log in again to keep syncing.', 'signedout')
}

/** The online side of syncPlanner(), for one person. */
export function remoteFor(userId) {
  const table = async () => (await cloud()).from('planner_parts')
  return {
    async versions() {
      await checkLogin(userId)
      return ok(await (await table()).select('part, version').eq('user_id', userId))
    },
    async read(parts) {
      return ok(await (await table()).select('part, data, version').eq('user_id', userId).in('part', parts))
    },
    async create(rows) {
      const { error } = await (await table()).insert(rows.map((row) => ({ ...row, user_id: userId })))
      if (error?.code === '23505') return false // another device added it first
      if (error) throw readable(error)
      return true
    },
    /** Returns false when another device changed the part since `version`. */
    async replace(part, data, version) {
      // A database function, not .update(): that sends PATCH, which some browsers' add-ons block.
      return ok(await (await cloud()).rpc('replace_part', { p_part: part, p_data: data, p_version: version }))
    },
  }
}
