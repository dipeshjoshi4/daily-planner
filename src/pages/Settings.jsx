import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Download, LogOut, Upload } from 'lucide-react'
import { changePassword, deleteAccount } from '../lib/auth'
import { downloadBackup, parseBackup } from '../lib/backup'
import { closeAccount, replaceData, showToast, update, useData, usePlanner } from '../lib/store'
import { MOODS } from '../lib/constants'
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
      <PageHead title="Settings" sub={user.isDemo ? 'You are in the demo.' : `Logged in as ${user.id}`}>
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

        <Backup />
        {!user.isDemo && <Account user={user} onLeave={() => navigate('/')} />}
      </div>
    </>
  )
}

function Backup() {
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
      <p className="text-muted">Your planner lives on this browser only. Clearing browser data deletes it, so download a copy now and then.</p>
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
            This backup belongs to <b>{incoming.profile.name}</b>, started {shortDate(incoming.createdAt)}, with {incoming.goals.length} goals and {incoming.habits.length} habits. Everything you have now will be replaced.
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
      await changePassword(user.id, current, next)
      form.reset()
      showToast('Password changed')
    } catch (problem) {
      setError(problem.message)
    }
  }

  async function remove() {
    await closeAccount({ save: false })
    await deleteAccount(user.id)
    onLeave()
  }

  return (
    <Card title="Account">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={savePassword}>
        <input type="text" autoComplete="username" defaultValue={user.id} className="hidden" readOnly aria-hidden="true" tabIndex={-1} />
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
          <p>Your account and planner will be removed from this browser. This cannot be undone.</p>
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
