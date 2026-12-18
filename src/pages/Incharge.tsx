import { useState } from 'react'
import { BookMarked, ExternalLink, FolderKanban, ListTodo, Megaphone, Pencil, Pin, Plus, Trash2, UserCog, Mail, Linkedin, Github } from 'lucide-react'
import { LAB } from '../lib/config'
import { fmtDate, today, uid, useStore } from '../lib/store'
import type { Announcement, LabProject, LabTask, Member, Publication } from '../lib/types'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, Select, Textarea, cx } from '../components/ui'

type Tab = 'announcements' | 'tasks' | 'projects' | 'publications' | 'roster'

export default function Incharge() {
  const { members, session, incharge } = useStore()
  const sir = members.find((m) => m.isIncharge)
  const admin = !!session?.isAdmin
  const [tab, setTab] = useState<Tab>('announcements')

  const tabs: { k: Tab; label: string; icon: React.ReactNode; n?: number; adminOnly?: boolean }[] = [
    { k: 'announcements', label: 'Announcements', icon: <Megaphone className="size-4" />, n: incharge.announcements.length },
    { k: 'tasks', label: 'Tasks & assignments', icon: <ListTodo className="size-4" />, n: incharge.tasks.filter((t) => t.status !== 'done').length },
    { k: 'projects', label: 'Projects', icon: <FolderKanban className="size-4" />, n: incharge.projects.length },
    { k: 'publications', label: 'Publications', icon: <BookMarked className="size-4" />, n: incharge.publications.length },
    { k: 'roster', label: 'Lab roster', icon: <UserCog className="size-4" />, adminOnly: true },
  ]

  return (
    <div>
      <Card className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-800 to-brand-800" />
        <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }} />
        <div className="relative flex flex-wrap items-center gap-6 p-6 text-white sm:p-8">
          <Avatar member={sir} size={112} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold tracking-[0.2em] text-brand-300 uppercase">Incharge's Desk</div>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{sir?.name ?? LAB.incharge}</h1>
            <p className="mt-1 text-slate-300">Lab Incharge, {LAB.name} ({LAB.short})</p>
            <p className="text-sm text-slate-400">{sir?.title}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-300">
              {sir?.email && (
                <a href={`mailto:${sir.email}`} className="inline-flex items-center gap-1 hover:text-white">
                  <Mail className="size-4" /> {sir.email}
                </a>
              )}
              {sir?.linkedin && (
                <a href={sir.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                  <Linkedin className="size-4" /> LinkedIn
                </a>
              )}
              {sir?.github && (
                <a href={sir.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                  <Github className="size-4" /> GitHub
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>
      {!admin && <p className="mt-3 text-xs text-slate-500">This section is managed by the Lab Incharge. You can view it and update the status of tasks assigned to you.</p>}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs
          .filter((t) => !t.adminOnly || admin)
          .map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              className={cx(
                '-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap',
                tab === t.k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800',
              )}
            >
              {t.icon}
              {t.label}
              {!!t.n && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{t.n}</span>}
            </button>
          ))}
      </div>
      <div className="mt-6">
        {tab === 'announcements' && <Announcements admin={admin} />}
        {tab === 'tasks' && <Tasks admin={admin} />}
        {tab === 'projects' && <Projects admin={admin} />}
        {tab === 'publications' && <Publications admin={admin} />}
        {tab === 'roster' && admin && <Roster />}
      </div>
    </div>
  )
}

const AdminBar = ({ label, onAdd }: { label: string; onAdd(): void }) => (
  <div className="mb-4 flex justify-end">
    <Button icon={<Plus className="size-4" />} onClick={onAdd}>
      {label}
    </Button>
  </div>
)

function RowActions({ onEdit, onDelete }: { onEdit(): void; onDelete(): void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button onClick={onEdit} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit">
        <Pencil className="size-4" />
      </button>
      <button onClick={onDelete} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
        <Trash2 className="size-4" />
      </button>
    </div>
  )
}

function MemberPicker({ value, onChange }: { value: string[]; onChange(v: string[]): void }) {
  const { members } = useStore()
  const list = members.filter((m) => !m.isIncharge && m.active)
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((m) => {
        const on = value.includes(m.id)
        return (
          <button
            type="button"
            key={m.id}
            onClick={() => onChange(on ? value.filter((x) => x !== m.id) : [...value, m.id])}
            className={cx('flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs ring-1 transition', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300')}
          >
            <Avatar member={m} size={20} />
            {m.name.split(' ').slice(0, 2).join(' ')}
          </button>
        )
      })}
    </div>
  )
}

function People({ ids }: { ids: string[] }) {
  const { members } = useStore()
  return (
    <div className="flex -space-x-2">
      {ids.map((id) => {
        const m = members.find((x) => x.id === id)
        return m ? (
          <span key={id} title={m.name}>
            <Avatar member={m} size={26} />
          </span>
        ) : null
      })}
    </div>
  )
}

/** Small generic editor modal hook */
function useEditor<T>() {
  const [item, setItem] = useState<T | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      setItem(null)
    } catch {
      /* toast shown */
    } finally {
      setBusy(false)
    }
  }
  return { item, setItem, busy, run }
}

// ---------------- Announcements ----------------
function Announcements({ admin }: { admin: boolean }) {
  const { incharge, saveIncharge } = useStore()
  const ed = useEditor<Announcement>()
  const list = [...incharge.announcements].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date))
  const save = (a: Announcement) =>
    ed.run(() => saveIncharge((f) => ({ ...f, announcements: f.announcements.some((x) => x.id === a.id) ? f.announcements.map((x) => (x.id === a.id ? a : x)) : [a, ...f.announcements] }), `Announcement: ${a.title}`))
  return (
    <div>
      {admin && <AdminBar label="New announcement" onAdd={() => ed.setItem({ id: uid(), title: '', body: '', date: today() })} />}
      {list.length === 0 ? (
        <Empty icon={<Megaphone className="size-5" />} title="No announcements yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((a) => (
            <Card key={a.id} className={cx('p-5', a.pinned && 'ring-brand-300')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    {a.pinned && (
                      <Badge tone="blue">
                        <Pin className="size-3" /> Pinned
                      </Badge>
                    )}
                    {fmtDate(a.date)}
                  </div>
                  <h3 className="mt-1 font-semibold text-slate-900">{a.title}</h3>
                </div>
                {admin && <RowActions onEdit={() => ed.setItem(a)} onDelete={() => confirm('Delete this announcement?') && saveIncharge((f) => ({ ...f, announcements: f.announcements.filter((x) => x.id !== a.id) }), `Delete announcement: ${a.title}`)} />}
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap text-slate-600">{a.body}</p>
            </Card>
          ))}
        </div>
      )}
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Announcement" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Title">
              <Input required value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} />
            </Field>
            <Field label="Message">
              <Textarea required rows={6} value={ed.item.body} onChange={(e) => ed.setItem({ ...ed.item!, body: e.target.value })} />
            </Field>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!ed.item.pinned} onChange={(e) => ed.setItem({ ...ed.item!, pinned: e.target.checked })} /> Pin to top of dashboard
              </label>
              <Button type="submit" busy={ed.busy}>
                Publish
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------------- Tasks ----------------
function Tasks({ admin }: { admin: boolean }) {
  const { incharge, saveIncharge, session } = useStore()
  const ed = useEditor<LabTask>()
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('open')
  const list = incharge.tasks
    .filter((t) => (filter === 'all' ? true : filter === 'done' ? t.status === 'done' : t.status !== 'done'))
    .sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))
  const save = (t: LabTask) => ed.run(() => saveIncharge((f) => ({ ...f, tasks: f.tasks.some((x) => x.id === t.id) ? f.tasks.map((x) => (x.id === t.id ? t : x)) : [t, ...f.tasks] }), `Task: ${t.title}`))
  const canStatus = (t: LabTask) => admin || (!!session?.member && t.assignees.includes(session.member.id))

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
          {(['open', 'done', 'all'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cx('rounded-md px-3 py-1 text-sm capitalize', filter === f ? 'bg-brand-600 text-white' : 'text-slate-600')}>
              {f}
            </button>
          ))}
        </div>
        {admin && (
          <Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: uid(), title: '', assignees: [], priority: 'normal', status: 'open', createdAt: today() })}>
            Assign task
          </Button>
        )}
      </div>
      <Card>
        {list.length === 0 ? (
          <div className="p-5">
            <Empty icon={<ListTodo className="size-5" />} title="No tasks here" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={cx('font-medium', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900')}>{t.title}</span>
                    {t.priority === 'high' && <Badge tone="red">High</Badge>}
                    {t.priority === 'low' && <Badge>Low</Badge>}
                  </div>
                  {t.details && <p className="mt-0.5 text-sm text-slate-500">{t.details}</p>}
                  <p className="mt-1 text-xs text-slate-400">Due {fmtDate(t.due)}</p>
                </div>
                <People ids={t.assignees} />
                <Select
                  className="w-36"
                  value={t.status}
                  disabled={!canStatus(t)}
                  onChange={(e) => {
                    const v = e.target.value as LabTask['status']
                    saveIncharge((f) => ({ ...f, tasks: f.tasks.map((x) => (x.id === t.id ? { ...x, status: v } : x)) }), `Task "${t.title}" → ${v}`)
                  }}
                >
                  <option value="open">Open</option>
                  <option value="in-progress">In progress</option>
                  <option value="done">Done</option>
                </Select>
                {admin && <RowActions onEdit={() => ed.setItem(t)} onDelete={() => confirm('Delete this task?') && saveIncharge((f) => ({ ...f, tasks: f.tasks.filter((x) => x.id !== t.id) }), `Delete task: ${t.title}`)} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Task" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Task">
              <Input required value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} />
            </Field>
            <Field label="Details">
              <Textarea rows={3} value={ed.item.details ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, details: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Due date">
                <Input type="date" value={ed.item.due ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, due: e.target.value })} />
              </Field>
              <Field label="Priority">
                <Select value={ed.item.priority} onChange={(e) => ed.setItem({ ...ed.item!, priority: e.target.value as LabTask['priority'] })}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </Select>
              </Field>
            </div>
            <Field label="Assign to">
              <MemberPicker value={ed.item.assignees} onChange={(v) => ed.setItem({ ...ed.item!, assignees: v })} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" busy={ed.busy}>
                Save task
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------------- Projects ----------------
const projTone = { planning: 'violet', active: 'blue', completed: 'green', 'on-hold': 'amber' } as const
function Projects({ admin }: { admin: boolean }) {
  const { incharge, saveIncharge } = useStore()
  const ed = useEditor<LabProject>()
  const save = (p: LabProject) => ed.run(() => saveIncharge((f) => ({ ...f, projects: f.projects.some((x) => x.id === p.id) ? f.projects.map((x) => (x.id === p.id ? p : x)) : [...f.projects, p] }), `Project: ${p.title}`))
  return (
    <div>
      {admin && <AdminBar label="New project" onAdd={() => ed.setItem({ id: uid(), title: '', status: 'planning', team: [] })} />}
      {incharge.projects.length === 0 ? (
        <Empty icon={<FolderKanban className="size-5" />} title="No projects yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {incharge.projects.map((p) => (
            <Card key={p.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Badge tone={projTone[p.status]}>{p.status}</Badge>
                {admin && <RowActions onEdit={() => ed.setItem(p)} onDelete={() => confirm('Delete this project?') && saveIncharge((f) => ({ ...f, projects: f.projects.filter((x) => x.id !== p.id) }), `Delete project: ${p.title}`)} />}
              </div>
              <h3 className="mt-2 font-semibold text-slate-900">{p.title}</h3>
              {p.description && <p className="mt-1 flex-1 text-sm text-slate-600">{p.description}</p>}
              {p.funding && <p className="mt-2 text-xs text-slate-500">Funding: {p.funding}</p>}
              <div className="mt-4 flex items-center justify-between">
                <People ids={p.team} />
                {p.link && (
                  <a href={p.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                    Open <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Project" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Title">
              <Input required value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} />
            </Field>
            <Field label="Description">
              <Textarea rows={3} value={ed.item.description ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, description: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status">
                <Select value={ed.item.status} onChange={(e) => ed.setItem({ ...ed.item!, status: e.target.value as LabProject['status'] })}>
                  <option value="planning">Planning</option>
                  <option value="active">Active</option>
                  <option value="on-hold">On hold</option>
                  <option value="completed">Completed</option>
                </Select>
              </Field>
              <Field label="Funding / sponsor">
                <Input value={ed.item.funding ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, funding: e.target.value })} />
              </Field>
            </div>
            <Field label="Link (repo, portal, report)">
              <Input type="url" value={ed.item.link ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, link: e.target.value })} placeholder="https://" />
            </Field>
            <Field label="Team">
              <MemberPicker value={ed.item.team} onChange={(v) => ed.setItem({ ...ed.item!, team: v })} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" busy={ed.busy}>
                Save project
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------------- Publications ----------------
const pubTone = { idea: 'slate', drafting: 'violet', submitted: 'amber', 'under-review': 'amber', accepted: 'blue', published: 'green' } as const
function Publications({ admin }: { admin: boolean }) {
  const { incharge, saveIncharge } = useStore()
  const ed = useEditor<Publication>()
  const save = (p: Publication) => ed.run(() => saveIncharge((f) => ({ ...f, publications: f.publications.some((x) => x.id === p.id) ? f.publications.map((x) => (x.id === p.id ? p : x)) : [p, ...f.publications] }), `Publication: ${p.citation.slice(0, 50)}`))
  const order = ['idea', 'drafting', 'submitted', 'under-review', 'accepted', 'published']
  const list = [...incharge.publications].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
  return (
    <div>
      {admin && <AdminBar label="Add publication" onAdd={() => ed.setItem({ id: uid(), citation: '', status: 'drafting', authors: [] })} />}
      <Card>
        {list.length === 0 ? (
          <div className="p-5">
            <Empty icon={<BookMarked className="size-5" />} title="No publications yet" text="Track the lab's papers from idea to published." />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((p) => (
              <li key={p.id} className="flex items-start gap-4 p-4">
                <Badge tone={pubTone[p.status]}>{p.status.replace('-', ' ')}</Badge>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="text-slate-800">{p.citation}</p>
                  <div className="mt-1.5 flex items-center gap-3">
                    {p.year && <span className="text-xs text-slate-500">{p.year}</span>}
                    {p.authors && p.authors.length > 0 && <People ids={p.authors} />}
                    {p.link && (
                      <a href={p.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600">
                        Link <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
                {admin && <RowActions onEdit={() => ed.setItem(p)} onDelete={() => confirm('Delete this publication?') && saveIncharge((f) => ({ ...f, publications: f.publications.filter((x) => x.id !== p.id) }), 'Delete publication')} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Publication" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Citation / working title">
              <Textarea required rows={3} value={ed.item.citation} onChange={(e) => ed.setItem({ ...ed.item!, citation: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Status">
                <Select value={ed.item.status} onChange={(e) => ed.setItem({ ...ed.item!, status: e.target.value as Publication['status'] })}>
                  {order.map((o) => (
                    <option key={o} value={o}>
                      {o.replace('-', ' ')}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Year">
                <Input value={ed.item.year ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, year: e.target.value })} />
              </Field>
              <Field label="DOI / link">
                <Input value={ed.item.link ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, link: e.target.value })} />
              </Field>
            </div>
            <Field label="Lab co-authors">
              <MemberPicker value={ed.item.authors ?? []} onChange={(v) => ed.setItem({ ...ed.item!, authors: v })} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" busy={ed.busy}>
                Save
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------------- Roster (admin) ----------------
function Roster() {
  const { members, saveMembers } = useStore()
  const ed = useEditor<Member>()
  const slug = (s: string) => s.toLowerCase().replace(/^dr\.?\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const save = (m: Member) => {
    const final = { ...m, id: m.id || slug(m.name) }
    return ed.run(() => saveMembers((f) => ({ ...f, members: f.members.some((x) => x.id === final.id) ? f.members.map((x) => (x.id === final.id ? final : x)) : [...f.members, final] }), `Roster: ${final.name}`))
  }
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Link each member to their GitHub username so they can sign in and edit their own section. To give someone access, also add them as a collaborator on the private data repository.
        </p>
        <Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: '', name: '', role: 'Graduate Research Assistant', githubUsername: '', active: true })}>
          Add member
        </Button>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Member</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">GitHub username</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar member={m} size={32} />
                    <span className="font-medium text-slate-900">{m.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{m.role}</td>
                <td className="px-4 py-3">{m.githubUsername ? <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{m.githubUsername}</code> : <Badge tone="amber">Not linked</Badge>}</td>
                <td className="px-4 py-3">{m.active ? <Badge tone="green">Active</Badge> : <Badge>Alumni</Badge>}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => ed.setItem(m)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit">
                    <Pencil className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title={ed.item.id ? 'Edit member' : 'Add member'} wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input required value={ed.item.name} onChange={(e) => ed.setItem({ ...ed.item!, name: e.target.value })} />
              </Field>
              <Field label="Role">
                <Input required value={ed.item.role} onChange={(e) => ed.setItem({ ...ed.item!, role: e.target.value })} />
              </Field>
              <Field label="GitHub username" hint="Exactly as on github.com">
                <Input value={ed.item.githubUsername ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, githubUsername: e.target.value.trim() })} />
              </Field>
              <Field label="Email">
                <Input type="email" value={ed.item.email ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, email: e.target.value })} />
              </Field>
              <Field label="Photo URL">
                <Input value={ed.item.photo ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, photo: e.target.value })} />
              </Field>
              <Field label="LinkedIn">
                <Input value={ed.item.linkedin ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, linkedin: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={ed.item.active} onChange={(e) => ed.setItem({ ...ed.item!, active: e.target.checked })} /> Active member (untick to move to alumni)
            </label>
            <div className="flex justify-end">
              <Button type="submit" busy={ed.busy}>
                Save
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
