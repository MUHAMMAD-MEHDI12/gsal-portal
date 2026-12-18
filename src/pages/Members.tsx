import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { completion, daysSince, lastUpdate, useStore } from '../lib/store'
import { Avatar, Card, Input, PageHeader, ProgressBar } from '../components/ui'
import { freshness } from './Dashboard'

export default function Members() {
  const { members, progress } = useStore()
  const [q, setQ] = useState('')
  const students = members
    .filter((m) => !m.isIncharge && m.active)
    .filter((m) => (m.name + m.role + (progress[m.id]?.profile.researchTitle ?? '')).toLowerCase().includes(q.toLowerCase()))
  const incharge = members.find((m) => m.isIncharge)

  return (
    <div>
      <PageHeader
        title="Lab Members"
        subtitle="Every member has their own section for progress, milestones and research profile."
        action={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members or topics" className="pl-9" />
          </div>
        }
      />

      {incharge && (
        <Link to="/incharge">
          <Card className="mb-6 flex items-center gap-5 bg-gradient-to-r from-brand-50 to-white p-5 transition hover:ring-brand-300">
            <Avatar member={incharge} size={64} />
            <div>
              <div className="text-xs font-semibold tracking-wider text-brand-600 uppercase">Lab Incharge</div>
              <div className="text-lg font-bold text-slate-900">{incharge.name}</div>
              <div className="text-sm text-slate-600">{incharge.title}</div>
            </div>
          </Card>
        </Link>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {students.map((m) => {
          const p = progress[m.id]
          const c = completion(p)
          return (
            <Link key={m.id} to={`/members/${m.id}`}>
              <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-200">
                <div className="flex items-start gap-4">
                  <Avatar member={m} size={56} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900">{m.name}</div>
                    <div className="text-sm text-slate-500">{m.role}</div>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 min-h-10 text-sm text-slate-700">{p?.profile.researchTitle || <span className="text-slate-400 italic">Research topic not added yet</span>}</p>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-slate-500">
                      {p?.milestones.filter((x) => x.status === 'done').length ?? 0}/{p?.milestones.length ?? 0} milestones
                    </span>
                    <span className="font-semibold text-slate-700">{c}%</span>
                  </div>
                  <ProgressBar value={c} />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{p?.updates.length ?? 0} updates</span>
                  {freshness(daysSince(lastUpdate(p)?.date))}
                </div>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
