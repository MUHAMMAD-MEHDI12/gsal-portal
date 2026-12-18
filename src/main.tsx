import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import './index.css'
import { StoreProvider, useStore } from './lib/store'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import MemberPage from './pages/MemberPage'
import Incharge from './pages/Incharge'
import Datasets from './pages/Datasets'

function App() {
  const { session, loading } = useStore()
  if (!session && loading)
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        <Loader2 className="mr-2 size-5 animate-spin" /> Loading lab data…
      </div>
    )
  if (!session) return <Login />
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/members" element={<Members />} />
        <Route path="/members/:id" element={<MemberPage />} />
        <Route path="/incharge" element={<Incharge />} />
        <Route path="/datasets" element={<Datasets />} />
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
        <App />
      </StoreProvider>
    </HashRouter>
  </StrictMode>,
)
