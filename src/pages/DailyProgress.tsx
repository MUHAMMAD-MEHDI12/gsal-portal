import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Newspaper, Pencil, Trash2 } from 'lucide-react'
import { today, useStore } from '../lib/store'
import { RECORDS_START, dayName, fmtDay, ymd } from '../lib/attendance'
import type { Member } from '../lib/types'
import { Button, Card, PageHeader, Select, Textarea, useConfirm } from '../components/ui'

const monthLabel = (m: string) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
function monthList(): string[] {
  const out: string[] = []
  const d = new Date(RECORDS_START + 'T00:00:00')
  const now = new Date()
  while (d.getFullYear() < now.getFullYear() || (d.getFullYear() === now.getFullYear() && d.getMonth() <= now.getMonth())) {
    out.push(ymd(d).slice(0, 7))
    d.setMonth(d.getMonth() + 1)
  }
  return out.reverse()
}

/** The signed-in member writes or edits their progress for one day (up to a week back). */
function MyEntry({ me, day, setDay }: { me: Member; day: string; setDay(d: string): void }) {
  const { attendance, saveAttendance } = useStore()
  const t = today()
  const saved = attendance[me.id]?.days[day]?.note ?? ''
  const [note, setNote] = useState(saved)
  const [busy, setBusy] = useState(false)
  useEffect(() => setNote(saved), [saved, day])
  const weekAgo = (() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    return ymd(d)
  })()
  // new entries: last 7 days; an existing entry of yours can be edited whatever its date
  const minDay = saved && day < weekAgo ? day : weekAgo

  const save = async () => {
    setBusy(true)
    try {
      await saveAttendance(
        me.id,
        (a) => {
          const old = a.days[day] ?? {}
          a.days[day] = { ...old, note: note.trim() || undefined }
          if (!a.days[day].s && !a.days[day].note) delete a.days[day]
          return a
        },
        `Daily progress ${day}`,
        'Daily progress saved',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div id="my-entry" className="scroll-mt-24">
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-sm font-semibold tracking-wide text-brand-700 uppercase">{saved ? 'Edit your progress' : 'Your progress'}</div>
          <div className="text-xl font-bold text-slate-900">
            {day === t ? 'Today, ' : ''}
            {dayName(day, true)}, {fmtDay(day)}
          </div>
        </div>
        <label className="text-sm text-slate-600">
          Day{' '}
          <input type="date" value={day} min={minDay} max={t} onChange={(e) => setDay(e.target.value || t)} className="ml-1 rounded-lg border border-slate-200 px-3 py-1.5" />
        </label>
      </div>
      <Textarea
        id="my-progress"
        className="mt-4"
        rows={4}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What did you work on? e.g. Classified Landsat images of Lahore, wrote 2 pages of the methodology chapter, met Sir about the field survey…"
        aria-label="Your progress"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button onClick={save} busy={busy} disabled={note.trim() === saved.trim()}>
          {saved ? 'Update progress' : 'Save progress'}
        </Button>
        {day !== t && (
          <button onClick={() => setDay(t)} className="text-sm font-semibold text-brand-700 hover:underline">
            Back to today
          </button>
        )}
        <span className="text-sm text-slate-500">Add progress for the last 7 days, or click Edit on any of your entries below.</span>
      </div>
    </Card>
    </div>
  )
}

export default function DailyProgress() {
  const { members, attendance, session } = useStore()
  const months = useMemo(monthList, [])
  const [month, setMonth] = useState(months[0])
  const [who, setWho] = useState('all')
  const [day, setDay] = useState(today())
  const { saveAttendance } = useStore()
  const confirm = useConfirm()
  const edit = (d: string) => {
    setDay(d)
    document.getElementById('my-entry')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => document.getElementById('my-progress')?.focus(), 350)
  }
  const del = async (m: Member, d: string) => {
    if (!(await confirm(`Delete your progress for ${dayName(d, true)}, ${fmtDay(d)}?`))) return
    await saveAttendance(
      m.id,
      (a) => {
        const old = a.days[d]
        if (!old) return a
        delete old.note
        if (!old.s) delete a.days[d]
        return a
      },
      `Delete daily progress ${d}`,
      'Progress deleted',
    )
  }
  const admin = !!session?.isAdmin
  const me = session?.member && !session.member.isIncharge ? session.member : undefined
  const people = members.filter((m) => m.active && !m.isIncharge)

  // all entries of the month, newest day first
  const byDay = useMemo(() => {
    const map = new Map<string, { m: Member; note: string }[]>()
    for (const m of people) {
      if (who !== 'all' && m.id !== who) continue
      for (const [d, r] of Object.entries(attendance[m.id]?.days ?? {})) {
        if (!d.startsWith(month) || !r?.note?.trim()) continue
        if (!map.has(d)) map.set(d, [])
        map.get(d)!.push({ m, note: r.note.trim() })
      }
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [people, attendance, month, who])
  const total = byDay.reduce((s, [, l]) => s + l.length, 0)
  const [y, mo] = month.split('-').map(Number)
  const monthEnd = ymd(new Date(y, mo, 0))
  const nlTo = monthEnd > today() ? today() : monthEnd

  return (
    <div className="space-y-6">
      <PageHeader title="Daily progress" subtitle="Everyone writes what they worked on each day. It is all saved in one place and used for the lab’s newsletter." />

      {me && <MyEntry me={me} day={day} setDay={setDay} />}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-lg font-bold text-slate-900">
            Lab progress · {monthLabel(month)} <span className="font-normal text-slate-500">({total} entries)</span>
          </h2>
          <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" className="w-auto">
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </Select>
          <Select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Person" className="w-auto">
            <option value="all">Everyone</option>
            {people.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          {admin && (
            <Link to={`/newsletter?from=${month}-01&to=${nlTo}`} className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 font-semibold text-white hover:opacity-90">
              <Newspaper className="size-4" /> Make newsletter for {monthLabel(month).split(' ')[0]}
            </Link>
          )}
        </div>

        {byDay.length === 0 ? (
          <p className="mt-6 text-slate-500">No progress written for this month yet.</p>
        ) : (
          <div className="mt-5 space-y-6">
            {byDay.map(([d, list]) => (
              <section key={d}>
                <h3 className="mb-2 border-b border-slate-100 pb-1 text-sm font-bold tracking-wide text-slate-500 uppercase">
                  {dayName(d, true)}, {fmtDay(d)}
                </h3>
                <ul className="space-y-2">
                  {list.map(({ m, note }) => (
                    <li key={m.id} className={'flex flex-wrap gap-x-4 gap-y-0.5 rounded-lg px-3 py-2 ' + (m.id === me?.id ? 'bg-brand-50/70' : '')}>
                      <span className="w-60 shrink-0 font-semibold text-slate-900">
                        {m.name}
                        {m.id === me?.id && <span className="ml-1.5 text-xs font-medium text-brand-700">(you)</span>}
                      </span>
                      <span className="min-w-0 flex-1 whitespace-pre-wrap text-slate-700">{note}</span>
                      {m.id === me?.id && (
                        <span className="flex shrink-0 gap-1">
                          <button onClick={() => edit(d)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                            <Pencil className="size-3.5" /> Edit
                          </button>
                          <button onClick={() => del(m, d)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50">
                            <Trash2 className="size-3.5" /> Delete
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
