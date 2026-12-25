// Keeps the planner on this device and the online copy the same.
//
// The planner is stored online in parts (money, days, notebook …), each with a
// version number. Only parts that changed are sent or fetched. A write names the
// version it was based on, so two devices never overwrite each other blindly:
// the slower one is refused, fetches the newer part, merges and tries again.

import { merge, same } from './merge'

/** What this device and the online copy last agreed on. */
export const newMeta = () => ({ base: {}, versions: {} })

const ROUNDS = 6

/**
 * remote: { versions(), read(parts), create(rows), replace(part, data, version) }
 * local:  { get() -> { data, meta }, set({ data?, meta }) }
 */
export async function syncPlanner(remote, local) {
  for (let round = 0; round < ROUNDS; round += 1) {
    const known = local.get().meta.versions
    const newer = (await remote.versions()).filter((row) => row.version !== known[row.part]).map((row) => row.part)
    if (newer.length) takeIn(await remote.read(newer), local)
    if (await sendOut(remote, local)) return
  }
  throw new Error('Two devices kept changing the same part.')
}

function takeIn(rows, local) {
  const { data, meta } = local.get()
  const next = { ...data }
  const base = { ...meta.base }
  const versions = { ...meta.versions }
  for (const row of rows) {
    next[row.part] = data[row.part] === undefined ? row.data : merge(base[row.part], data[row.part], row.data)
    base[row.part] = row.data
    versions[row.part] = row.version
  }
  local.set({ data: next, meta: { base, versions } })
}

/** Sends every part that differs from what was last agreed. Returns false if another device got there first. */
async function sendOut(remote, local) {
  const { data, meta } = local.get()
  const changed = Object.keys(data).filter((part) => data[part] != null && !same(data[part], meta.base[part]))
  const fresh = changed.filter((part) => meta.versions[part] === undefined)
  let allSent = true

  const agree = (rows) => {
    const now = local.get().meta
    const pick = (field) => Object.fromEntries(rows.map((row) => [row.part, row[field]]))
    local.set({ meta: { base: { ...now.base, ...pick('data') }, versions: { ...now.versions, ...pick('version') } } })
  }

  if (fresh.length) {
    // New parts go in one step, so another device never sees half a planner.
    const rows = fresh.map((part) => ({ part, data: data[part], version: 1 }))
    if (await remote.create(rows)) agree(rows)
    else allSent = false
  }
  for (const part of changed.filter((p) => !fresh.includes(p))) {
    const version = meta.versions[part]
    if (await remote.replace(part, data[part], version)) agree([{ part, data: data[part], version: version + 1 }])
    else allSent = false
  }
  return allSent
}
