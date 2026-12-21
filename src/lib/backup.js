// Download the planner as a file, and load it back.

import { APP_NAME } from './constants'
import { createEmptyData, DATA_VERSION, upgradeData } from './defaults'
import { todayKey } from './dates'

// The 'cairn' mark inside the file is the app's first name. It stays, so old backups still load.
export function downloadBackup(data) {
  const file = new Blob([JSON.stringify({ app: 'cairn', version: DATA_VERSION, data }, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `${APP_NAME.toLowerCase()}-backup-${todayKey()}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const sameKind = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b) && (b === null || a !== null)

/** Checks the file before it replaces anything. Throws a message people can read. */
export function parseBackup(text) {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error(`This is not a ${APP_NAME} backup file.`)
  }
  if (file?.app !== 'cairn' || typeof file.data?.profile?.name !== 'string') throw new Error(`This is not a ${APP_NAME} backup file.`)
  if (file.version > DATA_VERSION) throw new Error(`This backup comes from a newer version of ${APP_NAME}.`)

  // Anything missing is filled with an empty value, so old backups keep working.
  const empty = createEmptyData({ name: file.data.profile.name })
  const data = { ...empty, ...file.data }
  for (const key of Object.keys(empty)) {
    if (!sameKind(data[key], empty[key])) throw new Error('Part of this backup is damaged, so nothing was changed.')
    if (empty[key] && typeof empty[key] === 'object' && !Array.isArray(empty[key])) {
      data[key] = { ...empty[key], ...data[key] }
      for (const inner of Object.keys(empty[key])) {
        if (Array.isArray(empty[key][inner]) && !Array.isArray(data[key][inner])) throw new Error('Part of this backup is damaged, so nothing was changed.')
      }
    }
  }
  data.profile.setupDone = true
  return upgradeData(data)
}
