import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Download, LogOut, RefreshCw, Upload } from 'lucide-react'
import { changePassword } from '../lib/auth'
import { changeOnlinePassword } from '../lib/cloud'
import { cloudReady } from '../lib/cloudConfig'
import { downloadBackup, parseBackup } from '../lib/backup'
import { closeAccount, removeAccount, replaceData, showToast, syncNow, turnOnSync, update, useData, usePlanner } from '../lib/store'
import { MOODS, SYNC_LABELS } from '../lib/constants'
import { shortDate } from '../lib/dates'
import { Card, Modal, PageHead } from '../components/ui'

export default function Settings() {
  const navigate = useNavigate()
  const user = usePlanner((s) => s.user)
  const profile = useData((d) => d.profile)
  const set = (key, value) => update((d) => void (d.profile[key] = value))

  async function leave() {
    await closeAccount()
    navigate('/')
  }

  return (
    <>
      <PageHead title="Settings" sub={user.isDemo ? 'You are in the demo.' : `Logged in as ${user.email ?? user.id}`}>
        <button className="btn btn-soft" onClick={leave}>
          <LogOut size={16} /> {user.isDemo ? 'Leave the demo' : 'Log out'}
        </button>
      </PageHead>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="You">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label">
              Name
              <input className="field" value={profile.name} maxLength={40} onChange={(e) => set('name', e.target.value)} />
            </label>
            <label className="label">
              Word for {profile.year}
              <input className="field" value={profile.word} maxLength={16} onChange={(e) => set('word', e.target.value)} />
            </label>
            <label className="label">
              Planning year
              <input className="field" type="number" min="2000" max="2100" defaultValue={profile.year} onChange={(e) => e.target.value.length === 4 && set('year', Number(e.target.value))} />
            </label>
            <label className="label">
              Glasses of water a day
              <input className="field" type="number" min="1" max="20" defaultValue={profile.waterTarget} onChange={(e) => e.target.value >= 1 && set('waterTarget', Math.min(20, Math.round(Number(e.target.value))))} />
            </label>
          </div>
        </Card>

        <Card title="Look">
          <div className="flex flex-wrap gap-2">
            {MOODS.map((mood) => (
              <button key={mood.id} className="chip" aria-pressed={profile.mood === mood.id} onClick={() => set('mood', mood.id)}>
                <i className="size-4 rounded-full" style={{ background: mood.swatch }} /> {mood.name}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ['mode', 'night', 'Glowing night'],
              ['mode', 'paper', 'Light paper'],
              ['lang', 'en', 'English'],
              ['lang', 'hi', 'Hindi in English letters'],
            ].map(([key, value, label]) => (
              <button key={value} className="chip" aria-pressed={profile[key] === value} onClick={() => set(key, value)}>
                {label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">The Hindi version covers menus and main headings.</p>
        </Card>

        {cloudReady && !user.isDemo && (user.email ? <SyncStatus /> : <TurnOnSync />)}
        <Backup online={Boolean(user.email)} />
        {!user.isDemo && <Account user={user} onLeave={() => navigate('/')} />}
      </div>
    </>
  )
}

const SYNC_HELP = {
  synced: 'Everything here is also online. Log in with the same email on your other devices.',
  syncing: 'Sending and fetching changes…',
  offline: 'No internet right now. Keep going, your changes are saved here and sync later.',
  error: 'The last sync did not work. Your changes are saved here, and it will try again.',
  signedout: 'Your changes are safe on this device. Log out, then log in again to sync them.',
}

function SyncStatus() {
  const syncState = usePlanner((s) => s.syncState)
  return (
    <Card title="Sync">
      <p role="status">
        <b>{SYNC_LABELS[syncState]}</b>
      </p>
      <p className="mt-1 text-muted">{SYNC_HELP[syncState]}</p>
      <button className="btn btn-soft mt-4" onClick={syncNow}>
        <RefreshCw size={16} /> Sync now
      </button>
    </Card>
  )
}

/** Moves a planner that lives on this browser to an online account. */
function TurnOnSync() {
  const [isNew, setIsNew] = useState(true)
  const [waiting, setWaiting] = useState(false) // for the link in the email
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      if (await turnOnSync({ isNew, ...form })) return showToast('Sync is on')
      setWaiting(true)
      setIsNew(false)
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }

  return (
    <Card title="Use it on your phone too">
      <p className="text-muted">
        {waiting
          ? 'We sent you an email. Open the link in it, then come back and press the button below.'
          : 'Your planner is only on this browser. Connect an email to see the same planner on every device. Planners from two devices are joined, not replaced.'}
      </p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
        <label className="label">
          Email
          <input className="field" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="label">
          {isNew ? 'New password' : 'Password'}
          <input className="field" name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} minLength={8} required />
        </label>
        {error && (
          <p className="text-danger sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button className="btn btn-main" disabled={busy}>
            {busy ? 'One moment…' : isNew ? 'Turn on sync' : 'Log in and turn on sync'}
          </button>
          {!waiting && (
            <button type="button" className="min-h-10 px-2 underline underline-offset-4" onClick={() => setIsNew(!isNew)}>
              {isNew ? 'I already have an online account' : 'I am new here'}
            </button>
          )}
        </div>
      </form>
    </Card>
  )
}

function Backup({ online }) {
  const data = useData((d) => d)
  const [incoming, setIncoming] = useState(null)

  async function choose(event) {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    try {
      setIncoming(parseBackup(await file.text()))
    } catch (problem) {
      showToast(problem.message)
    }
  }

  return (
    <Card title="Backup">
      <p className="text-muted">
        {online
          ? 'Your planner is online and on this device. A downloaded copy is still good to have now and then.'
          : 'Your planner lives on this browser only. Clearing browser data deletes it, so download a copy now and then.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-main" onClick={() => downloadBackup(data)}>
          <Download size={16} /> Download backup
        </button>
        <label className="btn btn-soft focus-within:outline-2 focus-within:outline-accent">
          <Upload size={16} /> Load backup
          <input type="file" accept="application/json,.json" className="sr-only" onChange={choose} />
        </label>
      </div>
      {incoming && (
        <Modal title="Replace your planner?" onClose={() => setIncoming(null)}>
          <p>
            This backup belongs to <b>{incoming.profile.name}</b>, started {shortDate(incoming.createdAt)}, with {incoming.goals.length} goals and {incoming.habits.length} habits. Everything you have now will be replaced{online && ', on all your devices'}.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn btn-soft" onClick={() => setIncoming(null)}>
              Cancel
            </button>
            <button
              className="btn btn-main"
              onClick={() => {
                replaceData(incoming)
                setIncoming(null)
                showToast('Backup loaded')
              }}
            >
              Replace
            </button>
          </div>
        </Modal>
      )}
    </Card>
  )
}

function Account({ user, onLeave }) {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function savePassword(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { current, next } = Object.fromEntries(new FormData(form))
    setError('')
    try {
      await (user.email ? changeOnlinePassword(user.email, current, next) : changePassword(user.id, current, next))
      form.reset()
      showToast('Password changed')
    } catch (problem) {
      setError(problem.message)
    }
  }

  async function remove() {
    try {
      await removeAccount()
      onLeave()
    } catch (problem) {
      setDeleting(false)
      setError(problem.message)
    }
  }

  return (
    <Card title="Account">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={savePassword}>
        <input type="text" autoComplete="username" defaultValue={user.email ?? user.id} className="hidden" readOnly aria-hidden="true" tabIndex={-1} />
        <label className="label">
          Current password
          <input className="field" name="current" type="password" autoComplete="current-password" required />
        </label>
        <label className="label">
          New password
          <input className="field" name="next" type="password" autoComplete="new-password" minLength={8} required />
        </label>
        {error && (
          <p className="text-danger sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-soft justify-self-start">Change password</button>
      </form>
      <button className="mt-5 text-danger underline underline-offset-4" onClick={() => setDeleting(true)}>
        Delete account and all data
      </button>
      {deleting && (
        <Modal title="Delete everything?" onClose={() => setDeleting(false)}>
          <p>Your account and planner will be removed from {user.email ? 'the internet and all your devices' : 'this browser'}. This cannot be undone.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn btn-soft" onClick={() => setDeleting(false)}>
              Keep my planner
            </button>
            <button className="btn btn-main" onClick={remove}>
              Delete
            </button>
          </div>
        </Modal>
      )}
    </Card>
  )
}
