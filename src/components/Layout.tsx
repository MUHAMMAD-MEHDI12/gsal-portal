import { useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BookOpenCheck, Database, LayoutDashboard, LogOut, Menu, RefreshCw, UserRound, Users, X, CheckCircle2, AlertCircle, FlaskConical } from 'lucide-react'
import logo from '../assets/gsal-logo.png'
import { LAB } from '../lib/config'
import { useStore } from '../lib/store'
import { Avatar, cx } from './ui'

export function LabMark({ dark }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img src={logo} alt="GSAL logo" className="size-11 shrink-0" />
      <div className="leading-tight">
        <div className={cx('text-[15px] font-bold', dark ? 'text-white' : 'text-slate-900')}>{LAB.name}</div>
        <div className={cx('text-xs font-semibold tracking-[0.2em]', dark ? 'text-brand-300' : 'text-brand-600')}>({LAB.short})</div>
      </div>
    </div>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { session, signOut, refresh, loading, toasts, members } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const me = session?.member
  const incharge = members.find((m) => m.isIncharge)

  const nav = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ...(me && !me.isIncharge ? [{ to: `/members/${me.id}`, label: 'My Progress', icon: UserRound }] : []),
    { to: '/members', label: 'Lab Members', icon: Users, end: true },
    { to: '/incharge', label: "Incharge's Desk", icon: BookOpenCheck },
    { to: '/datasets', label: 'Datasets', icon: Database },
  ]

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      <div className="px-5 pt-6 pb-5">
        <LabMark dark />
        <div className="mt-4 rounded-xl bg-white/5 p-3 text-xs ring-1 ring-white/10">
          <div className="flex justify-between">
            <span className="text-slate-400">Established</span>
            <span className="font-medium text-white">{LAB.established}</span>
          </div>
          <div className="mt-1.5 flex justify-between">
            <span className="text-slate-400">Lab Incharge</span>
            <span className="font-medium text-white">{LAB.incharge}</span>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'bg-brand-600 text-white shadow' : 'hover:bg-white/5 hover:text-white',
              )
            }
          >
            <Icon className="size-[18px]" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        {session?.mode === 'demo' && (
          <div className="mb-3 flex items-center gap-2 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200 ring-1 ring-amber-400/20">
            <FlaskConical className="size-4" /> Demo mode — changes aren't saved
          </div>
        )}
        <div className="flex items-center gap-3">
          {me ? <Avatar member={me} size={36} /> : <img src={session?.avatarUrl} className="size-9 rounded-full" alt="" />}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-white">{me?.name ?? session?.login}</div>
            <div className="truncate text-xs text-slate-400">{session?.isAdmin ? 'Admin' : me?.role ?? 'Not linked to a profile'}</div>
          </div>
          <button onClick={() => refresh()} title="Reload data" className="rounded-lg p-1.5 hover:bg-white/10 hover:text-white">
            <RefreshCw className={cx('size-4', loading && 'animate-spin')} />
          </button>
          <button onClick={signOut} title="Sign out" className="rounded-lg p-1.5 hover:bg-white/10 hover:text-white">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen lg:pl-72">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">{sidebar}</aside>

      {/* mobile */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-navy-900 px-4 py-3 lg:hidden">
        <LabMark dark />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Open menu">
          <Menu className="size-6" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            {sidebar}
            <button onClick={() => setOpen(false)} className="absolute top-4 right-3 rounded-lg p-1 text-slate-300 hover:bg-white/10" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}

      {session && !me && session.mode === 'github' && (
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-sm text-amber-800">
          Signed in as <b>{session.login}</b>, but this GitHub account isn't linked to a lab member profile yet. Ask {incharge?.name ?? 'the Lab Incharge'} to add your GitHub username in <i>Incharge's Desk → Lab Roster</i>.
        </div>
      )}

      <main key={loc.pathname} className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        {children}
      </main>

      <div className="fixed right-4 bottom-4 z-[60] space-y-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              'flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg ring-1',
              t.kind === 'ok' ? 'bg-white text-slate-800 ring-slate-200' : 'bg-red-50 text-red-800 ring-red-200',
            )}
          >
            {t.kind === 'ok' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" />}
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}
