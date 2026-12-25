// Joins changes made on two devices.
//
// `base` is what both sides had when they last agreed. Comparing each side with
// it shows who changed what, so an expense added on the phone and a habit ticked
// on the laptop are both kept. `base` is undefined when the two never agreed.

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isIdList = (value) => Array.isArray(value) && value.every((item) => isObject(item) && item.id !== undefined)
const has = (object, key) => isObject(object) && Object.hasOwn(object, key)

/** Same content, whatever the order of the keys. Keys holding undefined do not count: JSON drops them. */
export function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a)) return a.length === b.length && a.every((item, i) => same(item, b[i]))
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]))
}

export function merge(base, local, remote) {
  if (same(local, remote)) return local
  if (base !== undefined && same(base, local)) return remote
  if (base !== undefined && same(base, remote)) return local
  if (isObject(local) && isObject(remote)) return mergeObjects(base, local, remote)
  if (isIdList(local) && isIdList(remote)) return mergeLists(isIdList(base) ? base : [], local, remote)
  // Both sides changed the same single value: this device wins.
  if (base !== undefined) return local
  // They never agreed before: the online one wins, unless it is empty, 0 or "no".
  return remote || (local ?? remote)
}

/** Merges one entry that may be missing on a side. Returns undefined when it should be gone. */
function mergeEntry(inBase, base, inLocal, local, inRemote, remote) {
  if (inLocal && inRemote) return merge(inBase ? base : undefined, local, remote)
  const kept = inLocal ? local : remote
  // Deleted on the other side. The delete holds, unless this side changed the entry since.
  return inBase && same(base, kept) ? undefined : kept
}

function mergeObjects(base, local, remote) {
  const result = {}
  for (const key of new Set([...Object.keys(remote), ...Object.keys(local)])) {
    const value = mergeEntry(has(base, key), base?.[key], has(local, key), local[key], has(remote, key), remote[key])
    if (value !== undefined) result[key] = value
  }
  return result
}

function mergeLists(base, local, remote) {
  const byId = (list) => new Map(list.map((item) => [item.id, item]))
  const [b, l, r] = [base, local, remote].map(byId)
  const orderOf = (list, ...others) => list.map((item) => item.id).filter((id) => others.every((map) => map.has(id)))

  // Follow the side that moved things. When both did, this device's order is used.
  const localMoved = !same(orderOf(local, b, r), orderOf(base, l, r))
  const [first, second] = localMoved ? [local, remote] : [remote, local]

  const order = first.map((item) => item.id)
  second.forEach((item, i) => {
    if (order.includes(item.id)) return
    // Put it right after the item it followed on its own side.
    const before = second.slice(0, i).findLast((x) => order.includes(x.id))
    order.splice(before ? order.indexOf(before.id) + 1 : 0, 0, item.id)
  })
  return order.map((id) => mergeEntry(b.has(id), b.get(id), l.has(id), l.get(id), r.has(id), r.get(id))).filter((item) => item !== undefined)
}
