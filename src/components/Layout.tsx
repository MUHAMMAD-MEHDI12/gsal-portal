import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ClipboardCheck, Video, Trophy, Activity, AlertCircle, BookMarked, CircleUser, Globe, HardDrive, CalendarDays, CheckCircle2, Database, FlaskConical, FolderKanban, LayoutDashboard, ListTodo, LogOut, Megaphone, Menu, Plus, RefreshCw, UserCog, Users, X } from 'lucide-react'
import logo from '../assets/gsal-logo.png'
import { LAB, PORTAL_NAME } from '../lib/config'
import { useStore } from '../lib/store'
import { cx } from './ui'
import UpdateForm, { blankUpdate } from './UpdateForm'
import { InLabPanel } from './InLab'

export function Brand({ dark, compact }: { dark?: boolean; compact?: boolean }) {
  return (
    <Link to="/" className="flex min-w-0 flex-1 items-center gap-3">
      <img src={logo} alt="GSAL logo" className={cx('shrink-0', compact ? 'size-9 sm:size-11' : 'size-12')} />
      <div className="min-w-0 leading-tight">
        <div className={cx('truncate font-extrabold tracking-tight', compact ? 'text-[15px] leading-tight sm:text-lg' : 'text-xl', dark ? 'text-white' : 'text-slate-900')}>{PORTAL_NAME}</div>
        <div className={cx('hidden truncate text-xs font-medium sm:block', dark ? 'text-brand-200' : 'text-slate-500')}>
          {LAB.name} ({LAB.short})
        </div>
      </div>
    </Link>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { session, signOut, refresh, loading, toasts, incharge, visibleTasks, adminMode, setAdminMode } = useStore()
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const loc = useLocation()
  const me = session?.member
  const canPost = !!me && !me.isIncharge
  const openTasks = visibleTasks.filter((t) => t.status !== 'done').length

  const nav = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/overview', label: 'Overview', icon: Activity },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/tasks', label: 'Tasks', icon: ListTodo, count: openTasks },
    { to: '/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/meetings', label: 'Meetings', icon: Video },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/team', label: 'Team', icon: Users },
    { to: '/datasets', label: 'Datasets', icon: Database },
    { to: '/publications', label: 'Publications', icon: BookMarked },
    { to: '/achievements', label: 'Achievements', icon: Trophy },
    ...(session?.canSetup ? [{ to: '/manage', label: 'Manage members', icon: UserCog }] : []),
  ]

  const navList = (
    <nav className="space-y-1 p-3">
      {nav.map(({ to, label, icon: Icon, end, count }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cx('flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition', isActive ? 'bg-brand-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')
          }
        >
          <Icon className="size-5" />
          <span className="flex-1">{label}</span>
          {!!count && <span className="rounded-full bg-red-500 px-2 text-xs font-semibold text-white">{count}</span>}
        </NavLink>
      ))}
    </nav>
  )

  const drive = incharge.settings?.driveFolderUrl
  const quickLinks = (
    <div className="mx-3 mt-2 border-t border-slate-100 pt-3">
      <div className="px-3 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">Quick links</div>
      {drive ? (
        <a href={drive} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
          <HardDrive className="size-5 text-emerald-600" /> Lab Google Drive
        </a>
      ) : (
        session?.canSetup && (
          <Link to="/manage#drive" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-slate-500 hover:bg-slate-100">
            <HardDrive className="size-5" /> Connect Google Drive
          </Link>
        )
      )}
      <a href={LAB.website} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
        <Globe className="size-5 text-brand-600" /> Lab website
      </a>
    </div>
  )

  const labInfo = (
    <div className="m-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 ring-1 ring-slate-200">
      <div>
        Lab Incharge: <b className="text-slate-700">{LAB.incharge}</b>
      </div>
      <div className="mt-0.5">Est. {LAB.established}</div>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Top bar: portal name + logo, on every page */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy-900">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10 lg:hidden" aria-label="Open menu">
            <Menu className="size-6" />
          </button>
          <Brand dark compact />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {canPost && (
              <button onClick={() => setAdding(true)} title="Add my update" className="inline-flex items-center gap-1.5 rounded-xl bg-white p-2 text-sm font-semibold text-navy-900 shadow hover:bg-brand-50 sm:px-3">
                <Plus className="size-5 sm:size-4" />
                <span className="hidden sm:inline">Add my update</span>
                <span className="sr-only sm:hidden">Add my update</span>
              </button>
            )}
            <button onClick={() => refresh()} title="Reload latest data" className="hidden rounded-lg p-2 text-slate-300 sm:block hover:bg-white/10 hover:text-white">
              <RefreshCw className={cx('size-5', loading && 'animate-spin')} />
            </button>
            {me && !me.isIncharge && (
              <Link to={`/team/${me.id}`} title="My page" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white">
                <CircleUser className="size-5" />
              </Link>
            )}
            <button onClick={signOut} title="Sign out" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white">
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="lg:pl-64">
        <aside className="fixed top-16 bottom-0 left-0 z-20 hidden w-64 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white lg:flex">
          <div>
            {navList}
            <InLabPanel />
            {quickLinks}
          </div>
          <div>
            {session?.mode === 'demo' && (
              <div className="mx-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
                <FlaskConical className="size-4" /> Demo: changes aren't saved
              </div>
            )}
            {labInfo}
          </div>
        </aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-white">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 p-4">
                  <Brand compact />
                  <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label="Close menu">
                    <X className="size-5" />
                  </button>
                </div>
                {navList}
                <InLabPanel onNavigate={() => setOpen(false)} />
                {quickLinks}
              </div>
              {labInfo}
            </div>
          </div>
        )}

        {adminMode && session?.isAdmin && !me?.isIncharge && (
          <div className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-amber-900">
            <FlaskConical className="size-5" /> <b>Admin mode (testing) is on.</b> You have Sir's tools in this browser.
            <button onClick={() => setAdminMode(false)} className="ml-auto rounded-lg bg-white px-3 py-1 text-sm font-semibold ring-1 ring-amber-300 hover:bg-amber-100">
              Turn off
            </button>
          </div>
        )}
        {session && !me && session.mode === 'github' && (
          <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-amber-900">
            You're signed in as <b>{session.login}</b>, but this GitHub account isn't linked to a lab member yet. Ask the admin to add your GitHub username in <i>Manage members</i>.
          </div>
        )}

        <main key={loc.pathname} className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-12">
          {children}
        </main>
      </div>

      {adding && me && <UpdateForm memberId={me.id} initial={blankUpdate()} onClose={() => setAdding(false)} />}

      <div className="fixed right-4 bottom-4 z-[80] space-y-2">
        {toasts.map((t) => (
          <div key={t.id} className={cx('flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 shadow-lg ring-1', t.kind === 'ok' ? 'bg-white text-slate-800 ring-slate-200' : 'bg-red-50 text-red-800 ring-red-200')}>
            {t.kind === 'ok' ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-500" /> : <AlertCircle className="mt-0.5 size-5 shrink-0" />}
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}
