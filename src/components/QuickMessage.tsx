import { useState } from 'react'
import { Bell, CheckCircle2, CheckSquare, Heart, Info, Mail, TriangleAlert } from 'lucide-react'
import { PORTAL_NAME } from '../lib/config'
import { gmailUrl, mailtoUrl, type Draft } from '../lib/email'
import { notifyAnnouncement, notifyTask } from '../lib/notify'
import { fmtDate, shortName, today, uid, useStore } from '../lib/store'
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
  const [mail, setMail] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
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
      if (!mail) return onClose()
      // Saved. Now prepare the email; the sender opens it with one click (keeps pop-up blockers happy).
      const tagged = members.filter((m) => who.includes(m.id))
      const label = KINDS.find((x) => x.k === k)!.label
      const lines = [
        `Dear ${tagged.map((m) => shortName(m.name)).join(', ')},`,
        '',
        `${label}: ${title}`,
        body ? `\n${body}` : '',
        k === 'task' && due ? `\nDeadline: ${fmtDate(due)}` : '',
        k === 'task' && priority !== 'normal' ? `Importance: ${priority === 'urgent' ? 'Most important' : 'High priority'}` : '',
        '',
        `Please see it on the ${PORTAL_NAME}: ${location.origin}${location.pathname}`,
        '',
        'Regards,',
        from,
      ]
      setDraft({ to: tagged.map((m) => m.email).filter(Boolean) as string[], subject: `[GSAL] ${label}: ${title}`, body: lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n') })
      setBusy(false)
    } catch {
      setBusy(false)
    }
  }

  if (draft) {
    const missing = members.filter((m) => who.includes(m.id) && !m.email)
    return (
      <Modal open onClose={onClose} title="Saved. Now send the email">
        <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-900">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <span>It's on the dashboard{gh ? ' and sent to GitHub' : ''}. The email is written and addressed. Open it and press Send.</span>
        </div>
        <p className="mt-4 text-sm text-slate-600">
          <b>To:</b> {draft.to.join(', ') || '—'}
        </p>
        {missing.length > 0 && <p className="mt-1 text-sm text-amber-700">No email saved for {missing.map((m) => shortName(m.name)).join(', ')}. Add it in Manage members.</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={gmailUrl(draft)} target="_blank" rel="noreferrer" onClick={() => setTimeout(onClose, 300)} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700">
            <Mail className="size-5" /> Open in Gmail
          </a>
          <a href={mailtoUrl(draft)} onClick={() => setTimeout(onClose, 300)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
            <Mail className="size-5" /> Outlook / mail app
          </a>
          <Button variant="ghost" onClick={onClose}>
            Skip email
          </Button>
        </div>
      </Modal>
    )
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
            <b>Notify them on GitHub</b> (notification + email from GitHub)
          </span>
        </label>
        <label className="flex items-center gap-3 rounded-xl bg-red-50 p-3 text-sm">
          <input type="checkbox" checked={mail} onChange={(e) => setMail(e.target.checked)} />
          <span>
            <b>Also email them</b> (optional). After saving, Gmail opens with the email already written and addressed. You just press Send.
          </span>
        </label>
        <div className="flex items-center justify-end gap-2">
          {!who.length && <span className="mr-auto text-sm text-slate-500">Tag at least one member.</span>}
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy} disabled={!who.length}>
            {mail ? 'Save & write email' : 'Send'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
