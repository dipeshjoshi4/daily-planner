// The frame around every page: top bar, phone bar, wheel menu, running timer.

import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ChartBar, ChartPie, Moon, Settings, Sun, Timer } from 'lucide-react'
import { ALL_PAGES, PHONE_BAR, TOP_BAR, REPORT_PAGE } from '../lib/pages'
import { APP_NAME, SYNC_LABELS } from '../lib/constants'
import { closeAccount, update, useData, usePlanner } from '../lib/store'
import { chime, clock, isActive, remainingMs, timer, useTimer } from '../lib/timer'
import { useNow } from '../lib/hooks'
import { useT } from '../lib/i18n'
import { Logo } from './Pebbles'
import { WheelMenu } from './Wheel'

export function Shell() {
  const [wheelOpen, setWheelOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const page = [...ALL_PAGES, REPORT_PAGE].find((p) => p.path === pathname)
    document.title = page ? `${page.name} · ${APP_NAME}` : `${APP_NAME} · daily planner`
  }, [pathname])

  return (
    <div className="mx-auto max-w-[82rem] px-4 pb-32 sm:px-6 lg:pb-16">
      <DemoBanner />
      <TopBar onWheel={() => setWheelOpen(true)} />
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none', transform: 'none' } }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <Outlet />
      </motion.main>
      <PhoneBar onWheel={() => setWheelOpen(true)} />
      <RunningTimer />
      <WheelMenu open={wheelOpen} onClose={() => setWheelOpen(false)} />
    </div>
  )
}

function DemoBanner() {
  const isDemo = usePlanner((s) => s.user?.isDemo)
  const navigate = useNavigate()
  if (!isDemo) return null
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 rounded-2xl bg-soft px-4 py-1.5 text-center text-sm">
      <span>
        <b>Demo.</b> All of this is sample data.
      </span>
      <button
        className="min-h-8 font-semibold underline underline-offset-4"
        onClick={async () => {
          await closeAccount()
          navigate('/')
        }}
      >
        Make my own planner
      </button>
    </div>
  )
}

function TopBar({ onWheel }) {
  const t = useT()
  const { pathname } = useLocation()
  const { mode, lang } = useData((d) => d.profile)
  const saveState = usePlanner((s) => s.saveState)
  const syncState = usePlanner((s) => s.syncState)
  const online = usePlanner((s) => Boolean(s.user?.email))

  // A page that is not in the bar joins it while it is open.
  const current = ALL_PAGES.find((page) => page.path === pathname)
  const pages = current && !TOP_BAR.includes(current) ? [...TOP_BAR.slice(0, -1), current] : TOP_BAR

  return (
    <header className="mb-6 flex items-center gap-3 py-4 lg:mb-8">
      <Link to="/today" className="flex flex-none items-center gap-2 rounded-full" aria-label={`${APP_NAME}, go to Today`}>
        <Logo size={34} />
        <span className="title t-md lg:hidden">{APP_NAME}</span>
      </Link>

      <nav className="hidden min-w-0 items-center rounded-full border border-line bg-card p-1 lg:flex" aria-label="Pages">
        {pages.map((page) => (
          <NavLink key={page.path} to={page.path} className={({ isActive: on }) => `relative rounded-full px-3 py-2 whitespace-nowrap transition-colors xl:px-4 ${on ? 'text-pill-ink' : 'hover:bg-soft'}`}>
            {({ isActive: on }) => (
              <>
                {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <span className="relative">{t(page.name)}</span>
              </>
            )}
          </NavLink>
        ))}
        <button className="ml-1 flex min-h-10 items-center gap-1.5 rounded-full bg-soft px-3.5 whitespace-nowrap hover:bg-line" onClick={onWheel}>
          <ChartPie size={16} /> {t('All pages')}
        </button>
      </nav>

      <div className="ml-auto flex flex-none items-center gap-1.5">
        <span className={`hidden items-center gap-1.5 pr-1 text-sm xl:flex ${saveState === 'error' ? 'text-danger' : 'text-muted'}`}>
          {saveState === 'saved' && online ? SYNC_LABELS[syncState] : { saved: 'Saved', saving: 'Saving…', error: 'Not saved' }[saveState]}
        </span>
        <NavLink to="/report" className={({ isActive }) => `btn px-3 ${isActive ? 'btn-main' : 'btn-soft'}`} aria-label="Report">
          <ChartBar size={17} />
          <span className="hidden sm:inline">Report</span>
        </NavLink>
        <button
          className="btn btn-soft px-3"
          aria-label={lang === 'en' ? 'Switch to Hindi in English letters' : 'Switch to English'}
          onClick={() => update((d) => void (d.profile.lang = lang === 'en' ? 'hi' : 'en'))}
        >
          {lang === 'en' ? 'EN' : 'HI'}
        </button>
        <button
          className="btn btn-soft px-3"
          aria-label={mode === 'night' ? 'Switch to light mode' : 'Switch to night mode'}
          onClick={() => update((d) => void (d.profile.mode = mode === 'night' ? 'paper' : 'night'))}
        >
          {mode === 'night' ? <Moon size={17} /> : <Sun size={17} />}
          <span className="hidden xl:inline">{t(mode === 'night' ? 'Night' : 'Light')}</span>
        </button>
        <NavLink to="/settings" className="btn btn-soft px-3" aria-label="Settings">
          <Settings size={17} />
        </NavLink>
      </div>
    </header>
  )
}

function PhoneBar({ onWheel }) {
  const t = useT()
  const item = (page) => (
    <NavLink key={page.path} to={page.path} className={({ isActive: on }) => `grid min-h-14 flex-1 place-items-center content-center gap-0.5 rounded-2xl text-xs ${on ? 'font-semibold text-ink' : 'text-muted'}`}>
      <page.icon size={20} />
      {t(page.name)}
    </NavLink>
  )
  return (
    <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center rounded-3xl border border-line bg-panel p-1 shadow-xl lg:hidden" aria-label="Pages">
      {PHONE_BAR.slice(0, 2).map(item)}
      <button className="mx-1 grid size-14 flex-none place-items-center rounded-full bg-pill text-pill-ink active:scale-95" aria-label={t('All pages')} onClick={onWheel}>
        <ChartPie size={24} />
      </button>
      {PHONE_BAR.slice(2).map(item)}
    </nav>
  )
}

/** Finishes the focus timer on any page, and shows it when you are elsewhere. */
function RunningTimer() {
  const t = useTimer()
  const userId = usePlanner((s) => s.user?.id)
  const { pathname } = useLocation()
  const running = t.startedAt !== null && t.userId === userId
  const now = useNow(500, running)
  const left = remainingMs(t, now)

  useEffect(() => {
    if (!running || left > 0) return
    chime()
    timer.finish()
  }, [running, left])

  if (!isActive(t) || t.userId !== userId || pathname === '/studies') return null
  return (
    <Link to="/studies" className="btn btn-main num fixed right-4 bottom-24 z-30 shadow-lg lg:bottom-6">
      <Timer size={16} /> {clock(left)} {!running && 'paused'}
    </Link>
  )
}
