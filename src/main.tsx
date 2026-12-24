import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import './index.css'
import { StoreProvider, useStore } from './lib/store'
import { PresenceProvider } from './lib/presence'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard, { Overview } from './pages/Dashboard'
import Globe from './components/Globe'
import Team from './pages/Team'
import MemberPage from './pages/MemberPage'
import Tasks from './pages/Tasks'
import Announcements from './pages/Announcements'
import CalendarPage from './pages/CalendarPage'
import Projects from './pages/Projects'
import Publications from './pages/Publications'
import Manage from './pages/Manage'
import Achievements from './pages/Achievements'
import Datasets from './pages/Datasets'
import Newsletter from './pages/Newsletter'
import Attendance from './pages/Attendance'
import Meetings from './pages/Meetings'
import DailyProgress from './pages/DailyProgress'
import { ConfirmProvider } from './components/ui'

/** An open tab with an old version reloads itself after an update, so old rules (like the old attendance) stop running. */
function useReloadOnUpdate() {
  useEffect(() => {
    const mine = (doc: Document) => [...doc.querySelectorAll('script[type="module"][src]')].map((x) => x.getAttribute('src')).join(' ')
    const current = mine(document)
    if (!current) return // single-file preview build
    const check = async () => {
      if (document.hidden) return
      try {
        const html = await (await fetch('./index.html', { cache: 'no-store' })).text()
        const latest = mine(new DOMParser().parseFromString(html, 'text/html'))
        const typing = document.activeElement?.matches('input, textarea, [contenteditable="true"]')
        if (latest && latest !== current && !typing) location.reload()
      } catch {
        /* offline: try again later */
      }
    }
    const id = setInterval(check, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
}

function App() {
  useReloadOnUpdate()
  const { session, loading } = useStore()
  const loc = useLocation()
  if (!session && loading)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-navy-900 via-navy-800 to-brand-900 px-6">
        <Globe stillOnly className="w-full max-w-[360px]" />
        <div className="flex items-center gap-2 text-lg font-medium text-white">
          <Loader2 className="size-5 animate-spin text-brand-300" /> Loading…
        </div>
      </div>
    )
  if (!session) return <Login />
  // The newsletter is a clean, printable page of its own (no sidebar)
  if (loc.pathname === '/newsletter') return session.isAdmin ? <Newsletter /> : <Navigate to="/" replace />
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/announcements" element={<Announcements />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/calendar" element={<CalendarPage />} />

        <Route path="/attendance" element={<Attendance />} />


        <Route path="/daily" element={<DailyProgress />} />


        <Route path="/meetings" element={<Meetings />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/team" element={<Team />} />
        <Route path="/team/:id" element={<MemberPage />} />
        <Route path="/members/:id" element={<MemberPage />} />
        <Route path="/datasets" element={<Datasets />} />
        <Route path="/publications" element={<Publications />} />
        <Route path="/achievements" element={<Achievements />} />
        <Route path="/manage" element={<Manage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter: works on GitHub Pages without server-side routing */}
    <HashRouter>
      <StoreProvider>
        <ConfirmProvider>
          <PresenceProvider>
            <App />
          </PresenceProvider>
        </ConfirmProvider>
      </StoreProvider>
    </HashRouter>
  </StrictMode>,
)
