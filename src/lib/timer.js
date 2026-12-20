// The focus timer. It lives outside the Studies page so it keeps running while
// you look at other pages, and survives a refresh. It stores when it started,
// not a ticking number, so a sleeping tab never makes it wrong.

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { showToast, update, usePlanner } from './store'
import { newId } from './defaults'
import { toKey } from './dates'

const IDLE = { userId: null, subjectId: null, minutes: 25, startedAt: null, elapsedMs: 0 }

export const useTimer = create(persist(() => IDLE, { name: 'cairn:timer' }))

export const elapsedMs = (t, now = Date.now()) => t.elapsedMs + (t.startedAt ? now - t.startedAt : 0)
export const remainingMs = (t, now) => Math.max(0, t.minutes * 60_000 - elapsedMs(t, now))
export const isActive = (t) => t.startedAt !== null || t.elapsedMs > 0

export const clock = (ms) => {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export const timer = {
  set: (values) => useTimer.setState(values),
  start: () => useTimer.setState({ startedAt: Date.now(), userId: usePlanner.getState().user.id }),
  pause: () => useTimer.setState((t) => ({ startedAt: null, elapsedMs: elapsedMs(t) })),
  reset: () => useTimer.setState({ startedAt: null, elapsedMs: 0, userId: null }),

  /** Stops and logs the time that was really spent. */
  finish() {
    const t = useTimer.getState()
    if (!isActive(t)) return
    const minutes = Math.min(t.minutes, Math.round(elapsedMs(t) / 60_000))
    timer.reset()
    if (minutes < 1) {
      showToast('Less than a minute, so nothing was logged.')
      return
    }
    // If the tab was closed, the session belongs to the day the timer ran out.
    const endedAt = t.startedAt ? Math.min(Date.now(), t.startedAt + t.minutes * 60_000 - t.elapsedMs) : Date.now()
    update((data) => {
      data.studies.sessions.push({ id: newId(), date: toKey(new Date(endedAt)), subjectId: t.subjectId, minutes })
    })
    showToast(`Logged ${minutes} min of study.`)
  },
}

// Logging out stops the timer, so the next person does not inherit it.
usePlanner.subscribe((now, before) => {
  if (before.user && !now.user) timer.reset()
})

export function chime() {
  try {
    const audio = new AudioContext()
    for (const [i, frequency] of [523, 659, 784].entries()) {
      const tone = audio.createOscillator()
      const volume = audio.createGain()
      const at = audio.currentTime + i * 0.22
      tone.frequency.value = frequency
      volume.gain.setValueAtTime(0.0001, at)
      volume.gain.exponentialRampToValueAtTime(0.2, at + 0.03)
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.9)
      tone.connect(volume).connect(audio.destination)
      tone.start(at)
      tone.stop(at + 1)
    }
    setTimeout(() => audio.close(), 2500)
  } catch {
    // No sound is fine; the message on screen is enough.
  }
}
