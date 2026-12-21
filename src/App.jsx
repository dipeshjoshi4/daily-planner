import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { usePlanner } from './lib/store'
import { Backdrop } from './components/Backdrop'
import { Shell } from './components/Shell'
import { Toast } from './components/Toast'
import Welcome from './pages/Welcome'

// Each page is its own small file, loaded the first time it is opened.
const Intro = lazy(() => import('./pages/Intro'))
const Setup = lazy(() => import('./pages/Setup'))

const PAGES = {
  today: lazy(() => import('./pages/Today')),
  year: lazy(() => import('./pages/Year')),
  habits: lazy(() => import('./pages/Habits')),
  goals: lazy(() => import('./pages/Goals')),
  calendar: lazy(() => import('./pages/Calendar')),
  studies: lazy(() => import('./pages/Studies')),
  projects: lazy(() => import('./pages/Projects')),
  jobs: lazy(() => import('./pages/Jobs')),
  posts: lazy(() => import('./pages/Posts')),
  money: lazy(() => import('./pages/Money')),
  groceries: lazy(() => import('./pages/Groceries')),
  care: lazy(() => import('./pages/Care')),
  notebook: lazy(() => import('./pages/Notebook')),
  rules: lazy(() => import('./pages/Rules')),
  settings: lazy(() => import('./pages/Settings')),
  report: lazy(() => import('./pages/Report')),
}

export default function App() {
  const status = usePlanner((s) => s.status)
  const user = usePlanner((s) => s.user)
  const profile = usePlanner((s) => s.data?.profile)
  const mood = profile?.mood ?? 'burgundy'
  const mode = profile?.mode ?? 'night'

  useEffect(() => {
    Object.assign(document.documentElement.dataset, { mood, mode })
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg')
    document.querySelector('meta[name="theme-color"]').content = bg
  }, [mood, mode])

  return (
    <>
      <Backdrop mode={mode} />
      {status === 'ready' && (
        <Suspense fallback={null}>
          {!user && (
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
          {user && (
            <Routes>
              <Route path="/intro" element={<Intro />} />
              <Route path="/setup" element={<Setup />} />
              {profile.setupDone ? (
                <Route element={<Shell />}>
                  {Object.entries(PAGES).map(([path, Page]) => (
                    <Route key={path} path={`/${path}`} element={<Page />} />
                  ))}
                  <Route path="*" element={<Navigate to="/today" replace />} />
                </Route>
              ) : (
                <Route path="*" element={<Navigate to="/intro" replace />} />
              )}
            </Routes>
          )}
        </Suspense>
      )}
      <Toast />
    </>
  )
}
