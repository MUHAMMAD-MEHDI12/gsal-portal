import { Link } from 'react-router-dom'
import { Activity, CalendarClock, Database, Megaphone, Pin, Users, ListTodo } from 'lucide-react'
import { LAB } from '../lib/config'
import { completion, daysSince, fmtDate, lastUpdate, useStore } from '../lib/store'
import { Avatar, Badge, Card, Empty, ProgressBar, SectionTitle, Stat } from '../components/ui'

export function freshness(days: number) {
  if (days === Infinity) return <Badge>No updates yet</Badge>
  if (days <= 7) return <Badge tone="green">{days === 0 ? 'Today' : `${days}d ago`}</Badge>
  if (days <= 14) return <Badge tone="amber">{days}d ago</Badge>
  return <Badge tone="red">{days}d ago</Badge>
}

export default function Dashboard() {
  const { session, members, progress, incharge, datasets } = useStore()
  const students = members.filter((m) => !m.isIncharge && m.active)
  const updatedThisWeek = students.filter((m) => daysSince(lastUpdate(progress[m.id])?.date) <= 7).length
  const openTasks = incharge.tasks.filter((t) => t.status !== 'done')
  const avg = students.length ? Math.round(students.reduce((s, m) => s + completion(progress[m.id]), 0) / students.length) : 0

  const feed = students
    .flatMap((m) => (progress[m.id]?.updates ?? []).map((u) => ({ u, m })))
    .sort((a, b) => b.u.date.localeCompare(a.u.date))
    .slice(0, 8)

  const announcements = [...incharge.announcements].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date)).slice(0, 3)
  const myTasks = session?.member ? openTasks.filter((t) => t.assignees.includes(session.member!.id)) : []
  const name = session?.member?.name.replace(/^Dr\.\s*/, '').split(' ')[0]

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-8 text-white sm:px-10">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-24 -right-24 size-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-medium text-brand-300">
            {LAB.name} ({LAB.short}) · Est. {LAB.established}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{name ? `Welcome back, ${name}` : 'Welcome to the GSAL Portal'}</h1>
          <p className="mt-2 max-w-2xl text-slate-300">
            Lab Incharge: <span className="font-medium text-white">{LAB.incharge}</span> · {LAB.institute}
          </p>
          {session?.member && !session.member.isIncharge && (
            <Link to={`/members/${session.member.id}`} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-brand-50">
              Post this week's update →
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Active members" value={students.length} icon={<Users className="size-5" />} />
        <Stat label="Updated this week" value={`${updatedThisWeek}/${students.length}`} icon={<Activity className="size-5" />} sub="posted in last 7 days" />
        <Stat label="Avg. milestone progress" value={`${avg}%`} icon={<CalendarClock className="size-5" />} />
        <Stat label="Datasets" value={datasets.datasets.length} icon={<Database className="size-5" />} sub={`${openTasks.length} open lab tasks`} />
      </div>

      {myTasks.length > 0 && (
        <Card className="border-l-4 border-brand-500 p-5">
          <SectionTitle title="Assigned to you" subtitle="From the Incharge's Desk" />
          <ul className="divide-y divide-slate-100">
            {myTasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium text-slate-800">{t.title}</span>
                <span className="flex items-center gap-2">
                  {t.priority === 'high' && <Badge tone="red">High</Badge>}
                  <span className="text-slate-500">Due {fmtDate(t.due)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitle title="Progress at a glance" subtitle="Milestone completion and last update per member" action={<Link to="/members" className="text-sm font-medium text-brand-600 hover:underline">All members</Link>} />
          <div className="divide-y divide-slate-100">
            {students.map((m) => {
              const p = progress[m.id]
              const c = completion(p)
              const lu = lastUpdate(p)
              return (
                <Link key={m.id} to={`/members/${m.id}`} className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-slate-50">
                  <Avatar member={m} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">{m.name}</div>
                    <div className="truncate text-xs text-slate-500">{p?.profile.researchTitle || m.role}</div>
                  </div>
                  <div className="hidden w-40 sm:block">
                    <div className="mb-1 text-right text-xs font-medium text-slate-600">{c}%</div>
                    <ProgressBar value={c} />
                  </div>
                  <div className="w-24 text-right">{freshness(daysSince(lu?.date))}</div>
                </Link>
              )
            })}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle title="Announcements" action={<Link to="/incharge" className="text-sm font-medium text-brand-600 hover:underline">Desk</Link>} />
            {announcements.length === 0 ? (
              <Empty icon={<Megaphone className="size-5" />} title="No announcements" />
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      {a.pinned && <Pin className="size-3.5 text-brand-600" />}
                      {a.title}
                    </div>
                    <p className="mt-1 line-clamp-3 text-sm text-slate-600">{a.body}</p>
                    <p className="mt-1.5 text-xs text-slate-400">{fmtDate(a.date)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card className="p-5">
            <SectionTitle title="Open lab tasks" />
            {openTasks.length === 0 ? (
              <Empty icon={<ListTodo className="size-5" />} title="Nothing open" />
            ) : (
              <ul className="space-y-2 text-sm">
                {openTasks.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-2">
                    <span className="text-slate-700">{t.title}</span>
                    <span className="shrink-0 text-xs text-slate-400">{fmtDate(t.due)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <SectionTitle title="Recent activity" subtitle="Latest progress updates across the lab" />
        {feed.length === 0 ? (
          <Empty icon={<Activity className="size-5" />} title="No updates yet" text="When members post weekly progress it shows up here." />
        ) : (
          <ol className="relative space-y-5 border-l border-slate-200 pl-6">
            {feed.map(({ u, m }) => (
              <li key={u.id} className="relative">
                <div className="absolute top-0.5 -left-[38px]">
                  <Avatar member={m} size={28} />
                </div>
                <div className="text-sm">
                  <Link to={`/members/${m.id}`} className="font-semibold text-slate-900 hover:text-brand-600">
                    {m.name}
                  </Link>{' '}
                  <span className="text-slate-500">· {fmtDate(u.date)}</span>
                </div>
                <div className="mt-0.5 font-medium text-slate-800">{u.title}</div>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{u.body}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  )
}
