import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { GROUPS } from '../lib/config'
import { completion, daysSince, lastUpdate, useStore } from '../lib/store'
import { Avatar, Card, Input, PageHeader, ProgressBar } from '../components/ui'
import { freshness } from './Dashboard'
import { usePresence } from '../lib/presence'

export default function Team() {
  const { members, progress, incharge, visibleTasks } = useStore()
  const [q, setQ] = useState('')
  const { inLab } = usePresence()
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase())
  const visible = members.filter((m) => m.active && match(m.name + m.role + (progress[m.id]?.profile.researchTitle ?? '')))

  return (
    <div>
      <PageHeader
        title="Team"
        subtitle="Open anyone's page to see their research, work updates and tasks."
        action={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or topic" className="pl-9" />
          </div>
        }
      />
      {GROUPS.map((g) => {
        const ms = visible.filter((m) => m.group === g.key)
        if (!ms.length) return null
        return (
          <section key={g.key} className="mb-10">
            <div className="mb-4 flex items-center gap-4">
              <h2 className="text-sm font-bold tracking-widest text-brand-700 uppercase">{g.label}</h2>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            {g.key === 'leadership' ? (
              ms.map((m) => (
                <Link key={m.id} to={`/team/${m.id}`}>
                  <Card className="flex flex-wrap items-center gap-5 bg-gradient-to-r from-brand-50 to-white p-5 transition hover:ring-brand-300">
                    <Avatar member={m} size={72} live={!!inLab[m.id]} />
                    <div className="flex-1">
                      <div className="text-xl font-bold text-slate-900">{m.name}</div>
                      <div className="text-slate-600">{m.role}</div>
                      <div className="text-sm text-slate-500">{m.title}</div>
                    </div>
                    <div className="text-sm text-slate-600">
                      {visibleTasks.filter((t) => t.status !== 'done').length ? `${visibleTasks.filter((t) => t.status !== 'done').length} open tasks · ` : ''}{incharge.projects.filter((p) => p.status === 'active').length} ongoing projects
                    </div>
                  </Card>
                </Link>
              ))
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {ms.map((m) => {
                  const p = progress[m.id]
                  const c = completion(p)
                  const myTasks = visibleTasks.filter((t) => t.assignees.includes(m.id) && t.status !== 'done').length
                  return (
                    <Link key={m.id} to={`/team/${m.id}`}>
                      <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-200">
                        <div className="flex items-start gap-4">
                          <Avatar member={m} size={60} live={!!inLab[m.id]} />
                          <div className="min-w-0 flex-1">
                            <div className="text-lg font-semibold text-slate-900">{m.name}</div>
                            {inLab[m.id] && <div className="text-xs font-semibold text-emerald-600">● In the lab now</div>}
                            <div className="text-slate-500">{m.role}</div>
                          </div>
                        </div>
                        <p className="mt-4 line-clamp-2 min-h-12 text-slate-700">{p?.profile.researchTitle || <span className="text-slate-400 italic">Research topic not added yet</span>}</p>
                        {p && p.milestones.length > 0 && (
                          <div className="mt-3">
                            <div className="mb-1 flex justify-between text-xs text-slate-500">
                              <span>Milestones</span>
                              <span className="font-semibold">{c}%</span>
                            </div>
                            <ProgressBar value={c} />
                          </div>
                        )}
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm text-slate-500">
                          <span>
                            {p?.updates.length ?? 0} updates{myTasks ? ` · ${myTasks} open task${myTasks === 1 ? '' : 's'}` : ''}
                          </span>
                          {freshness(daysSince(lastUpdate(p)?.date))}
                        </div>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
