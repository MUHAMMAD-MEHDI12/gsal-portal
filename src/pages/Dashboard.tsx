import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertTriangle, CalendarDays, FolderKanban, ListTodo, Megaphone, Plus } from 'lucide-react'
import { PROJECT_SCOPES } from '../lib/config'
import { daysSince, daysUntil, fmtDate, lastUpdate, today, useStore } from '../lib/store'
import { Avatar, Badge, Card, Empty } from '../components/ui'
import UpdateForm, { blankUpdate } from '../components/UpdateForm'
import { TaskRow, sortTasks } from './Tasks'
import { EventCard } from './CalendarPage'
import { scopeIcon } from './Projects'

export function freshness(days: number) {
  if (days === Infinity) return <Badge>No updates yet</Badge>
  if (days <= 7) return <Badge tone="green">{days === 0 ? 'Today' : `${days}d ago`}</Badge>
  if (days <= 14) return <Badge tone="amber">{days}d ago</Badge>
  return <Badge tone="red">{days}d ago</Badge>
}

function Box({ title, icon, to, children, className }: { title: string; icon: React.ReactNode; to?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={'p-5 ' + (className ?? '')}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <span className="text-brand-600">{icon}</span> {title}
        </h2>
        {to && (
          <Link to={to} className="text-sm font-medium text-brand-600 hover:underline">
            See all →
          </Link>
        )}
      </div>
      {children}
    </Card>
  )
}

export default function Dashboard() {
  const { session, members, progress, incharge } = useStore()
  const [adding, setAdding] = useState(false)
  const me = session?.member
  const admin = !!session?.isAdmin
  const students = members.filter((m) => !m.isIncharge && m.active)
  const open = incharge.tasks.filter((t) => t.status !== 'done')
  const overdue = open.filter((t) => t.due && daysUntil(t.due) < 0)
  const myTasks = me ? open.filter((t) => t.assignees.includes(me.id)).sort(sortTasks) : []
  const important = incharge.announcements.filter((a) => a.important).sort((a, b) => b.date.localeCompare(a.date))
  const latestNews = incharge.announcements.filter((a) => !a.important).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2)
  const upcoming = incharge.events.filter((e) => (e.endDate || e.date) >= today()).sort((a, b) => Number(!!b.important) - Number(!!a.important) || a.date.localeCompare(b.date)).slice(0, 4)
  const updatedThisWeek = students.filter((m) => daysSince(lastUpdate(progress[m.id])?.date) <= 7).length
  const feed = students
    .flatMap((m) => (progress[m.id]?.updates ?? []).map((u) => ({ u, m })))
    .sort((a, b) => b.u.date.localeCompare(a.u.date) || b.u.createdAt.localeCompare(a.u.createdAt))
    .slice(0, 8)
  const first = me?.name.replace(/^Dr\.\s*/, '').split(' ')[0]

  return (
    <div className="space-y-6">
      {/* Important announcements always first */}
      {important.map((a) => (
        <div key={a.id} className="flex gap-4 rounded-2xl bg-amber-50 p-5 ring-2 ring-amber-400">
          <AlertTriangle className="mt-0.5 size-7 shrink-0 text-amber-600" />
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-wide text-amber-700 uppercase">Important · {fmtDate(a.date)}</div>
            <div className="mt-0.5 text-lg font-bold text-slate-900">{a.title}</div>
            <p className="mt-1 whitespace-pre-wrap text-slate-700">{a.body}</p>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{first ? `Welcome, ${first}` : 'Welcome'}</h1>
          <p className="text-slate-500">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {me && !me.isIncharge && (
            <button onClick={() => setAdding(true)} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white shadow hover:bg-brand-700">
              <Plus className="size-5" /> Add my update
            </button>
          )}
          {admin && (
            <>
              <Link to="/tasks" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                <ListTodo className="size-5 text-brand-600" /> Assign task
              </Link>
              <Link to="/announcements" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                <Megaphone className="size-5 text-brand-600" /> Announce
              </Link>
              <Link to="/calendar" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                <CalendarDays className="size-5 text-brand-600" /> Add event
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { l: me && !admin ? 'My open tasks' : 'Open tasks', v: me && !admin ? myTasks.length : open.length, to: '/tasks' },
          { l: 'Overdue tasks', v: overdue.length, to: '/tasks', red: overdue.length > 0 },
          { l: 'Updated this week', v: `${updatedThisWeek}/${students.length}`, to: '/team' },
          { l: 'Coming up', v: incharge.events.filter((e) => e.date >= today()).length, to: '/calendar' },
        ].map((s) => (
          <Link key={s.l} to={s.to}>
            <Card className={'p-5 transition hover:ring-brand-300 ' + (s.red ? 'bg-red-50 ring-red-200' : '')}>
              <div className="text-sm text-slate-500">{s.l}</div>
              <div className={'mt-1 text-3xl font-bold ' + (s.red ? 'text-red-600' : 'text-slate-900')}>{s.v}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Box title={me && !admin ? 'My tasks' : 'Tasks needing attention'} icon={<ListTodo className="size-5" />} to="/tasks" className="lg:col-span-2">
          {(me && !admin ? myTasks : [...open].sort(sortTasks)).length === 0 ? (
            <Empty icon={<ListTodo className="size-6" />} title="No open tasks" />
          ) : (
            <div className="-mx-5 -mb-5 divide-y divide-slate-100 border-t border-slate-100">
              {(me && !admin ? myTasks : [...open].sort(sortTasks)).slice(0, 5).map((t) => (
                <TaskRow key={t.id} t={t} />
              ))}
            </div>
          )}
        </Box>

        <Box title="Coming up" icon={<CalendarDays className="size-5" />} to="/calendar">
          {upcoming.length === 0 ? (
            <Empty icon={<CalendarDays className="size-6" />} title="Nothing scheduled" />
          ) : (
            <div className="space-y-3">
              {upcoming.map((e) => (
                <EventCard key={e.id} e={e} compact />
              ))}
            </div>
          )}
        </Box>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Box title="Team progress" icon={<Activity className="size-5" />} to="/team" className="lg:col-span-2">
          <div className="divide-y divide-slate-100">
            {students.map((m) => {
              const lu = lastUpdate(progress[m.id])
              const t = open.filter((x) => x.assignees.includes(m.id)).length
              return (
                <Link key={m.id} to={`/team/${m.id}`} className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-slate-50">
                  <Avatar member={m} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">{m.name}</div>
                    <div className="truncate text-sm text-slate-500">{lu ? `Latest: ${lu.title}` : m.role}</div>
                  </div>
                  {t > 0 && <span className="hidden text-sm text-slate-500 sm:inline">{t} task{t === 1 ? '' : 's'}</span>}
                  <div className="w-24 text-right">{freshness(daysSince(lu?.date))}</div>
                </Link>
              )
            })}
          </div>
        </Box>

        <div className="space-y-6">
          <Box title="Projects" icon={<FolderKanban className="size-5" />} to="/projects">
            <div className="grid grid-cols-2 gap-2">
              {PROJECT_SCOPES.map((s) => {
                const n = incharge.projects.filter((p) => p.scope === s && p.status !== 'completed').length
                return (
                  <Link key={s} to="/projects" className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 hover:bg-brand-50">
                    <span className="text-brand-600">{scopeIcon[s]}</span>
                    <span className="flex-1 text-sm text-slate-600">{s}</span>
                    <b className="text-slate-900">{n}</b>
                  </Link>
                )
              })}
            </div>
          </Box>
          {latestNews.length > 0 && (
            <Box title="Latest news" icon={<Megaphone className="size-5" />} to="/announcements">
              <div className="space-y-3">
                {latestNews.map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 p-3">
                    <div className="font-semibold text-slate-900">{a.title}</div>
                    <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{a.body}</p>
                    <p className="mt-1 text-xs text-slate-400">{fmtDate(a.date)}</p>
                  </div>
                ))}
              </div>
            </Box>
          )}
        </div>
      </div>

      <Box title="Recent work" icon={<Activity className="size-5" />}>
        {feed.length === 0 ? (
          <Empty icon={<Activity className="size-6" />} title="No updates yet" text="Updates members add appear here." />
        ) : (
          <ol className="relative space-y-5 border-l border-slate-200 pl-7">
            {feed.map(({ u, m }) => {
              const project = incharge.projects.find((p) => p.id === u.projectId)
              return (
                <li key={u.id} className="relative">
                  <div className="absolute top-0.5 -left-[44px]">
                    <Avatar member={m} size={30} />
                  </div>
                  <div className="text-sm">
                    <Link to={`/team/${m.id}`} className="font-semibold text-slate-900 hover:text-brand-600">
                      {m.name}
                    </Link>{' '}
                    <span className="text-slate-500">· {fmtDate(u.date)}</span> {project && <Badge tone="violet">{project.title}</Badge>}
                  </div>
                  <div className="mt-0.5 font-medium text-slate-800">{u.title}</div>
                  <p className="mt-0.5 line-clamp-2 text-slate-600">{u.body}</p>
                </li>
              )
            })}
          </ol>
        )}
      </Box>

      {adding && me && <UpdateForm memberId={me.id} initial={blankUpdate()} onClose={() => setAdding(false)} />}
    </div>
  )
}
