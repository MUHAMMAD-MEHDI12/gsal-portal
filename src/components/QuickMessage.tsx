import { useState } from 'react'
import { Bell, CheckSquare, Heart, Info, TriangleAlert } from 'lucide-react'
import { notifyAnnouncement, notifyTask } from '../lib/notify'
import { today, uid, useStore } from '../lib/store'
import type { Announcement, LabTask, NoticeKind, Priority } from '../lib/types'
import { Button, Field, Input, Modal, Select, Textarea, cx } from './ui'
import { MemberPicker } from './people'

type Kind = 'task' | NoticeKind

const KINDS: { k: Kind; label: string; icon: React.ReactNode; on: string }[] = [
  { k: 'task', label: 'Task', icon: <CheckSquare className="size-4" />, on: 'bg-brand-600 text-white ring-brand-600' },
  { k: 'warning', label: 'Warning', icon: <TriangleAlert className="size-4" />, on: 'bg-red-600 text-white ring-red-600' },
  { k: 'reminder', label: 'Reminder', icon: <Bell className="size-4" />, on: 'bg-amber-500 text-white ring-amber-500' },
  { k: 'info', label: 'Note', icon: <Info className="size-4" />, on: 'bg-slate-700 text-white ring-slate-700' },
  { k: 'appreciation', label: 'Appreciation', icon: <Heart className="size-4" />, on: 'bg-emerald-600 text-white ring-emerald-600' },
]

/**
 * Sir's quick tool: tag one or more members and send a task, warning, reminder, note or appreciation.
 * The tagged members see it at the top of their dashboard and get a GitHub notification + email.
 */
export default function QuickMessage({ to = [], kind = 'task', onClose }: { to?: string[]; kind?: Kind; onClose(): void }) {
  const { saveIncharge, incharge, backend, members, session, notify } = useStore()
  const [k, setK] = useState<Kind>(kind)
  const [who, setWho] = useState<string[]>(to)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [due, setDue] = useState('')
  const [priority, setPriority] = useState<Priority>('normal')
  const [projectId, setProjectId] = useState('')
  const [important, setImportant] = useState(false)
  const [gh, setGh] = useState(true)
  const [busy, setBusy] = useState(false)
  const from = session?.member?.name ?? session?.login ?? 'Admin'
  const live = gh && backend && session?.mode === 'github'
  const ghFail = () => notify("Saved, but the GitHub notification failed. Your token needs 'Issues: Read and write' permission.", 'err')

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!who.length) return
    setBusy(true)
    try {
      if (k === 'task') {
        const t: LabTask = { id: uid(), title, details: body, assignees: who, due: due || undefined, priority, status: 'open', projectId: projectId || undefined, createdAt: today(), createdBy: session?.login }
        if (live) t.issueNumber = await notifyTask(backend!, t, members, from).catch(() => (ghFail(), undefined))
        await saveIncharge((f) => ({ ...f, tasks: [t, ...f.tasks] }), `Task: ${t.title}`)
      } else {
        const a: Announcement = { id: uid(), title, body, date: today(), kind: k, to: who, important: important || k === 'warning', createdBy: session?.login }
        if (live) a.issueNumber = await notifyAnnouncement(backend!, a, members, from).catch(() => (ghFail(), undefined))
        await saveIncharge((f) => ({ ...f, announcements: [a, ...f.announcements] }), `Message to ${who.length} member(s): ${a.title}`)
      }
      onClose()
    } catch {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Tag members" wide>
      <form onSubmit={send} className="space-y-5">
        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">What is it?</div>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((x) => (
              <button key={x.k} type="button" onClick={() => setK(x.k)} className={cx('inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-medium ring-1 transition', k === x.k ? x.on : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-400')}>
                {x.icon} {x.label}
              </button>
            ))}
          </div>
        </div>
        <Field label="Tag members">
          <MemberPicker value={who} onChange={setWho} />
        </Field>
        <Field label={k === 'task' ? 'Task' : 'Subject'}>
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={k === 'task' ? 'e.g. Prepare the study area map' : k === 'warning' ? 'e.g. Chapter 2 is overdue' : 'Short subject'} />
        </Field>
        <Field label={k === 'task' ? 'Details (optional)' : 'Message'}>
          <Textarea required={k !== 'task'} rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
        </Field>
        {k === 'task' ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Deadline">
              <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
            <Field label="Importance">
              <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                <option value="normal">Normal</option>
                <option value="high">High priority</option>
                <option value="urgent">🔥 Most important</option>
              </Select>
            </Field>
            <Field label="Project (optional)">
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">None</option>
                {incharge.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        ) : (
          k !== 'warning' && (
            <label className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm">
              <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
              <span>
                <b>Mark as important</b> (shown highlighted on their dashboard)
              </span>
            </label>
          )
        )}
        <label className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-sm">
          <input type="checkbox" checked={gh} onChange={(e) => setGh(e.target.checked)} />
          <span>
            <b>Notify them on GitHub</b> (notification + email)
          </span>
        </label>
        <div className="flex items-center justify-end gap-2">
          {!who.length && <span className="mr-auto text-sm text-slate-500">Tag at least one member.</span>}
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy} disabled={!who.length}>
            Send
          </Button>
        </div>
      </form>
    </Modal>
  )
}
