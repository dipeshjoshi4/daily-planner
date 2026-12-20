import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import { logIn, signUp } from '../lib/auth'
import { openAccount, openDemo } from '../lib/store'
import { APP_NAME, SECTIONS } from '../lib/constants'
import { Tabs } from '../components/ui'
import { Pebbles } from '../components/Pebbles'

const SAMPLE = SECTIONS.map((section, i) => ({ ...section, total: 5, done: 5 - i }))

export default function Welcome() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('signup')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isNew = tab === 'signup'

  async function submit(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      await openAccount(await (isNew ? signUp(form) : logIn(form)))
      navigate(isNew ? '/intro' : '/today')
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  async function tryDemo() {
    await openDemo()
    navigate('/intro')
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl items-center gap-8 px-5 py-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div className="text-center lg:text-left">
        <Pebbles sections={SAMPLE} className="mx-auto h-44 lg:mx-0 lg:h-64" />
        <h1 className="title t-xl mt-4">
          {APP_NAME}. <em>Build your year one stone at a time.</em>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-lg text-muted lg:mx-0">
          Goals, habits, studies, projects, money and notes in one calm planner.
        </p>
        <button className="btn btn-soft mt-5" onClick={tryDemo}>
          Try the demo
        </button>
      </div>

      <form className="card grid gap-4 bg-panel p-6 sm:p-8" onSubmit={submit}>
        <Tabs
          label="Account"
          value={tab}
          onChange={(next) => {
            setTab(next)
            setError('')
          }}
          options={[
            { id: 'signup', label: 'Sign up' },
            { id: 'login', label: 'Log in' },
          ]}
        />
        {isNew && (
          <label className="label">
            Your name
            <input className="field" name="name" required maxLength={40} autoComplete="given-name" />
          </label>
        )}
        <label className="label">
          Username
          <input className="field" name="username" required maxLength={24} autoComplete="username" autoCapitalize="none" spellCheck="false" />
        </label>
        <label className="label">
          Password
          <span className="relative">
            <input
              className="field pr-12"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={isNew ? 8 : undefined}
              autoComplete={isNew ? 'new-password' : 'current-password'}
            />
            <button type="button" className="icon-btn absolute top-0.5 right-1" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
          {isNew && <span>At least 8 characters.</span>}
        </label>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-main min-h-12" disabled={busy}>
          {busy ? 'One moment…' : isNew ? 'Create my planner' : 'Log in'}
        </button>
        <p className="text-sm text-muted">
          Your account and planner stay on this browser only. They do not sync to other devices, a lost password cannot be reset, and clearing browser data deletes them. You can download a backup in Settings.
        </p>
      </form>
    </main>
  )
}
