import { Megaphone, Plus } from 'lucide-react'
import { notifyAnnouncement } from '../lib/notify'
import { fmtDate, today, uid, useStore } from '../lib/store'
import type { Announcement } from '../lib/types'
import { Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, Textarea, cx, useConfirm } from '../components/ui'
import { useEditor } from '../components/people'

export function AnnouncementCard({ a, onEdit, onDelete }: { a: Announcement; onEdit?(): void; onDelete?(): void }) {
  return (
    <Card className={cx('p-5', a.important && 'bg-amber-50 ring-2 ring-amber-400')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {a.important && <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white uppercase">Important</span>}
            {fmtDate(a.date)}
          </div>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{a.title}</h3>
        </div>
        {(onEdit || onDelete) && <OwnerActions small onEdit={onEdit} onDelete={onDelete} />}
      </div>
      <p className="mt-2 whitespace-pre-wrap text-slate-700">{a.body}</p>
    </Card>
  )
}

export const sortAnnouncements = (a: Announcement, b: Announcement) => Number(!!b.important) - Number(!!a.important) || b.date.localeCompare(a.date)

export default function Announcements() {
  const { incharge, saveIncharge, session, backend, members, notify } = useStore()
  const confirm = useConfirm()
  const ed = useEditor<Announcement & { notifyGh?: boolean }>()
  const admin = !!session?.isAdmin
  const list = [...incharge.announcements].sort(sortAnnouncements)

  const save = (x: Announcement & { notifyGh?: boolean }) =>
    ed.run(async () => {
      const { notifyGh, ...a } = x
      if (notifyGh && backend && session?.mode === 'github') {
        try {
          a.issueNumber = await notifyAnnouncement(backend, a, members, session.member?.name ?? session.login)
        } catch {
          notify("Saved, but the GitHub notification failed. Your token needs 'Issues: Read and write' permission.", 'err')
        }
      }
      await saveIncharge((f) => ({ ...f, announcements: f.announcements.some((y) => y.id === a.id) ? f.announcements.map((y) => (y.id === a.id ? a : y)) : [a, ...f.announcements] }), `Announcement: ${a.title}`)
    })

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="News and instructions from Sir. Important ones stay at the top of the dashboard."
        action={admin && <Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: uid(), title: '', body: '', date: today(), createdBy: session?.login, notifyGh: true })}>New announcement</Button>}
      />
      {list.length === 0 ? (
        <Empty icon={<Megaphone className="size-6" />} title="No announcements yet" />
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <AnnouncementCard
              key={a.id}
              a={a}
              onEdit={admin ? () => ed.setItem(a) : undefined}
              onDelete={admin ? async () => (await confirm('Delete this announcement?')) && saveIncharge((f) => ({ ...f, announcements: f.announcements.filter((y) => y.id !== a.id) }), `Delete announcement: ${a.title}`) : undefined}
            />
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
              <Input required autoFocus value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} />
            </Field>
            <Field label="Message">
              <Textarea required rows={6} value={ed.item.body} onChange={(e) => ed.setItem({ ...ed.item!, body: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm">
              <input type="checkbox" checked={!!ed.item.important} onChange={(e) => ed.setItem({ ...ed.item!, important: e.target.checked })} />
              <span>
                <b>Mark as important.</b> It's shown highlighted at the top of everyone's dashboard.
              </span>
            </label>
            <label className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-sm">
              <input type="checkbox" checked={!!ed.item.notifyGh} onChange={(e) => ed.setItem({ ...ed.item!, notifyGh: e.target.checked })} />
              <span>
                <b>Notify everyone on GitHub</b> (notification + email)
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => ed.setItem(null)}>
                Cancel
              </Button>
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
