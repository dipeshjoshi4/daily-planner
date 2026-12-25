import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import { listAccounts, logIn, resetPassword, signUp } from '../lib/auth'
import { logInOnline, sendReset, setNewPassword, signUpOnline } from '../lib/cloud'
import { cloudReady } from '../lib/cloudConfig'
import { openAccount, openDemo, openOnline, usePlanner } from '../lib/store'
import { APP_NAME, SECTIONS } from '../lib/constants'
import { Tabs } from '../components/ui'
import { Pebbles } from '../components/Pebbles'

const LINK = 'min-h-10 px-3 underline underline-offset-4'
const SAMPLE = SECTIONS.map((section, i) => ({ ...section, total: 5, done: 5 - i }))

/** Runs one of the account forms. Returns a message to show, or nothing when the planner is open. */
async function run(tab, form, newPasswordFor) {
  if (tab === 'signup' && cloudReady) {
    const user = await signUpOnline(form)
    if (!user) return `Almost done. We sent an email to ${form.email}. Open the link in it to start.`
    return openOnline(user)
  }
  if (tab === 'signup') return openAccount(await signUp(form))
  if (tab === 'login' && cloudReady && form.username.includes('@')) {
    return openOnline(await logInOnline({ email: form.username, password: form.password }))
  }
  if (tab === 'login') return openAccount(await logIn(form))
  if (tab === 'reset') return openAccount(await resetPassword(form))
  if (tab === 'newpassword') {
    await setNewPassword(form.password)
    return openOnline(newPasswordFor)
  }
  await sendReset(form.email)
  return `If ${form.email} has an account, we sent it a link to set a new password.`
}

export default function Welcome() {
  const navigate = useNavigate()
  const notice = usePlanner((s) => s.notice)
  const newPasswordFor = usePlanner((s) => s.newPasswordFor)
  // 'signup', 'login', 'email' (send a link), 'reset' (a username on this browser) or 'newpassword'
  const [tab, setTab] = useState(newPasswordFor ? 'newpassword' : notice ? 'login' : 'signup')
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice)
  const [accounts, setAccounts] = useState([])
  const isNew = tab === 'signup'
  const isReset = tab === 'reset'
  const isEmail = tab === 'email'
  const makesPassword = isNew || isReset || tab === 'newpassword'
  const canSubmit = !isReset || accounts.length > 0

  const show = (next) => {
    setTab(next)
    setError('')
    setMessage('')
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
    setMessage('')
    try {
      const next = await run(tab, form, newPasswordFor)
      if (!next) return navigate(isNew ? '/intro' : '/today')
      setMessage(next)
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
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
          value={isNew ? 'signup' : 'login'}
          onChange={show}
          options={[
            { id: 'signup', label: 'Sign up' },
            { id: 'login', label: 'Log in' },
          ]}
        />
        {isEmail && (
          <div>
            <h2 className="title t-md">Set a new password</h2>
            <p className="mt-1 text-sm text-muted">We send a link to your email. Open it and choose a new password.</p>
          </div>
        )}
        {tab === 'newpassword' && (
          <div>
            <h2 className="title t-md">Choose a new password</h2>
            <p className="mt-1 text-sm text-muted">For {newPasswordFor.email}. Your planner stays as it is.</p>
          </div>
        )}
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
        {((isNew && cloudReady) || isEmail) && (
          <label className="label">
            Email
            <input className="field" name="email" type="email" required autoComplete="email" />
          </label>
        )}
        {isReset &&
          (accounts.length > 0 && (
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
          ))}
        {(tab === 'login' || (isNew && !cloudReady)) && (
          <label className="label">
            {!isNew && cloudReady ? 'Email or username' : 'Username'}
            <input className="field" name="username" required maxLength={isNew ? 24 : 254} autoComplete="username" autoCapitalize="none" spellCheck="false" />
          </label>
        )}
        {canSubmit && !isEmail && (
          <label className="label">
            {makesPassword && !isNew ? 'New password' : 'Password'}
            <span className="relative">
              <input
                key={tab}
                className="field pr-12"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={makesPassword ? 8 : undefined}
                autoComplete={makesPassword ? 'new-password' : 'current-password'}
              />
              <button type="button" className="icon-btn absolute top-0.5 right-1" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
            {makesPassword && <span>At least 8 characters.</span>}
          </label>
        )}
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}
        {canSubmit && (
          <button className="btn btn-main min-h-12" disabled={busy}>
            {busy ? 'One moment…' : isNew ? 'Create my planner' : isEmail ? 'Email me a link' : makesPassword ? 'Save and log in' : 'Log in'}
          </button>
        )}
        {!isNew && (
          <div className="flex flex-wrap justify-center gap-x-4">
            <button type="button" className={LINK} onClick={tab !== 'login' ? () => show('login') : cloudReady ? () => show('email') : openReset}>
              {tab !== 'login' ? 'Back to log in' : cloudReady ? 'Forgot password?' : 'Forgot username or password?'}
            </button>
            {isEmail && (
              <button type="button" className={LINK} onClick={openReset}>
                I log in with a username
              </button>
            )}
          </div>
        )}
        <p className="text-sm text-muted">
          {isReset || !cloudReady
            ? 'A planner with a username stays on this browser only, and anyone who uses this browser can reset its password.'
            : 'Your planner is saved online, so it is the same on your phone and laptop. Other people who use this site cannot see it.'}
        </p>
      </form>
    </main>
  )
}
