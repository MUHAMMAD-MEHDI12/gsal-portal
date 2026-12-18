import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckSquare, Heart, Info, TriangleAlert } from 'lucide-react'
import { today, uid, useStore } from '../lib/store'
import type { Announcement, LabTask, NoticeKind, Priority } from '../lib/types'
import { Button, Field, Input, Modal, Select, Textarea, cx } from './ui'
import { MemberPicker } from './people'
import { useDeliver } from './useDeliver'

type Kind = 'task' | NoticeKind

const KINDS: { k: Kind; label: string; icon: React.ReactNode; on: string }[] = [
  { k: 'task', label: 'Task', icon: <CheckSquare className="size-4" />, on: 'bg-brand-600 text-white ring-brand-600' },
  { k: 'warning', label: 'Warning', icon: <TriangleAlert className="size-4" />, on: 'bg-red-600 text-white ring-red-600' },
  { k: 'reminder', label: 'Reminder', icon: <Bell className="size-4" />, on: 'bg-amber-500 text-white ring-amber-500' },
  { k: 'info', label: 'Note', icon: <Info className="size-4" />, on: 'bg-slate-700 text-white ring-slate-700' },
  { k: 'appreciation', label: 'Appreciation', icon: <Heart className="size-4" />, on: 'bg-emerald-600 text-white ring-emerald-600' },
]

/** Delivery choices shared by every "send" form: dashboard always, GitHub and email optional */
export function DeliveryOptions({ github, setGithub, email, setEmail, who = 'them' }: { github: boolean; setGithub(v: boolean): void; email: boolean; setEmail(v: boolean): void; who?: string }) {
  const { emailReady } = useDeliver()
  const { session } = useStore()
  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="text-sm font-medium text-slate-700">Also send to {who}:</div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={email && emailReady} disabled={!emailReady} onChange={(e) => setEmail(e.target.checked)} />
        <span className={emailReady ? '' : 'text-slate-400'}>
          <b>Email</b> (sent automatically to their email address)
        </span>
      </label>
      {!emailReady && (
        <p className="pl-7 text-xs text-slate-500">
          Email isn't set up yet.{' '}
          {session?.canSetup && (
            <Link to="/manage" className="font-medium text-brand-600 hover:underline">
              Set it up in Manage members
            </Link>
          )}
        </p>
      )}
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={github} onChange={(e) => setGithub(e.target.checked)} />
        <span>
          <b>GitHub notification</b>
        </span>
      </label>
      <p className="pl-7 text-xs text-slate-500">Untick both to show it on the dashboard only.</p>
    </div>
  )
}

/**
 * Sir's quick tool: tag members and send a task, warning, reminder, note or appreciation.
 * Only the tagged members (and the admin) see it. Email and GitHub notification are optional.
 */
export default function QuickMessage({ to = [], kind = 'task', onClose }: { to?: string[]; kind?: Kind; onClose(): void }) {
  const { saveIncharge, incharge, session } = useStore()
  const { deliver } = useDeliver()
  const [k, setK] = useState<Kind>(kind)
  const [who, setWho] = useState<string[]>(to)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [due, setDue] = useState('')
  const [priority, setPriority] = useState<Priority>('normal')
  const [projectId, setProjectId] = useState('')
  const [important, setImportant] = useState(false)
  const [gh, setGh] = useState(true)
  const [mail, setMail] = useState(false)
  const [busy, setBusy] = useState(false)

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!who.length) return
    setBusy(true)
    try {
      if (k === 'task') {
        const t: LabTask = { id: uid(), title, details: body, assignees: who, due: due || undefined, priority, status: 'open', projectId: projectId || undefined, createdAt: today(), createdBy: session?.login }
        const n = await deliver({ task: t }, { github: gh, email: mail })
        if (gh) t.issueNumber = n
        await saveIncharge((f) => ({ ...f, tasks: [t, ...f.tasks] }), `Task: ${t.title}`)
      } else {
        const a: Announcement = { id: uid(), title, body, date: today(), kind: k, to: who, important: important || k === 'warning', createdBy: session?.login }
        const n = await deliver({ notice: a }, { github: gh, email: mail })
        if (gh) a.issueNumber = n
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
        <Field label="Tag members" hint="Only the members you tag (and the admin) will see this.">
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
        <DeliveryOptions github={gh} setGithub={setGh} email={mail} setEmail={setMail} />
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
