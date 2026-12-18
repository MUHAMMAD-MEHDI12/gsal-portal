import { useState } from 'react'
import { today, uid, useStore } from '../lib/store'
import type { ProgressUpdate } from '../lib/types'
import { Button, Field, Input, Modal, Select, TagInput, Textarea } from './ui'

export const blankUpdate = (): ProgressUpdate => ({
  id: uid(),
  date: today(),
  title: '',
  body: '',
  nextSteps: '',
  blockers: '',
  tags: [],
  status: 'in-progress',
  createdAt: new Date().toISOString(),
})

/** Add or edit one work update. Used from the header button and from a member's page. */
export default function UpdateForm({ memberId, initial, onClose }: { memberId: string; initial: ProgressUpdate; onClose(): void }) {
  const { saveProgress, progress, incharge } = useStore()
  const [u, setU] = useState(initial)
  const [busy, setBusy] = useState(false)
  const isNew = !progress[memberId]?.updates.some((x) => x.id === initial.id)
  const set = <K extends keyof ProgressUpdate>(k: K, v: ProgressUpdate[K]) => setU((x) => ({ ...x, [k]: v }))
  const projects = incharge.projects.filter((p) => p.status !== 'completed' || p.id === u.projectId)
  const tasks = incharge.tasks.filter((t) => (t.assignees.includes(memberId) && t.status !== 'done') || t.id === u.taskId)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await saveProgress(
        memberId,
        (p) => ({ ...p, updates: isNew ? [u, ...p.updates] : p.updates.map((x) => (x.id === u.id ? u : x)) }),
        `${isNew ? 'Add' : 'Edit'} update: ${u.title}`,
      )
      onClose()
    } catch {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={isNew ? 'Add my work update' : 'Edit update'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
          <Field label="What did you work on? (short title)">
            <Input required autoFocus value={u.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Classified Sentinel-2 scenes for Faisalabad" />
          </Field>
          <Field label="Date">
            <Input type="date" required value={u.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project (optional)">
            <Select value={u.projectId ?? ''} onChange={(e) => set('projectId', e.target.value || undefined)}>
              <option value="">My own research / not a lab project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Task from Sir (optional)">
            <Select value={u.taskId ?? ''} onChange={(e) => set('taskId', e.target.value || undefined)}>
              <option value="">Not linked to a task</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status of this work">
            <Select value={u.status ?? 'in-progress'} onChange={(e) => setU((x) => ({ ...x, status: e.target.value as ProgressUpdate['status'], statusLabel: undefined }))}>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
          {u.status !== 'completed' && (
            <Field label="How far along? (optional)">
              <Select value={u.percent ?? ''} onChange={(e) => set('percent', e.target.value ? Number(e.target.value) : undefined)}>
                <option value="">Not set</option>
                {[10, 25, 50, 75, 90].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <Field label="Details (optional)">
          <Textarea rows={4} value={u.body} onChange={(e) => set('body', e.target.value)} placeholder="What you did, results, links to maps or files…" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Next steps (optional)">
            <Textarea rows={2} value={u.nextSteps} onChange={(e) => set('nextSteps', e.target.value)} />
          </Field>
          <Field label="Problems / help needed (optional)">
            <Textarea rows={2} value={u.blockers} onChange={(e) => set('blockers', e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <Field label="Tags (optional)" hint="Press Enter after each tag, e.g. GEE, Python, writing">
            <TagInput value={u.tags} onChange={(v) => set('tags', v)} placeholder="Add tags" />
          </Field>
          <Field label="Hours (optional)">
            <Input type="number" min={0} value={u.hours ?? ''} onChange={(e) => set('hours', e.target.value ? Number(e.target.value) : undefined)} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            {isNew ? 'Save update' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
