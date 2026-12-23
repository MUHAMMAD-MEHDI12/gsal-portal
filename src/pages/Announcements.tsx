import { Replies } from '../components/Replies'
import { useState } from 'react'
import { AtSign, Bell, Check, Heart, Info, Megaphone, Plus, TriangleAlert } from 'lucide-react'
import { fmtDate, today, uid, useStore } from '../lib/store'
import type { Announcement, NoticeKind, Session } from '../lib/types'
import { Button, Empty, Field, Input, Modal, OwnerActions, PageHeader, Select, Textarea, cx, useConfirm } from '../components/ui'
import { MemberPicker, Names, useEditor } from '../components/people'
import QuickMessage, { DeliveryOptions } from '../components/QuickMessage'
import { useDeliver } from '../components/useDeliver'

/** A message tagged to specific members is shown only to them and to the admin. */
export const visibleTo = (a: Announcement, s: Session | null) => !a.to?.length || !!s?.isAdmin || (!!s?.member && a.to.includes(s.member.id))

/** "Got it" on a message: remembered in this browser */
export function useSeen(): [string[], (id: string) => void] {
  const key = 'gsal.seen'
  const [seen, setSeen] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]')
    } catch {
      return []
    }
  })
  const mark = (id: string) => {
    const next = [...seen, id]
    setSeen(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }
  return [seen, mark]
}

const KIND: Record<NoticeKind, { label: string; icon: React.ReactNode; box: string; chip: string }> = {
  info: { label: 'Note', icon: <Info className="size-4" />, box: 'bg-white ring-slate-200', chip: 'bg-slate-700' },
  reminder: { label: 'Reminder', icon: <Bell className="size-4" />, box: 'bg-amber-50 ring-amber-300', chip: 'bg-amber-500' },
  warning: { label: 'Warning', icon: <TriangleAlert className="size-4" />, box: 'bg-red-50 ring-2 ring-red-400', chip: 'bg-red-600' },
  appreciation: { label: 'Appreciation', icon: <Heart className="size-4" />, box: 'bg-emerald-50 ring-emerald-300', chip: 'bg-emerald-600' },
}

/** Card for any notice; tagged messages show who they're for */
export function NoticeCard({ a, onEdit, onDelete, onSeen }: { a: Announcement; onEdit?(): void; onDelete?(): void; onSeen?(): void }) {
  const k = KIND[a.kind ?? 'info']
  const tagged = !!a.to?.length
  const box = a.kind && a.kind !== 'info' ? k.box : a.important ? 'bg-amber-50 ring-2 ring-amber-400' : 'bg-white ring-slate-200'
  return (
    <div className={cx('rounded-2xl p-5 ring-1', box)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {(tagged || (a.kind && a.kind !== 'info')) && (
              <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-white uppercase', k.chip)}>
                {k.icon} {k.label}
              </span>
            )}
            {a.important && !tagged && <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white uppercase">Important</span>}
            {tagged && (
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <AtSign className="size-3.5" /> <Names ids={a.to!} />
              </span>
            )}
            <span>{fmtDate(a.date)}</span>
          </div>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{a.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {onSeen && (
            <button onClick={onSeen} className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              <Check className="size-4" /> Got it
            </button>
          )}
          {(onEdit || onDelete) && <OwnerActions small onEdit={onEdit} onDelete={onDelete} />}
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-slate-700">{a.body}</p>
      {tagged && <Replies kind="announcement" id={a.id} replies={a.replies} people={a.to!} />}
    </div>
  )
}
export const AnnouncementCard = NoticeCard

export const sortAnnouncements = (a: Announcement, b: Announcement) => Number(!!b.important) - Number(!!a.important) || b.date.localeCompare(a.date)

export default function Announcements() {
  const { incharge, saveIncharge, session } = useStore()
  const confirm = useConfirm()
  const ed = useEditor<Announcement & { notifyGh?: boolean; mail?: boolean }>()
  const { deliver } = useDeliver()
  const [tagging, setTagging] = useState(false)
  const [tab, setTab] = useState<'all' | 'messages'>('all')
  const admin = !!session?.isAdmin
  const visible = incharge.announcements.filter((a) => visibleTo(a, session))
  const list = visible.filter((a) => (tab === 'messages' ? a.to?.length : !a.to?.length)).sort(sortAnnouncements)
  const msgCount = visible.filter((a) => a.to?.length).length

  const save = (x: Announcement & { notifyGh?: boolean; mail?: boolean }) =>
    ed.run(async () => {
      const { notifyGh, mail, ...a } = x
      const isNew = !incharge.announcements.some((y) => y.id === a.id)
      if (isNew) {
        const n = await deliver({ notice: a }, { github: !!notifyGh, email: !!mail })
        if (notifyGh) a.issueNumber = n
      }
      await saveIncharge((f) => ({ ...f, announcements: isNew ? [a, ...f.announcements] : f.announcements.map((y) => (y.id === a.id ? a : y)) }), `Announcement: ${a.title}`)
    })

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="News for the whole lab, and messages where Sir tagged particular members."
        action={
          admin && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={<AtSign className="size-4" />} onClick={() => setTagging(true)}>
                Tag members
              </Button>
              <Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: uid(), title: '', body: '', date: today(), kind: 'info', createdBy: session?.login, notifyGh: true })}>
                Announce to everyone
              </Button>
            </div>
          )
        }
      />
      <div className="mb-5 inline-flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {(['all', 'messages'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('rounded-lg px-4 py-1.5 font-medium', tab === t ? 'bg-brand-600 text-white' : 'text-slate-600')}>
            {t === 'all' ? 'For everyone' : `${admin ? 'Tagged messages' : 'Messages to me'} (${msgCount})`}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty icon={<Megaphone className="size-6" />} title={tab === 'all' ? 'No announcements yet' : 'No messages'} />
      ) : (
        <div className="space-y-4">
          {list.map((a) => (
            <NoticeCard
              key={a.id}
              a={a}
              onEdit={admin ? () => ed.setItem(a) : undefined}
              onDelete={admin ? async () => (await confirm('Delete this message?')) && saveIncharge((f) => ({ ...f, announcements: f.announcements.filter((y) => y.id !== a.id) }), `Delete announcement: ${a.title}`) : undefined}
            />
          ))}
        </div>
      )}
      {tagging && <QuickMessage kind="warning" onClose={() => setTagging(false)} />}
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title={ed.item.to?.length ? 'Edit message' : 'Announcement'} wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
              <Field label="Title">
                <Input required autoFocus value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} />
              </Field>
              <Field label="Type">
                <Select value={ed.item.kind ?? 'info'} onChange={(e) => ed.setItem({ ...ed.item!, kind: e.target.value as NoticeKind })}>
                  {(Object.keys(KIND) as NoticeKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND[k].label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Message">
              <Textarea required rows={6} value={ed.item.body} onChange={(e) => ed.setItem({ ...ed.item!, body: e.target.value })} />
            </Field>
            <Field label="Tag members (optional)" hint="Leave empty to announce to everyone.">
              <MemberPicker value={ed.item.to ?? []} onChange={(v) => ed.setItem({ ...ed.item!, to: v })} />
            </Field>
            <label className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm">
              <input type="checkbox" checked={!!ed.item.important} onChange={(e) => ed.setItem({ ...ed.item!, important: e.target.checked })} />
              <span>
                <b>Mark as important.</b> It's shown highlighted at the top of the dashboard.
              </span>
            </label>
            {!incharge.announcements.some((y) => y.id === ed.item!.id) && (
              <DeliveryOptions who={ed.item.to?.length ? 'them' : 'everyone'} github={!!ed.item.notifyGh} setGithub={(v) => ed.setItem({ ...ed.item!, notifyGh: v })} email={!!ed.item.mail} setEmail={(v) => ed.setItem({ ...ed.item!, mail: v })} />
            )}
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
