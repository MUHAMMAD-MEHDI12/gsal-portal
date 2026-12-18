import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Circle, Clock, Database, Flag, Linkedin, Mail, Pencil, Plus, Github, Trash2, TriangleAlert, ArrowRight, NotebookPen } from 'lucide-react'
import { completion, fmtDate, today, uid, useStore } from '../lib/store'
import type { Milestone, MilestoneStatus, ProgressUpdate, ResearchProfile } from '../lib/types'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, ProgressRing, Select, TagInput, Textarea, cx } from '../components/ui'

type Tab = 'updates' | 'milestones' | 'profile' | 'tasks'

export default function MemberPage() {
  const { id = '' } = useParams()
  const { members, progress, canEdit, incharge, datasets, saveIncharge, session } = useStore()
  const m = members.find((x) => x.id === id)
  const [tab, setTab] = useState<Tab>('updates')
  if (!m) return <Empty icon={<Circle />} title="Member not found" action={<Link to="/members" className="text-brand-600">Back to members</Link>} />

  const p = progress[id]
  const editable = canEdit(id)
  const c = completion(p)
  const tasks = incharge.tasks.filter((t) => t.assignees.includes(id))
  const myDatasets = datasets.datasets.filter((d) => d.ownerId === id)
  const totalHours = p?.updates.reduce((s, u) => s + (u.hours || 0), 0) ?? 0

  const tabs: { k: Tab; label: string; n?: number }[] = [
    { k: 'updates', label: 'Progress updates', n: p?.updates.length },
    { k: 'milestones', label: 'Milestones', n: p?.milestones.length },
    { k: 'profile', label: 'Research profile' },
    { k: 'tasks', label: 'Assigned tasks', n: tasks.filter((t) => t.status !== 'done').length },
  ]

  return (
    <div>
      <Link to="/members" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Lab members
      </Link>

      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-navy-900 via-brand-800 to-brand-600" />
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:flex-wrap sm:items-end sm:gap-5">
          <div className="-mt-12">
            <Avatar member={m} size={104} />
          </div>
          <div className="min-w-0 flex-1 sm:pt-3">
            <h1 className="text-2xl font-bold text-slate-900">{m.name}</h1>
            <p className="text-slate-500">
              {m.role}
              {m.title ? ` · ${m.title}` : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-500">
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
          <div className="flex items-center justify-between gap-6 sm:justify-start">
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">{p?.updates.length ?? 0}</div>
              <div className="text-xs text-slate-500">updates</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">{totalHours}</div>
              <div className="text-xs text-slate-500">hours logged</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">{myDatasets.length}</div>
              <div className="text-xs text-slate-500">datasets</div>
            </div>
            <ProgressRing value={c} />
          </div>
        </div>
        {p?.profile.researchTitle && (
          <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-3 text-sm">
            <span className="font-medium text-slate-500">Research: </span>
            <span className="text-slate-800">{p.profile.researchTitle}</span>
          </div>
        )}
      </Card>

      {!editable && session && (
        <p className="mt-3 text-xs text-slate-500">You're viewing this section. Only {m.name.split(' ')[0]} and the Lab Incharge can edit it.</p>
      )}

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={cx(
              '-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap',
              tab === t.k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800',
            )}
          >
            {t.label}
            {!!t.n && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{t.n}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'updates' && <Updates memberId={id} editable={editable} />}
        {tab === 'milestones' && <Milestones memberId={id} editable={editable} />}
        {tab === 'profile' && <Profile memberId={id} editable={editable} />}
        {tab === 'tasks' && (
          <Card className="p-5">
            {tasks.length === 0 ? (
              <Empty icon={<Flag className="size-5" />} title="No tasks assigned" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900">{t.title}</div>
                      {t.details && <div className="text-sm text-slate-500">{t.details}</div>}
                      <div className="mt-1 text-xs text-slate-400">Due {fmtDate(t.due)}</div>
                    </div>
                    {t.priority === 'high' && <Badge tone="red">High priority</Badge>}
                    <Select
                      value={t.status}
                      disabled={!editable}
                      className="w-36"
                      onChange={(e) => {
                        const v = e.target.value as typeof t.status
                        saveIncharge((f) => ({ ...f, tasks: f.tasks.map((x) => (x.id === t.id ? { ...x, status: v } : x)) }), `Task "${t.title}" → ${v}`)
                      }}
                    >
                      <option value="open">Open</option>
                      <option value="in-progress">In progress</option>
                      <option value="done">Done</option>
                    </Select>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>

      {myDatasets.length > 0 && (
        <Card className="mt-6 p-5">
          <div className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
            <Database className="size-4 text-brand-600" /> Datasets contributed
          </div>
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
  )
}

// ------------------------------------------------------------------
function Updates({ memberId, editable }: { memberId: string; editable: boolean }) {
  const { progress, saveProgress } = useStore()
  const [edit, setEdit] = useState<ProgressUpdate | null>(null)
  const updates = [...(progress[memberId]?.updates ?? [])].sort((a, b) => b.date.localeCompare(a.date))

  const blank = (): ProgressUpdate => ({ id: uid(), date: today(), title: '', body: '', nextSteps: '', blockers: '', hours: undefined, tags: [], createdAt: new Date().toISOString() })

  const remove = async (u: ProgressUpdate) => {
    if (!confirm(`Delete update "${u.title}"?`)) return
    await saveProgress(memberId, (p) => ({ ...p, updates: p.updates.filter((x) => x.id !== u.id) }), `Delete update: ${u.title}`)
  }

  return (
    <div>
      {editable && (
        <div className="mb-5 flex justify-end">
          <Button icon={<Plus className="size-4" />} onClick={() => setEdit(blank())}>
            New progress update
          </Button>
        </div>
      )}
      {updates.length === 0 ? (
        <Empty icon={<NotebookPen className="size-5" />} title="No progress updates yet" text="Post a short weekly update: what you did, what's next and anything blocking you." />
      ) : (
        <div className="space-y-4">
          {updates.map((u) => (
            <Card key={u.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-brand-600">{fmtDate(u.date)}</div>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900">{u.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  {!!u.hours && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="size-3.5" /> {u.hours} h
                    </span>
                  )}
                  {editable && (
                    <>
                      <button onClick={() => setEdit(u)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(u)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                        <Trash2 className="size-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap text-slate-700">{u.body}</p>
              {(u.nextSteps || u.blockers) && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {u.nextSteps && (
                    <div className="rounded-lg bg-brand-50/60 p-3 text-sm">
                      <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-brand-700">
                        <ArrowRight className="size-3.5" /> Next steps
                      </div>
                      <div className="whitespace-pre-wrap text-slate-700">{u.nextSteps}</div>
                    </div>
                  )}
                  {u.blockers && (
                    <div className="rounded-lg bg-amber-50 p-3 text-sm">
                      <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <TriangleAlert className="size-3.5" /> Blockers / help needed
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
          ))}
        </div>
      )}
      {edit && <UpdateForm memberId={memberId} initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function UpdateForm({ memberId, initial, onClose }: { memberId: string; initial: ProgressUpdate; onClose(): void }) {
  const { saveProgress, progress } = useStore()
  const [u, setU] = useState(initial)
  const [busy, setBusy] = useState(false)
  const isNew = !progress[memberId]?.updates.some((x) => x.id === initial.id)
  const set = <K extends keyof ProgressUpdate>(k: K, v: ProgressUpdate[K]) => setU((x) => ({ ...x, [k]: v }))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await saveProgress(
        memberId,
        (p) => ({ ...p, updates: isNew ? [u, ...p.updates] : p.updates.map((x) => (x.id === u.id ? u : x)) }),
        `${isNew ? 'Add' : 'Edit'} progress update: ${u.title}`,
      )
      onClose()
    } catch {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={isNew ? 'New progress update' : 'Edit update'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_160px_110px]">
          <Field label="Title">
            <Input required value={u.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Finished preprocessing Sentinel-2 scenes" />
          </Field>
          <Field label="Date">
            <Input type="date" required value={u.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Hours">
            <Input type="number" min={0} value={u.hours ?? ''} onChange={(e) => set('hours', e.target.value ? Number(e.target.value) : undefined)} />
          </Field>
        </div>
        <Field label="What did you work on?">
          <Textarea required rows={5} value={u.body} onChange={(e) => set('body', e.target.value)} placeholder="Key work done, results, figures shared…" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Next steps">
            <Textarea rows={3} value={u.nextSteps} onChange={(e) => set('nextSteps', e.target.value)} />
          </Field>
          <Field label="Blockers / help needed">
            <Textarea rows={3} value={u.blockers} onChange={(e) => set('blockers', e.target.value)} />
          </Field>
        </div>
        <Field label="Tags" hint="Press Enter after each tag (e.g. GEE, Sentinel-2, writing)">
          <TagInput value={u.tags} onChange={(v) => set('tags', v)} placeholder="Add tags" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {isNew ? 'Post update' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------
const msMeta: Record<MilestoneStatus, { label: string; icon: React.ReactNode; tone: 'slate' | 'blue' | 'green' }> = {
  'not-started': { label: 'Not started', icon: <Circle className="size-5 text-slate-300" />, tone: 'slate' },
  'in-progress': { label: 'In progress', icon: <Clock className="size-5 text-brand-500" />, tone: 'blue' },
  done: { label: 'Done', icon: <CheckCircle2 className="size-5 text-emerald-500" />, tone: 'green' },
}

function Milestones({ memberId, editable }: { memberId: string; editable: boolean }) {
  const { progress, saveProgress } = useStore()
  const [edit, setEdit] = useState<Milestone | null>(null)
  const list = progress[memberId]?.milestones ?? []

  const cycle = (m: Milestone) => {
    const order: MilestoneStatus[] = ['not-started', 'in-progress', 'done']
    const next = order[(order.indexOf(m.status) + 1) % 3]
    saveProgress(memberId, (p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, status: next } : x)) }), `Milestone "${m.title}" → ${next}`)
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">{editable ? 'Click the status icon to move a milestone forward.' : 'Research milestones and their status.'}</p>
        {editable && (
          <Button icon={<Plus className="size-4" />} onClick={() => setEdit({ id: uid(), title: '', status: 'not-started' })}>
            Add milestone
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <Empty icon={<Flag className="size-5" />} title="No milestones yet" text="Break the research into milestones (e.g. literature review, data collection, analysis, writing)." />
      ) : (
        <ol className="space-y-2">
          {list.map((m, i) => (
            <li key={m.id} className="flex items-center gap-3 rounded-xl px-3 py-3 ring-1 ring-slate-100 hover:bg-slate-50">
              <button disabled={!editable} onClick={() => cycle(m)} title={msMeta[m.status].label} className="disabled:cursor-default">
                {msMeta[m.status].icon}
              </button>
              <span className="w-6 text-xs text-slate-400">{i + 1}.</span>
              <span className={cx('flex-1 text-sm font-medium', m.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{m.title}</span>
              {m.due && <span className="hidden text-xs text-slate-500 sm:inline">Target {fmtDate(m.due)}</span>}
              <Badge tone={msMeta[m.status].tone}>{msMeta[m.status].label}</Badge>
              {editable && (
                <>
                  <button onClick={() => setEdit(m)} className="rounded-md p-1 text-slate-400 hover:text-slate-700" aria-label="Edit">
                    <Pencil className="size-4" />
                  </button>
                  <button
                    onClick={() => confirm(`Delete milestone "${m.title}"?`) && saveProgress(memberId, (p) => ({ ...p, milestones: p.milestones.filter((x) => x.id !== m.id) }), `Delete milestone: ${m.title}`)}
                    className="rounded-md p-1 text-slate-400 hover:text-red-600"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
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
          <Input required value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} />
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
  const rows: [keyof ResearchProfile, string][] = [
    ['program', 'Programme'],
    ['researchArea', 'Research area'],
    ['startDate', 'Start date'],
    ['expectedCompletion', 'Expected completion'],
  ]

  if (!editable)
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-slate-900">{pr.researchTitle || 'Research title not added'}</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {rows.map(([k, l]) => (
            <div key={k}>
              <dt className="text-xs text-slate-500">{l}</dt>
              <dd className="text-sm font-medium text-slate-800">{(k.includes('Date') || k === 'expectedCompletion' ? fmtDate(pr[k]) : pr[k]) || '—'}</dd>
            </div>
          ))}
        </dl>
        {pr.summary && <p className="mt-5 text-sm whitespace-pre-wrap text-slate-700">{pr.summary}</p>}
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
