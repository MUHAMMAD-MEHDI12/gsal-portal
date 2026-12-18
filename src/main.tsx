import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import './index.css'
import { StoreProvider, useStore } from './lib/store'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Team from './pages/Team'
import MemberPage from './pages/MemberPage'
import Tasks from './pages/Tasks'
import Announcements from './pages/Announcements'
import CalendarPage from './pages/CalendarPage'
import Projects from './pages/Projects'
import Publications from './pages/Publications'
import Manage from './pages/Manage'
import Datasets from './pages/Datasets'
import { ConfirmProvider } from './components/ui'

function App() {
  const { session, loading } = useStore()
  if (!session && loading)
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        <Loader2 className="mr-2 size-5 animate-spin" /> Loading GSAL Progress Dashboard…
      </div>
    )
  if (!session) return <Login />
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/announcements" element={<Announcements />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/team" element={<Team />} />
        <Route path="/team/:id" element={<MemberPage />} />
        <Route path="/members/:id" element={<MemberPage />} />
        <Route path="/datasets" element={<Datasets />} />
        <Route path="/publications" element={<Publications />} />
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
          <App />
        </ConfirmProvider>
      </StoreProvider>
    </HashRouter>
  </StrictMode>,
)
