import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertTriangle, AtSign, CalendarDays, FolderKanban, HardDrive, ListTodo, Megaphone, Plus } from 'lucide-react'
import { LAB, PROJECT_SCOPES } from '../lib/config'
import { daysSince, daysUntil, fmtDate, lastUpdate, today, useStore } from '../lib/store'
import { Avatar, Badge, Card, Empty, WorkStatus } from '../components/ui'
import UpdateForm, { blankUpdate } from '../components/UpdateForm'
import { TaskRow, sortTasks } from './Tasks'
import { EventCard } from './CalendarPage'
import { scopeIcon } from './Projects'
import { NoticeCard, useSeen, visibleTo } from './Announcements'
import { ContourBg } from '../components/HeroArt'
import Globe from '../components/Globe'
import { AskBox } from '../components/AskBox'
import { LiveMeetingPill } from './Meetings'
import { InLabChip } from '../components/InLab'
import { usePresence } from '../lib/presence'
import QuickMessage from '../components/QuickMessage'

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

function useDash() {
  const { session, members, progress, incharge, visibleTasks } = useStore()
  const [seen, markSeen] = useSeen()
  const me = session?.member
  const admin = !!session?.isAdmin
  const students = members.filter((m) => !m.isIncharge && m.active)
  const open = visibleTasks.filter((t) => t.status !== 'done')
  const overdue = open.filter((t) => t.due && daysUntil(t.due) < 0)
  const myTasks = me ? open.filter((t) => t.assignees.includes(me.id)).sort(sortTasks) : []
  const notices = incharge.announcements.filter((a) => visibleTo(a, session))
  const forMe = me ? notices.filter((a) => a.to?.includes(me.id) && !seen.includes(a.id)).sort((a, b) => b.date.localeCompare(a.date)) : []
  const important = notices.filter((a) => a.important && !a.to?.length).sort((a, b) => b.date.localeCompare(a.date))
  const latestNews = notices.filter((a) => !a.important && !a.to?.length).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2)
  const drive = incharge.settings?.driveFolderUrl
  const upcoming = incharge.events.filter((e) => (e.endDate || e.date) >= today()).sort((a, b) => Number(!!b.important) - Number(!!a.important) || a.date.localeCompare(b.date)).slice(0, 4)
  const updatedThisWeek = students.filter((m) => daysSince(lastUpdate(progress[m.id])?.date) <= 7).length
  const feed = students
    .flatMap((m) => (progress[m.id]?.updates ?? []).map((u) => ({ u, m })))
    .sort((a, b) => b.u.date.localeCompare(a.u.date) || b.u.createdAt.localeCompare(a.u.createdAt))
    .slice(0, 8)

  return { session, members, progress, incharge, seen, markSeen, me, admin, students, open, overdue, myTasks, forMe, important, latestNews, drive, upcoming, updatedThisWeek, feed }
}

export default function Dashboard() {
  const { me, admin, open, overdue, students, updatedThisWeek, incharge, drive, forMe, important } = useDash()
  const [adding, setAdding] = useState(false)
  const [tagging, setTagging] = useState(false)
  return (
    <div>
      {/* Front banner */}
      <section className="relative flex min-h-[calc(100dvh-8rem)] items-start overflow-hidden rounded-3xl lg:min-h-[calc(100dvh-8rem)] lg:items-center bg-gradient-to-br from-navy-900 via-navy-800 to-brand-900 text-white shadow-lg">
        <ContourBg />
        <div className="relative grid w-full min-w-0 grid-cols-1 items-start gap-6 px-5 py-8 sm:px-12 sm:py-12 lg:px-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-8 lg:py-[3vh]">
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-wide text-brand-200 lg:text-[clamp(0.75rem,1.9vh,0.9rem)]">
              {LAB.name} ({LAB.short}) · {LAB.institute}
            </p>
            <h1 className="mt-3 text-[1.7rem] leading-tight font-extrabold sm:text-5xl lg:mt-[1.5vh] lg:text-[clamp(1.5rem,4.6vh,3.1rem)]">Research progress, tasks and deadlines of the lab, in one place</h1>
            <p className="mt-3 text-slate-300 lg:mt-[0.8vh]">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            {admin && (
              <div className="mt-5 lg:mt-[2.5vh]">
                <AskBox />
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-2 lg:mt-[2vh] lg:gap-1.5">
              {me && !me.isIncharge && (
                <button onClick={() => setAdding(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold lg:px-3 lg:py-1.5 lg:text-sm text-navy-900 shadow hover:bg-brand-50">
                  <Plus className="size-5" /> Add my update
                </button>
              )}
              {admin && (
                <>
                  <button onClick={() => setTagging(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold lg:px-3 lg:py-1.5 lg:text-sm text-navy-900 shadow hover:bg-brand-50">
                    <AtSign className="size-5" /> Tag members
                  </button>
                  <Link to="/announcements" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 font-semibold lg:px-3 lg:py-1.5 lg:text-sm text-white ring-1 ring-white/25 hover:bg-white/20">
                    <Megaphone className="size-5" /> Announce
                  </Link>
                  <Link to="/calendar" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 font-semibold lg:px-3 lg:py-1.5 lg:text-sm text-white ring-1 ring-white/25 hover:bg-white/20">
                    <CalendarDays className="size-5" /> Add event
                  </Link>
                </>
              )}
              {drive && (
                <a href={drive} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 font-semibold lg:px-3 lg:py-1.5 lg:text-sm text-white ring-1 ring-white/25 hover:bg-white/20">
                  <HardDrive className="size-5" /> Lab Google Drive
                </a>
              )}
            </div>
            {/* Key numbers, inside the banner */}
            <div className="mt-7 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4 lg:mt-[2.5vh]">
              {[
                { l: me && !admin ? 'My open tasks' : 'Open tasks', v: open.length, to: '/tasks' },
                { l: 'Overdue', v: overdue.length, to: '/tasks', red: overdue.length > 0 },
                { l: 'Updated this week', v: `${updatedThisWeek}/${students.length}`, to: '/team' },
                { l: 'Coming up', v: incharge.events.filter((e) => e.date >= today()).length, to: '/calendar' },
              ].map((x) => (
                <Link key={x.l} to={x.to} className={'rounded-xl px-3 py-2.5 lg:py-2 ring-1 backdrop-blur-sm transition hover:bg-white/15 ' + (x.red ? 'bg-red-500/25 ring-red-300/50' : 'bg-white/10 ring-white/15')}>
                  <div className="text-2xl leading-none font-bold lg:text-[clamp(1.2rem,3.4vh,1.5rem)]">{x.v}</div>
                  <div className="mt-1 text-xs whitespace-nowrap text-slate-300">{x.l}</div>
                </Link>
              ))}
            </div>
            {/* Lab presence and alerts as compact pills on one row, so the first screen stays clean */}
            <div className="mt-5 flex flex-wrap items-center gap-2 lg:mt-[2vh]">
              <LiveMeetingPill />
              <InLabChip />
              {forMe.length > 0 && (
                  <Link to="/overview" className="inline-flex items-center gap-2 rounded-full bg-red-500 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-red-600">
                    <AtSign className="size-4" /> {forMe.length} new message{forMe.length === 1 ? '' : 's'} for you from Sir
                  </Link>
                )}
                {important.slice(0, 1).map((a) => (
                  <Link key={a.id} to="/announcements" className="inline-flex max-w-full items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-navy-900 shadow hover:bg-amber-300">
                    <AlertTriangle className="size-4 shrink-0" /> <span className="truncate">Important: {a.title}</span>
                  </Link>
                ))}
            </div>
          </div>
          <Globe className="order-first mx-auto w-full max-w-[300px] self-center sm:max-w-[420px] lg:order-none lg:w-[min(44vh,30vw,560px)] lg:max-w-none" />
        </div>
      </section>
      {adding && me && <UpdateForm memberId={me.id} initial={blankUpdate()} onClose={() => setAdding(false)} />}
      {tagging && <QuickMessage onClose={() => setTagging(false)} />}
    </div>
  )
}

/** Everything below the banner lives on its own page */
export function Overview() {
  const { inLab } = usePresence()
  const { session, members, progress, incharge, markSeen, me, admin, students, open, myTasks, forMe, important, latestNews, upcoming, feed } = useDash()
  void session
  void members
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Overview</h1>
        <p className="mt-1 text-slate-500">Messages, tasks, coming events, team progress and recent work.</p>
      </div>
      {/* Messages where Sir tagged me */}
      {forMe.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <AtSign className="size-5 text-brand-600" /> For you
          </h2>
          <div className="space-y-3">
            {forMe.map((a) => (
              <NoticeCard key={a.id} a={a} onSeen={() => markSeen(a.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Important announcements for everyone */}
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
                  <Avatar member={m} size={42} live={!!inLab[m.id]} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-slate-900">
                      {m.name} {inLab[m.id] && <span className="ml-1 text-xs font-semibold text-emerald-600">● In the lab</span>}
                    </div>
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
                    <span className="text-slate-500">· {fmtDate(u.date)}</span> <WorkStatus u={u} /> {project && <Badge tone="violet">{project.title}</Badge>}
                  </div>
                  <div className="mt-0.5 font-medium text-slate-800">{u.title}</div>
                  <p className="mt-0.5 line-clamp-2 text-slate-600">{u.body}</p>
                </li>
              )
            })}
          </ol>
        )}
      </Box>

    </div>
  )
}
