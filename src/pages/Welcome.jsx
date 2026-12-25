import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import { listAccounts, logIn, resetPassword, signUp } from '../lib/auth'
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
  const [accounts, setAccounts] = useState([])
  const isNew = tab === 'signup'
  const isReset = tab === 'reset'

  const show = (next) => {
    setTab(next)
    setError('')
  }

  async function openReset() {
    setAccounts(await listAccounts())
    show('reset')
  }

  async function submit(event) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      await openAccount(await (isNew ? signUp : isReset ? resetPassword : logIn)(form))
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
          value={isReset ? 'login' : tab}
          onChange={show}
          options={[
            { id: 'signup', label: 'Sign up' },
            { id: 'login', label: 'Log in' },
          ]}
        />
        {isReset && (
          <div>
            <h2 className="title t-md">Set a new password</h2>
            <p className="mt-1 text-sm text-muted">
              {accounts.length > 0
                ? 'These are the usernames on this browser. Your planner stays as it is.'
                : 'There is no account on this browser. Open this page in the browser where you signed up.'}
            </p>
          </div>
        )}
        {isNew && (
          <label className="label">
            Your name
            <input className="field" name="name" required maxLength={40} autoComplete="given-name" />
          </label>
        )}
        {isReset ? (
          accounts.length > 0 && (
            <label className="label">
              Username
              <select className="field" name="username">
                {accounts.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {id} ({name})
                  </option>
                ))}
              </select>
            </label>
          )
        ) : (
          <label className="label">
            Username
            <input className="field" name="username" required maxLength={24} autoComplete="username" autoCapitalize="none" spellCheck="false" />
          </label>
        )}
        {(!isReset || accounts.length > 0) && (
          <label className="label">
            {isReset ? 'New password' : 'Password'}
            <span className="relative">
              <input
                key={tab}
                className="field pr-12"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={isNew || isReset ? 8 : undefined}
                autoComplete={isNew || isReset ? 'new-password' : 'current-password'}
              />
              <button type="button" className="icon-btn absolute top-0.5 right-1" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
            {(isNew || isReset) && <span>At least 8 characters.</span>}
          </label>
        )}
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        {(!isReset || accounts.length > 0) && (
          <button className="btn btn-main min-h-12" disabled={busy}>
            {busy ? 'One moment…' : isNew ? 'Create my planner' : isReset ? 'Save and log in' : 'Log in'}
          </button>
        )}
        {!isNew && (
          <button type="button" className="min-h-10 justify-self-center px-3 underline underline-offset-4" onClick={isReset ? () => show('login') : openReset}>
            {isReset ? 'Back to log in' : 'Forgot username or password?'}
          </button>
        )}
        <p className="text-sm text-muted">
          Your account and planner stay on this browser only. They do not sync to other devices, and clearing browser data deletes them. Anyone who uses this browser can reset the password. You can download a backup in Settings.
        </p>
      </form>
    </main>
  )
}
