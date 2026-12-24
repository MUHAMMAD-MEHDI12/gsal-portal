import { PhotoField } from '../components/Photos'
import { MapBg } from '../components/MapBg'
import { useMemo, useState } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Download, ExternalLink, ListTodo, MapPin, Plus, Star } from 'lucide-react'
import { EVENT_TYPES } from '../lib/config'
import { downloadIcs, googleCalendarUrl } from '../lib/calendar'
import { notifyEvent } from '../lib/notify'
import { daysUntil, fmtDate, today, uid, useCanManage, useStore } from '../lib/store'
import type { EventType, LabEvent } from '../lib/types'
import { Badge, Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, Select, Textarea, cx, useConfirm } from '../components/ui'
import { MemberPicker, Names, useEditor } from '../components/people'

export const typeTone: Record<EventType, 'blue' | 'violet' | 'green' | 'amber' | 'red' | 'slate'> = {
  Meeting: 'blue',
  Conference: 'violet',
  Workshop: 'green',
  Seminar: 'green',
  Visit: 'violet',
  Deadline: 'red',
  'Field work': 'amber',
  Other: 'slate',
}

export function EventCard({ e, onEdit, onDelete, compact }: { e: LabEvent; onEdit?(): void; onDelete?(): void; compact?: boolean }) {
  const n = daysUntil(e.date)
  const d = new Date(e.date + 'T00:00:00')
  return (
    <div className={cx('flex gap-4 rounded-2xl p-4 ring-1', e.important ? 'bg-amber-50 ring-amber-300' : 'bg-white ring-slate-200')}>
      <div className={cx('flex w-16 shrink-0 flex-col items-center justify-center rounded-xl py-2 text-center', e.important ? 'bg-amber-500 text-white' : 'bg-brand-50 text-brand-700')}>
        <div className="text-xs font-semibold uppercase">{d.toLocaleDateString('en-GB', { month: 'short' })}</div>
        <div className="text-2xl leading-none font-bold">{d.getDate()}</div>
        <div className="text-xs">{d.toLocaleDateString('en-GB', { weekday: 'short' })}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={typeTone[e.type]}>{e.type}</Badge>
          {e.important && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 uppercase">
              <Star className="size-3.5 fill-amber-500 text-amber-500" /> Important
            </span>
          )}
          {n >= 0 && n <= 7 && <span className="text-xs font-semibold text-brand-700">{n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`}</span>}
        </div>
        <div className="mt-1 font-semibold text-slate-900">{e.title}</div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          {e.time && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {e.time}
              {e.endDate && e.endDate !== e.date ? ` · until ${fmtDate(e.endDate)}` : ''}
            </span>
          )}
          {e.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {e.location}
            </span>
          )}
          {!compact && (
            <span>
              For: <Names ids={e.attendees} />
            </span>
          )}
        </div>
        {!compact && e.details && <p className="mt-2 text-sm whitespace-pre-wrap text-slate-600">{e.details}</p>}
        {!compact && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a href={googleCalendarUrl(e)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              <CalendarPlus className="size-4 text-brand-600" /> Add to Google Calendar
            </a>
            <button onClick={() => downloadIcs(e)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
              <Download className="size-4 text-brand-600" /> Outlook / Apple (.ics)
            </button>
            {e.link && (
              <a href={e.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                Link <ExternalLink className="size-3.5" />
              </a>
            )}
            <div className="ml-auto">{(onEdit || onDelete) && <OwnerActions small onEdit={onEdit} onDelete={onDelete} />}</div>
          </div>
        )}
      </div>
    </div>
  )
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function CalendarPage() {
  const { incharge, saveIncharge, session, backend, members, notify, visibleTasks } = useStore()
  const canManage = useCanManage()
  const confirm = useConfirm()
  const ed = useEditor<LabEvent & { notifyGh?: boolean }>()
  const [month, setMonth] = useState(() => {
    const t = new Date()
    return new Date(t.getFullYear(), t.getMonth(), 1)
  })
  const [picked, setPicked] = useState<string | null>(null)

  const events = incharge.events
  const deadlines = visibleTasks.filter((t) => t.due && t.status !== 'done')

  const days = useMemo(() => {
    const start = new Date(month)
    start.setDate(1 - ((start.getDay() + 6) % 7)) // week starts Monday
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [month])

  const onDay = (s: string) => events.filter((e) => e.date === s || (e.endDate && e.date <= s && s <= e.endDate))
  const upcoming = [...events].filter((e) => (e.endDate || e.date) >= today()).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''))
  const past = [...events].filter((e) => (e.endDate || e.date) < today()).sort((a, b) => b.date.localeCompare(a.date))
  const shown = picked ? onDay(picked) : upcoming

  const save = (x: LabEvent & { notifyGh?: boolean }) =>
    ed.run(async () => {
      const { notifyGh, ...ev } = x
      if (notifyGh && backend && session?.mode === 'github') {
        try {
          ev.issueNumber = await notifyEvent(backend, ev, members, session.member?.name ?? session.login)
        } catch {
          notify("Saved, but the GitHub notification failed. Your token needs 'Issues: Read and write' permission.", 'err')
        }
      }
      await saveIncharge((f) => ({ ...f, events: f.events.some((y) => y.id === ev.id) ? f.events.map((y) => (y.id === ev.id ? ev : y)) : [...f.events, ev] }), `Calendar: ${ev.title}`)
    })
  const remove = async (e: LabEvent) => (await confirm(`Delete "${e.title}" from the calendar?`)) && saveIncharge((f) => ({ ...f, events: f.events.filter((y) => y.id !== e.id) }), `Delete event: ${e.title}`)
  const blank = (date = today()): LabEvent & { notifyGh?: boolean } => ({ id: uid(), title: '', type: 'Meeting', date, attendees: [], createdBy: session?.member?.id ?? session?.login, notifyGh: !!session?.isAdmin })

  return (
    <div>
      <PageHeader
        title="Lab Calendar"
        subtitle="Meetings, conferences, workshops and deadlines. Add any of them to your own phone calendar to get reminders."
        action={<Button icon={<Plus className="size-4" />} onClick={() => ed.setItem(blank(picked ?? today()))}>Add to calendar</Button>}
      />
      <div className="grid gap-6 2xl:grid-cols-[1.15fr_1fr] [&>*]:min-w-0">
        <Card className="relative overflow-hidden p-4 sm:p-5">
          <MapBg />
          <div className="relative">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Previous month">
              <ChevronLeft className="size-5" />
            </button>
            <div className="text-lg font-bold text-slate-900">{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Next month">
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-sm font-bold text-slate-700">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const s = ymd(d)
              const evs = onDay(s)
              const dl = deadlines.filter((t) => t.due === s)
              const inMonth = d.getMonth() === month.getMonth()
              return (
                <button
                  key={s}
                  onClick={() => setPicked(picked === s ? null : s)}
                  className={cx(
                    'flex min-h-16 flex-col items-stretch rounded-lg p-1 text-left text-xs ring-1 transition sm:min-h-20',
                    inMonth ? 'bg-white/80 ring-slate-200/80 hover:bg-white/95' : 'bg-white/35 text-slate-400 ring-transparent',
                    s === today() && 'ring-2 ring-brand-500',
                    picked === s && 'bg-brand-50/90 ring-2 ring-brand-600',
                  )}
                >
                  <span className={cx('mb-1 grid size-7 place-items-center rounded-full text-base leading-none font-bold sm:size-8 sm:text-lg', inMonth ? 'text-slate-900' : 'text-slate-400', s === today() && 'bg-brand-600 text-white')}>{d.getDate()}</span>
                  {evs.slice(0, 2).map((e) => (
                    <span key={e.id} className={cx('truncate rounded px-1 py-0.5 font-medium', e.important ? 'bg-amber-500 text-white' : 'bg-brand-100 text-brand-800')}>
                      {e.title}
                    </span>
                  ))}
                  {dl.length > 0 && <span className="mt-0.5 truncate rounded bg-red-100 px-1 py-0.5 font-medium text-red-700">⏰ {dl.length} task due</span>}
                  {evs.length > 2 && <span className="text-slate-500">+{evs.length - 2} more</span>}
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-amber-500" /> Important</span>
            <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-brand-100" /> Event</span>
            <span className="flex items-center gap-1.5"><i className="size-3 rounded bg-red-100" /> Task deadline</span>
          </div>
          </div>
        </Card>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">{picked ? fmtDate(picked) : 'Coming up'}</h2>
            {picked && (
              <button onClick={() => setPicked(null)} className="text-sm font-medium text-brand-600">
                Show all upcoming
              </button>
            )}
          </div>
          <div className="space-y-3">
            {picked &&
              deadlines
                .filter((t) => t.due === picked)
                .map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm ring-1 ring-red-200">
                    <ListTodo className="size-5 text-red-600" />
                    <span>
                      <b>Task deadline:</b> {t.title}
                    </span>
                  </div>
                ))}
            {shown.length === 0 ? (
              <Empty icon={<CalendarPlus className="size-6" />} title={picked ? 'Nothing on this day' : 'Nothing coming up'} action={<Button variant="secondary" onClick={() => ed.setItem(blank(picked ?? today()))}>Add something</Button>} />
            ) : (
              shown.map((e) => <EventCard key={e.id} e={e} onEdit={canManage(e.createdBy) ? () => ed.setItem(e) : undefined} onDelete={canManage(e.createdBy) ? () => remove(e) : undefined} />)
            )}
          </div>
          {!picked && past.length > 0 && (
            <details className="mt-6">
              <summary className="cursor-pointer text-sm font-medium text-slate-500">Past events ({past.length})</summary>
              <div className="mt-3 space-y-3 opacity-80">
                {past.map((e) => (
                  <EventCard key={e.id} e={e} onEdit={canManage(e.createdBy) ? () => ed.setItem(e) : undefined} onDelete={canManage(e.createdBy) ? () => remove(e) : undefined} />
                ))}
              </div>
            </details>
          )}
        </div>
      </div>

      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Calendar entry" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
              <Field label="Title">
                <Input required autoFocus value={ed.item.title} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} placeholder="e.g. Progress review meeting" />
              </Field>
              <Field label="Type">
                <Select value={ed.item.type} onChange={(e) => ed.setItem({ ...ed.item!, type: e.target.value as EventType })}>
                  {EVENT_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date">
                <Input type="date" required value={ed.item.date} onChange={(e) => ed.setItem({ ...ed.item!, date: e.target.value })} />
              </Field>
              <Field label="Time (optional)">
                <Input type="time" value={ed.item.time ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, time: e.target.value || undefined })} />
              </Field>
              <Field label="Ends on (multi-day)">
                <Input type="date" value={ed.item.endDate ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, endDate: e.target.value || undefined })} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Place (optional)">
                <Input value={ed.item.location ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, location: e.target.value })} placeholder="Room, city or Online" />
              </Field>
              <Field label="Link (optional)">
                <Input type="url" value={ed.item.link ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, link: e.target.value })} placeholder="Zoom / Meet / conference website" />
              </Field>
            </div>
            <Field label="Details (optional)">
              <Textarea rows={3} value={ed.item.details ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, details: e.target.value })} />
            </Field>
            <Field label="Photos (optional)" hint="For seminars, workshops and visits: real photos for the progress report.">
              <PhotoField value={ed.item.photos} onChange={(v) => ed.setItem({ ...ed.item!, photos: v })} folder="events" />
            </Field>
            <Field label="Who should attend?" hint="Choose nobody for the whole lab.">
              <MemberPicker value={ed.item.attendees} onChange={(v) => ed.setItem({ ...ed.item!, attendees: v })} />
            </Field>
            {session?.isAdmin && (
              <label className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm">
                <input type="checkbox" checked={!!ed.item.important} onChange={(e) => ed.setItem({ ...ed.item!, important: e.target.checked })} />
                <span>
                  <b>Mark as important.</b> It's highlighted on the dashboard and calendar.
                </span>
              </label>
            )}
            <label className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-sm">
              <input type="checkbox" checked={!!ed.item.notifyGh} onChange={(e) => ed.setItem({ ...ed.item!, notifyGh: e.target.checked })} />
              <span>
                <b>Notify the attendees on GitHub</b> (notification + email)
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => ed.setItem(null)}>
                Cancel
              </Button>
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
