import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, AtSign, CheckCircle2, Circle, Clock, Flag, Github, Linkedin, Mail, NotebookPen, Plus, TriangleAlert } from 'lucide-react'
import { completion, fmtDate, shortName, today, uid, useStore } from '../lib/store'
import type { Milestone, MilestoneStatus, ProgressUpdate, ResearchProfile } from '../lib/types'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, OwnerActions, ProgressRing, Select, Textarea, WorkStatus, cx, useConfirm } from '../components/ui'
import UpdateForm, { blankUpdate } from '../components/UpdateForm'
import { TaskRow, sortTasks } from './Tasks'
import { AnnouncementCard, sortAnnouncements } from './Announcements'
import QuickMessage from '../components/QuickMessage'
import { usePresence } from '../lib/presence'
import { EventCard } from './CalendarPage'

type Tab = 'updates' | 'tasks' | 'milestones' | 'profile'

export default function MemberPage() {
  const { id = '' } = useParams()
  const { members, progress, canEdit, incharge, datasets, session, visibleTasks } = useStore()
  const m = members.find((x) => x.id === id)
  const [tab, setTab] = useState<Tab>('updates')
  const [tagging, setTagging] = useState(false)
  const { inLab } = usePresence()
  if (!m) return <Empty icon={<Circle />} title="Member not found" action={<Link to="/team" className="text-brand-600">Back to team</Link>} />

  const p = progress[id]
  const editable = canEdit(id)
  const isMe = session?.member?.id === id
  const tasks = visibleTasks.filter((t) => t.assignees.includes(id)).sort(sortTasks)
  const openTasks = tasks.filter((t) => t.status !== 'done')
  const myDatasets = datasets.datasets.filter((d) => d.ownerId === id)
  const myProjects = incharge.projects.filter((x) => x.team.includes(id))
  const myAch = incharge.achievements.filter((a) => a.members.includes(id))
  const myViz = incharge.visualizations.filter((v) => v.members.includes(id))

  const header = (
    <Card className="overflow-hidden">
      <div className="h-20 bg-gradient-to-r from-navy-900 via-brand-800 to-brand-600" />
      <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:flex-wrap sm:items-end sm:gap-5">
        <div className="-mt-12">
          <Avatar member={m} size={104} live={!!inLab[m.id]} />
        </div>
        <div className="min-w-0 flex-1 sm:pt-3">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {m.name} {isMe && <span className="align-middle text-sm font-medium text-brand-600">(you)</span>}
            {inLab[m.id] && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 align-middle text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">● In the lab now</span>}
          </h1>
          <p className="text-slate-500">
            {m.role}
            {m.title ? ` · ${m.title}` : ''}
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-500">
            {m.email && (
              <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                <Mail className="size-4" /> {m.email}
              </a>
            )}
            {m.linkedin && (
              <a href={m.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-brand-600">
                <Linkedin className="size-4" /> LinkedIn
              </a>
            )}
            {m.github && (
              <a href={m.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-brand-600">
                <Github className="size-4" /> GitHub
              </a>
            )}
          </div>
        </div>
        {!m.isIncharge && session?.isAdmin && (
          <Button icon={<AtSign className="size-4" />} onClick={() => setTagging(true)}>
            Tag {shortName(m.name)}
          </Button>
        )}
        {!m.isIncharge && (
          <div className="flex items-center justify-between gap-6 sm:justify-start">
            <Stat n={p?.updates.length ?? 0} l="updates" />
            <Stat n={openTasks.length} l="open tasks" />
            <Stat n={myProjects.length} l="projects" />
            {!!p?.milestones.length && <ProgressRing value={completion(p)} />}
          </div>
        )}
      </div>
      {tagging && <QuickMessage to={[m.id]} onClose={() => setTagging(false)} />}
      {!m.isIncharge && p?.profile.researchTitle && (
        <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-3">
          <span className="font-medium text-slate-500">Research: </span>
          <span className="text-slate-800">{p.profile.researchTitle}</span>
        </div>
      )}
    </Card>
  )

  // ---- Sir's page: his workspace ----
  if (m.isIncharge) {
    const upcoming = incharge.events.filter((e) => (e.endDate || e.date) >= today()).sort((a, b) => a.date.localeCompare(b.date))
    return (
      <div className="space-y-6">
        <Link to="/team" className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800">
          <ArrowLeft className="size-4" /> Team
        </Link>
        {header}
        <div className="grid gap-6 lg:grid-cols-2">
          <section>
            <SectionHead title="Announcements" to="/announcements" />
            <div className="space-y-3">
              {incharge.announcements.filter((a) => !a.to?.length).sort(sortAnnouncements).slice(0, 3).map((a) => (
                <AnnouncementCard key={a.id} a={a} />
              ))}
              {!incharge.announcements.some((a) => !a.to?.length) && <p className="text-slate-500">None yet.</p>}
            </div>
          </section>
          <section>
            <SectionHead title="Coming up" to="/calendar" />
            <div className="space-y-3">
              {upcoming.slice(0, 3).map((e) => (
                <EventCard key={e.id} e={e} compact />
              ))}
              {!upcoming.length && <p className="text-slate-500">Nothing scheduled.</p>}
            </div>
          </section>
        </div>
        <section>
          <SectionHead title={session?.isAdmin ? 'Open tasks for the team' : 'My open tasks'} to="/tasks" />
          <Card className="divide-y divide-slate-100">
            {visibleTasks.filter((t) => t.status !== 'done').sort(sortTasks).map((t) => <TaskRow key={t.id} t={t} />)}
            {!visibleTasks.some((t) => t.status !== 'done') && <p className="p-5 text-slate-500">No open tasks.</p>}
          </Card>
        </section>
      </div>
    )
  }

  const tabs: { k: Tab; label: string; n?: number }[] = [
    { k: 'updates', label: 'Work updates', n: p?.updates.length },
    { k: 'tasks', label: 'Tasks from Sir', n: openTasks.length },
    { k: 'milestones', label: 'Research milestones', n: p?.milestones.length },
    { k: 'profile', label: 'Research profile' },
  ]

  return (
    <div>
      <Link to="/team" className="mb-4 inline-flex items-center gap-1 text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Team
      </Link>
      {header}
      {!editable && session && <p className="mt-3 text-sm text-slate-500">Only {m.name.split(' ')[0]} and the admin can change this page.</p>}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={cx('-mb-px flex items-center gap-2 border-b-2 px-4 py-3 font-medium whitespace-nowrap', tab === t.k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800')}
          >
            {t.label}
            {!!t.n && <span className="rounded-full bg-slate-100 px-2 text-xs text-slate-600">{t.n}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'updates' && <Updates memberId={id} editable={editable} />}
        {tab === 'tasks' && (
          <Card className="divide-y divide-slate-100">
            {tasks.length === 0 ? (
              <div className="p-5">
                <Empty icon={<Flag className="size-6" />} title="No tasks assigned" />
              </div>
            ) : (
              tasks.map((t) => <TaskRow key={t.id} t={t} />)
            )}
          </Card>
        )}
        {tab === 'milestones' && <Milestones memberId={id} editable={editable} />}
        {tab === 'profile' && <Profile memberId={id} editable={editable} />}
      </div>

      {(myAch.length > 0 || myViz.length > 0) && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {myAch.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 font-semibold text-slate-900">🏆 Achievements</div>
              <ul className="space-y-2">
                {myAch.map((a) => (
                  <li key={a.id} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                    {a.title}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {myViz.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 font-semibold text-slate-900">🗺️ Visualizations</div>
              <div className="flex flex-wrap gap-2">
                {myViz.map((v) => (
                  <Link key={v.id} to="/achievements" className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm text-brand-800 ring-1 ring-brand-200 hover:ring-brand-400">
                    {v.title}
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
      {(myProjects.length > 0 || myDatasets.length > 0) && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {myProjects.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 font-semibold text-slate-900">Projects</div>
              <div className="flex flex-wrap gap-2">
                {myProjects.map((x) => (
                  <Link key={x.id} to="/projects" className="rounded-lg bg-violet-50 px-3 py-1.5 text-sm text-violet-800 ring-1 ring-violet-200 hover:ring-violet-400">
                    {x.title}
                  </Link>
                ))}
              </div>
            </Card>
          )}
          {myDatasets.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 font-semibold text-slate-900">Datasets shared</div>
              <div className="flex flex-wrap gap-2">
                {myDatasets.map((d) => (
                  <Link key={d.id} to={`/datasets?open=${d.id}`} className="rounded-lg bg-slate-50 px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300">
                    {d.name}
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

const Stat = ({ n, l }: { n: number; l: string }) => (
  <div className="text-center">
    <div className="text-2xl font-bold text-slate-900">{n}</div>
    <div className="text-xs text-slate-500">{l}</div>
  </div>
)
const SectionHead = ({ title, to }: { title: string; to: string }) => (
  <div className="mb-3 flex items-center justify-between">
    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
    <Link to={to} className="text-sm font-medium text-brand-600 hover:underline">
      Open →
    </Link>
  </div>
)

// ------------------------------------------------------------------
function Updates({ memberId, editable }: { memberId: string; editable: boolean }) {
  const { progress, saveProgress, incharge } = useStore()
  const confirm = useConfirm()
  const [edit, setEdit] = useState<ProgressUpdate | null>(null)
  const [show, setShow] = useState<'all' | 'in-progress' | 'completed'>('all')
  const all = progress[memberId]?.updates ?? []
  const counts = { all: all.length, 'in-progress': all.filter((u) => u.status === 'in-progress').length, completed: all.filter((u) => u.status === 'completed').length }
  const updates = all.filter((u) => show === 'all' || u.status === show).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  const remove = async (u: ProgressUpdate) => {
    if (!(await confirm(`Delete the update "${u.title}"?`))) return
    await saveProgress(memberId, (p) => ({ ...p, updates: p.updates.filter((x) => x.id !== u.id) }), `Delete update: ${u.title}`)
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {(['all', 'in-progress', 'completed'] as const).map((k) => (
            <button key={k} onClick={() => setShow(k)} className={cx('rounded-lg px-3 py-1.5 text-sm font-medium', show === k ? 'bg-brand-600 text-white' : 'text-slate-600')}>
              {k === 'all' ? 'All' : k === 'in-progress' ? 'In progress' : 'Completed'} ({counts[k]})
            </button>
          ))}
        </div>
        {editable && (
          <Button icon={<Plus className="size-4" />} onClick={() => setEdit(blankUpdate())}>
            Add update
          </Button>
        )}
      </div>
      {updates.length === 0 ? (
        <Empty icon={<NotebookPen className="size-6" />} title="No work updates yet" text="Add a short update whenever you work on something: what you did, what's next and anything blocking you." />
      ) : (
        <div className="space-y-4">
          {updates.map((u) => {
            const project = incharge.projects.find((x) => x.id === u.projectId)
            const task = incharge.tasks.find((x) => x.id === u.taskId)
            return (
              <Card key={u.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <WorkStatus u={u} />
                      <span className="font-medium text-brand-600">{fmtDate(u.date)}</span>
                      {project && <Badge tone="violet">{project.title}</Badge>}
                      {task && <Badge tone="amber">Task: {task.title}</Badge>}
                      {!!u.hours && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="size-3.5" /> {u.hours} h
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{u.title}</h3>
                  </div>
                  {editable && <OwnerActions small onEdit={() => setEdit(u)} onDelete={() => remove(u)} />}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-slate-700">{u.body}</p>
                {(u.nextSteps || u.blockers) && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {u.nextSteps && (
                      <div className="rounded-lg bg-brand-50/70 p-3 text-sm">
                        <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-brand-700">
                          <ArrowRight className="size-3.5" /> Next steps
                        </div>
                        <div className="whitespace-pre-wrap text-slate-700">{u.nextSteps}</div>
                      </div>
                    )}
                    {u.blockers && (
                      <div className="rounded-lg bg-amber-50 p-3 text-sm">
                        <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <TriangleAlert className="size-3.5" /> Problems / help needed
                        </div>
                        <div className="whitespace-pre-wrap text-slate-700">{u.blockers}</div>
                      </div>
                    )}
                  </div>
                )}
                {u.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {u.tags.map((t) => (
                      <Badge key={t} tone="blue">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
      {edit && <UpdateForm memberId={memberId} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

// ------------------------------------------------------------------
const msMeta: Record<MilestoneStatus, { label: string; icon: React.ReactNode; tone: 'slate' | 'blue' | 'green' }> = {
  'not-started': { label: 'Not started', icon: <Circle className="size-6 text-slate-300" />, tone: 'slate' },
  'in-progress': { label: 'In progress', icon: <Clock className="size-6 text-brand-500" />, tone: 'blue' },
  done: { label: 'Done', icon: <CheckCircle2 className="size-6 text-emerald-500" />, tone: 'green' },
}

function Milestones({ memberId, editable }: { memberId: string; editable: boolean }) {
  const { progress, saveProgress } = useStore()
  const confirm = useConfirm()
  const [edit, setEdit] = useState<Milestone | null>(null)
  const list = progress[memberId]?.milestones ?? []

  const cycle = (m: Milestone) => {
    const order: MilestoneStatus[] = ['not-started', 'in-progress', 'done']
    const next = order[(order.indexOf(m.status) + 1) % 3]
    saveProgress(memberId, (p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, status: next } : x)) }), `Milestone "${m.title}" → ${next}`)
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-slate-500">The big steps of your thesis or research. {editable && 'Click the circle to move one forward.'}</p>
        {editable && (
          <Button icon={<Plus className="size-4" />} onClick={() => setEdit({ id: uid(), title: '', status: 'not-started' })}>
            Add milestone
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <Empty icon={<Flag className="size-6" />} title="No milestones yet" text="For example: literature review, data collection, analysis, writing." />
      ) : (
        <ol className="space-y-2">
          {list.map((m, i) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-xl px-3 py-3 ring-1 ring-slate-100 hover:bg-slate-50">
              <button disabled={!editable} onClick={() => cycle(m)} title={msMeta[m.status].label} className="disabled:cursor-default">
                {msMeta[m.status].icon}
              </button>
              <span className="w-6 text-sm text-slate-400">{i + 1}.</span>
              <span className={cx('flex-1 font-medium', m.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{m.title}</span>
              {m.due && <span className="text-sm text-slate-500">Target {fmtDate(m.due)}</span>}
              <Badge tone={msMeta[m.status].tone}>{msMeta[m.status].label}</Badge>
              {editable && (
                <OwnerActions
                  small
                  onEdit={() => setEdit(m)}
                  onDelete={async () => (await confirm(`Delete the milestone "${m.title}"?`)) && saveProgress(memberId, (p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }), `Delete milestone: ${m.title}`)}
                />
              )}
            </li>
          ))}
        </ol>
      )}
      {edit && (
        <MilestoneForm
          initial={edit}
          onClose={() => setEdit(null)}
          onSave={async (m) => {
            const exists = list.some((x) => x.id === m.id)
            await saveProgress(memberId, (p) => ({ ...p, milestones: exists ? p.milestones.map((x) => (x.id === m.id ? m : x)) : [...p.milestones, m] }), `${exists ? 'Edit' : 'Add'} milestone: ${m.title}`)
            setEdit(null)
          }}
        />
      )}
    </Card>
  )
}

function MilestoneForm({ initial, onClose, onSave }: { initial: Milestone; onClose(): void; onSave(m: Milestone): Promise<void> }) {
  const [m, setM] = useState(initial)
  const [busy, setBusy] = useState(false)
  return (
    <Modal open onClose={onClose} title="Milestone">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          await onSave(m).catch(() => setBusy(false))
        }}
        className="space-y-4"
      >
        <Field label="Title">
          <Input required autoFocus value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Target date">
            <Input type="date" value={m.due ?? ''} onChange={(e) => setM({ ...m, due: e.target.value })} />
          </Field>
          <Field label="Status">
            <Select value={m.status} onChange={(e) => setM({ ...m, status: e.target.value as MilestoneStatus })}>
              <option value="not-started">Not started</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------
function Profile({ memberId, editable }: { memberId: string; editable: boolean }) {
  const { progress, saveProgress } = useStore()
  const [pr, setPr] = useState<ResearchProfile>(progress[memberId]?.profile ?? {})
  const [busy, setBusy] = useState(false)
  const set = (k: keyof ResearchProfile, v: string) => setPr((x) => ({ ...x, [k]: v }))

  if (!editable)
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-slate-900">{pr.researchTitle || 'Research title not added'}</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {(
            [
              ['Programme', pr.program],
              ['Research area', pr.researchArea],
              ['Start date', fmtDate(pr.startDate)],
              ['Expected completion', fmtDate(pr.expectedCompletion)],
            ] as const
          ).map(([l, v]) => (
            <div key={l}>
              <dt className="text-xs text-slate-500">{l}</dt>
              <dd className="font-medium text-slate-800">{v || '—'}</dd>
            </div>
          ))}
        </dl>
        {pr.summary && <p className="mt-5 whitespace-pre-wrap text-slate-700">{pr.summary}</p>}
      </Card>
    )

  return (
    <Card className="p-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          await saveProgress(memberId, (p) => ({ ...p, profile: pr }), 'Update research profile').catch(() => {})
          setBusy(false)
        }}
        className="space-y-4"
      >
        <Field label="Research / thesis title">
          <Input value={pr.researchTitle ?? ''} onChange={(e) => set('researchTitle', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Programme">
            <Input value={pr.program ?? ''} onChange={(e) => set('program', e.target.value)} placeholder="e.g. PhD Geography" />
          </Field>
          <Field label="Research area">
            <Input value={pr.researchArea ?? ''} onChange={(e) => set('researchArea', e.target.value)} placeholder="e.g. Hydrology, Urban climate" />
          </Field>
          <Field label="Start date">
            <Input type="date" value={pr.startDate ?? ''} onChange={(e) => set('startDate', e.target.value)} />
          </Field>
          <Field label="Expected completion">
            <Input type="date" value={pr.expectedCompletion ?? ''} onChange={(e) => set('expectedCompletion', e.target.value)} />
          </Field>
        </div>
        <Field label="Abstract / summary">
          <Textarea rows={6} value={pr.summary ?? ''} onChange={(e) => set('summary', e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" busy={busy}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  )
}
