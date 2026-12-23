import { Replies } from '../components/Replies'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CalendarClock, ListTodo, Plus } from 'lucide-react'
import { closeIssue, notifyTask } from '../lib/notify'
import { daysUntil, fmtDate, today, uid, useStore } from '../lib/store'
import type { LabTask, Priority } from '../lib/types'
import { Badge, Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, PriorityBadge, Select, Textarea, cx, useConfirm } from '../components/ui'
import { MemberPicker, Names, People, useEditor } from '../components/people'
import { DeliveryOptions } from '../components/QuickMessage'
import { useDeliver } from '../components/useDeliver'

export function DueLabel({ due, done }: { due?: string; done?: boolean }) {
  if (!due) return <span className="text-slate-400">No deadline</span>
  const n = daysUntil(due)
  const tone = done ? 'text-slate-400' : n < 0 ? 'font-semibold text-red-600' : n <= 3 ? 'font-semibold text-amber-600' : 'text-slate-600'
  const txt = done ? fmtDate(due) : n < 0 ? `Overdue by ${-n} day${n === -1 ? '' : 's'}` : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due ${fmtDate(due)} (${n} days)`
  return (
    <span className={cx('inline-flex items-center gap-1', tone)}>
      <CalendarClock className="size-4" /> {txt}
    </span>
  )
}

const order: Record<Priority, number> = { urgent: 0, high: 1, normal: 2 }
export const sortTasks = (a: LabTask, b: LabTask) => order[a.priority] - order[b.priority] || (a.due ?? '9999').localeCompare(b.due ?? '9999')

export function TaskRow({ t, onEdit, onDelete }: { t: LabTask; onEdit?(): void; onDelete?(): void }) {
  const { session, saveIncharge, incharge, backend } = useStore()
  const canStatus = !!session && (session.isAdmin || (!!session.member && t.assignees.includes(session.member.id)))
  const project = incharge.projects.find((p) => p.id === t.projectId)
  const setStatus = async (v: LabTask['status']) => {
    await saveIncharge((f) => ({ ...f, tasks: f.tasks.map((x) => (x.id === t.id ? { ...x, status: v } : x)) }), `Task "${t.title}" → ${v}`)
    if (backend && t.issueNumber && (v === 'done') !== (t.status === 'done')) closeIssue(backend, t.issueNumber, v !== 'done').catch(() => {})
  }
  return (
    <div className={cx('flex flex-wrap items-start gap-4 p-4 sm:p-5', t.priority === 'urgent' && t.status !== 'done' && 'border-l-4 border-red-500 bg-red-50/40')}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cx('text-lg font-semibold', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900')}>{t.title}</span>
          {t.status !== 'done' && <PriorityBadge p={t.priority} />}
          {project && <Badge tone="violet">{project.title}</Badge>}
        </div>
        {t.details && <p className="mt-1 whitespace-pre-wrap text-slate-600">{t.details}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <DueLabel due={t.due} done={t.status === 'done'} />
          <span className="text-slate-500">
            For: <Names ids={t.assignees} />
          </span>
          {t.issueNumber && (
            <span className="inline-flex items-center gap-1 text-slate-400" title="Members were notified on GitHub">
              <Bell className="size-3.5" /> GitHub #{t.issueNumber}
            </span>
          )}
        </div>
        <Replies kind="task" id={t.id} replies={t.replies} people={t.assignees} />
      </div>
      <People ids={t.assignees} />
      <div className="flex flex-col items-end gap-2">
        <Select className="w-40" value={t.status} disabled={!canStatus} onChange={(e) => setStatus(e.target.value as LabTask['status'])}>
          <option value="open">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done ✓</option>
        </Select>
        {(onEdit || onDelete) && <OwnerActions small onEdit={onEdit} onDelete={onDelete} />}
      </div>
    </div>
  )
}

export default function Tasks() {
  const { incharge, saveIncharge, session, members, backend, notify, visibleTasks } = useStore()
  const confirm = useConfirm()
  const ed = useEditor<LabTask & { notifyGh?: boolean; mail?: boolean }>()
  const { deliver } = useDeliver()
  const admin = !!session?.isAdmin
  const meId = session?.member?.id
  const [filter, setFilter] = useState<'mine' | 'open' | 'done'>(admin || !meId ? 'open' : 'mine')

  const list = visibleTasks
    .filter((t) => (filter === 'done' ? t.status === 'done' : t.status !== 'done'))
    .filter((t) => filter !== 'mine' || (meId && t.assignees.includes(meId)))
    .sort(sortTasks)

  const save = (t: LabTask & { notifyGh?: boolean; mail?: boolean }) =>
    ed.run(async () => {
      const { notifyGh, mail, ...task } = t
      const isNew = !incharge.tasks.some((x) => x.id === task.id)
      if (isNew) {
        const n = await deliver({ task }, { github: !!notifyGh, email: !!mail })
        if (notifyGh) task.issueNumber = n
      } else if (task.issueNumber && backend && session?.mode === 'github') {
        // keep the member's GitHub copy up to date
        notifyTask(backend, task, members, session.member?.name ?? session.login).catch(() => notify("Saved, but GitHub couldn't be updated.", 'err'))
      }
      await saveIncharge((f) => ({ ...f, tasks: isNew ? [task, ...f.tasks] : f.tasks.map((x) => (x.id === task.id ? task : x)) }), `Task: ${task.title}`)
    })

  const remove = async (t: LabTask) => {
    if (!(await confirm(`Delete the task "${t.title}"?`))) return
    await saveIncharge((f) => ({ ...f, tasks: f.tasks.filter((x) => x.id !== t.id) }), `Delete task: ${t.title}`)
    if (backend && t.issueNumber) closeIssue(backend, t.issueNumber).catch(() => {})
  }

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle={admin ? 'All tasks you have assigned. Most important and nearest deadlines come first.' : 'Tasks Sir assigned to you. Only you and Sir can see them.'}
        action={
          admin && (
            <Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: uid(), title: '', assignees: [], priority: 'normal', status: 'open', createdAt: today(), createdBy: session?.login, notifyGh: true })}>
              Assign a task
            </Button>
          )
        }
      />
      <div className="mb-4 inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {(admin ? (meId ? (['mine', 'open', 'done'] as const) : (['open', 'done'] as const)) : (['mine', 'done'] as const)).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cx('rounded-lg px-4 py-1.5 font-medium', filter === f ? 'bg-brand-600 text-white' : 'text-slate-600')}>
            {f === 'mine' ? 'My tasks' : f === 'open' ? 'All open' : 'Completed'}
          </button>
        ))}
      </div>
      <Card className="divide-y divide-slate-100 overflow-hidden">
        {list.length === 0 ? (
          <div className="p-5">
            <Empty icon={<ListTodo className="size-6" />} title={filter === 'mine' ? 'No open tasks for you' : 'No tasks here'} />
          </div>
        ) : (
          list.map((t) => <TaskRow key={t.id} t={t} onEdit={admin ? () => ed.setItem(t) : undefined} onDelete={admin ? () => remove(t) : undefined} />)
        )}
      </Card>

      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title={incharge.tasks.some((x) => x.id === ed.item!.id) ? 'Edit task' : 'Assign a task'} wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Task">
              <Input required autoFocus value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} placeholder="e.g. Submit the methodology chapter" />
            </Field>
            <Field label="Details (optional)">
              <Textarea rows={3} value={ed.item.details ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, details: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Deadline">
                <Input type="date" value={ed.item.due ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, due: e.target.value })} />
              </Field>
              <Field label="Importance">
                <Select value={ed.item.priority} onChange={(e) => ed.setItem({ ...ed.item!, priority: e.target.value as Priority })}>
                  <option value="normal">Normal</option>
                  <option value="high">High priority</option>
                  <option value="urgent">🔥 Most important</option>
                </Select>
              </Field>
              <Field label="Project (optional)">
                <Select value={ed.item.projectId ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, projectId: e.target.value || undefined })}>
                  <option value="">None</option>
                  {incharge.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Assign to">
              <MemberPicker value={ed.item.assignees} onChange={(v) => ed.setItem({ ...ed.item!, assignees: v })} />
            </Field>
            {!incharge.tasks.some((x) => x.id === ed.item!.id) && (
              <DeliveryOptions github={!!ed.item.notifyGh} setGithub={(v) => ed.setItem({ ...ed.item!, notifyGh: v })} email={!!ed.item.mail} setEmail={(v) => ed.setItem({ ...ed.item!, mail: v })} />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => ed.setItem(null)}>
                Cancel
              </Button>
              <Button type="submit" busy={ed.busy} disabled={!ed.item.assignees.length}>
                Save task
              </Button>
            </div>
            {!ed.item.assignees.length && <p className="text-right text-xs text-slate-500">Choose at least one member.</p>}
          </form>
        </Modal>
      )}
      <p className="mt-6 text-sm text-slate-500">
        Members can change the status of their own tasks. Write what you did each day under <Link to="/attendance" className="text-brand-600">Attendance → Daily progress</Link>.
      </p>
    </div>
  )
}
