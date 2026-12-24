import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Wifi } from 'lucide-react'
import { useStore, today } from '../lib/store'
import { usePresence } from '../lib/presence'
import { STATUS, STATUS_ORDER, RECORDS_START, dayName, fmtDay, isAutoAbsent, isWeekend, openDays, tally, ymd } from '../lib/attendance'
import type { AttendanceDay, AttendanceStatus, Member } from '../lib/types'
import { Button, Card, Modal, PageHeader, Textarea } from '../components/ui'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')
const MEMBER_CHOICES: AttendanceStatus[] = ['P', 'WFH', 'F', 'L']

/** Months from the lab's start up to the current month; a new month appears by itself. */
function monthList(): string[] {
  const out: string[] = []
  const d = new Date(RECORDS_START + 'T00:00:00')
  const now = new Date()
  while (d.getFullYear() < now.getFullYear() || (d.getFullYear() === now.getFullYear() && d.getMonth() <= now.getMonth())) {
    out.push(ymd(d).slice(0, 7))
    d.setMonth(d.getMonth() + 1)
  }
  return out
}
const monthLabel = (m: string, short = false) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', short ? { month: 'short' } : { month: 'long', year: 'numeric' })

function Pill({ s, small }: { s?: AttendanceStatus; small?: boolean }) {
  if (!s) return null
  return <span className={cx('inline-block rounded-md font-semibold ring-1', small ? 'px-1.5 py-0.5 text-xs' : 'px-2.5 py-1 text-sm', STATUS[s].cls)}>{STATUS[s].short}</span>
}

/** "Mark my attendance" + today's progress, for the signed-in member. */
function MarkToday({ me }: { me: Member }) {
  const { attendance, saveAttendance } = useStore()
  const { onLabWifi } = usePresence()
  const todayStr = today()
  // "Yesterday" = the last working day (on Monday that is Friday)
  const prev = (() => {
    const d = new Date(todayStr + 'T00:00:00')
    do d.setDate(d.getDate() - 1)
    while (isWeekend(ymd(d)))
    return ymd(d)
  })()
  const [which, setWhich] = useState<'today' | 'prev'>('today')
  const t = which === 'today' ? todayStr : prev
  const rec: AttendanceDay = attendance[me.id]?.days[t] ?? {}
  const [s, setS] = useState<AttendanceStatus | undefined>(rec.s)
  const [note, setNote] = useState(rec.note ?? '')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setS(rec.s ?? (which === 'today' && onLabWifi ? 'P' : undefined))
    setNote(rec.note ?? '')
  }, [rec.s, rec.note, onLabWifi, which])

  const save = async () => {
    if (!s && !note.trim()) return
    setBusy(true)
    try {
      await saveAttendance(
        me.id,
        (a) => {
          const old = a.days[t] ?? {}
          const at = old.s === s && old.at ? old.at : new Date().toISOString() // time of marking; kept if only the note changes
          a.days[t] = { ...old, s, note: note.trim() || undefined, at: s ? at : old.at, auto: old.s === s ? old.auto : undefined }
          return a
        },
        `Attendance ${t}: ${s ?? 'progress'}`,
        s ? `Attendance marked: ${STATUS[s].label}` : 'Progress saved',
      )
    } finally {
      setBusy(false)
    }
  }
  const weekend = isWeekend(t)

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Which day">
            {(['today', 'prev'] as const).map((w) => (
              <button
                key={w}
                role="tab"
                aria-selected={which === w}
                onClick={() => setWhich(w)}
                className={cx('rounded-lg px-3.5 py-1.5 text-sm font-semibold', which === w ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900')}
              >
                {w === 'today' ? 'Today' : prev === ymd(new Date(Date.now() - 864e5)) ? 'Yesterday' : `Last working day (${dayName(prev)})`}
              </button>
            ))}
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900">{new Date(t + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        {rec.s ? (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-5" />
            <span>
              Marked <b>{STATUS[rec.s].label}</b>
              {rec.auto && rec.s === 'P' && <span className="text-sm"> (automatically, on the lab Wi-Fi)</span>}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-800 ring-1 ring-amber-200">
            <Clock className="size-5" />
            <span>
              Not marked yet{weekend && ' (weekend)'}
              {!weekend && <span className="block text-sm">On the lab Wi-Fi you are marked Present by yourself. Away from the lab, choose Work from home; a working day left unmarked counts as Absent.</span>}
            </span>
          </div>
        )}
      </div>

      <div className="mt-5 text-sm font-semibold text-slate-700">Your attendance</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {MEMBER_CHOICES.map((k) => (
          <button
            key={k}
            onClick={() => setS(k)}
            className={cx('rounded-xl px-4 py-2.5 font-semibold ring-1 transition', s === k ? STATUS[k].cls + ' ring-2' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50')}
            aria-pressed={s === k}
          >
            {STATUS[k].label}
          </button>
        ))}
      </div>
      {onLabWifi && which === 'today' && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-emerald-700">
          <Wifi className="size-4" /> You are on the lab Wi-Fi.
        </p>
      )}

      <label className="mt-5 block text-sm font-semibold text-slate-700" htmlFor="daily-note">
        {which === 'today' ? 'Today’s' : 'That day’s'} progress <span className="font-normal text-slate-500">(what did you work on?)</span>
      </label>
      <Textarea id="daily-note" className="mt-2" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Classified Landsat images for Lahore, wrote 2 pages of methodology…" />
      <div className="mt-3 flex items-center gap-3">
        <Button onClick={save} busy={busy} disabled={!s && !note.trim()}>
          {rec.s ? 'Update' : 'Mark attendance'}
        </Button>
      </div>
    </Card>
  )
}

export default function Attendance() {
  const { members, attendance, session, saveAttendance } = useStore()
  const months = useMemo(monthList, [])
  const [month, setMonth] = useState(months[months.length - 1])
  const [open, setOpen] = useState<{ m: Member; d: string } | null>(null)
  const admin = !!session?.isAdmin
  const me = session?.member && !session.member.isIncharge ? session.member : undefined
  const t = today()

  // Columns as in the sheet: team, then interns; anyone else only if they have records
  const cols = useMemo(() => {
    const has = (m: Member) => Object.keys(attendance[m.id]?.days ?? {}).length > 0
    // same column order as the lab's attendance sheet; anyone new goes after
    const ORDER = ['nimra-sarwar', 'syeda-sadia-bano-bukhari', 'iqra-komal', 'hafiz-muhammad-bilal-tipu', 'muhammad-mehdi', 'hamna-habib', 'shahzaib-ali', 'awais', 'hannan']
    const rank = (m: Member) => (ORDER.indexOf(m.id) + 1 || 99)
    const list = members.filter((m) => m.active && !m.isIncharge && (m.group === 'team' || m.group === 'summer-intern' || has(m))).sort((a, b) => rank(a) - rank(b))
    return { team: list.filter((m) => m.group !== 'summer-intern'), interns: list.filter((m) => m.group === 'summer-intern') }
  }, [members, attendance])
  const all = [...cols.team, ...cols.interns]
  const openSet = useMemo(() => openDays(attendance), [attendance])

  const days = useMemo(() => {
    const [y, mo] = month.split('-').map(Number)
    const n = new Date(y, mo, 0).getDate()
    return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  }, [month])
  const monthEnd = days[days.length - 1]

  const setStatus = async (m: Member, d: string, s?: AttendanceStatus) => {
    await saveAttendance(
      m.id,
      (a) => {
        const old = a.days[d] ?? {}
        if (!s && !old.note) delete a.days[d]
        else a.days[d] = { ...old, s, by: session?.login, auto: undefined }
        return a
      },
      `Attendance ${d}: ${s ?? 'cleared'} for ${m.name}`,
    )
    setOpen(null)
  }

  const todayCounts = STATUS_ORDER.map((k) => [k, all.filter((m) => attendance[m.id]?.days[t]?.s === k).length] as const)
  const notMarked = isWeekend(t) ? 0 : all.filter((m) => !attendance[m.id]?.days[t]?.s).length

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" subtitle="Mark your attendance every day with what you worked on." />

      {me && <MarkToday me={me} />}

      {/* Today at a glance */}
      <div className="flex flex-wrap gap-2">
        {todayCounts.map(([k, n]) => (
          <span key={k} className={cx('rounded-xl px-3 py-1.5 text-sm font-medium ring-1', STATUS[k].cls)}>
            {STATUS[k].label}: <b>{n}</b>
          </span>
        ))}
        {notMarked > 0 && <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200">Not marked yet today: <b>{notMarked}</b></span>}
      </div>

      <Card className="overflow-hidden">
        {/* Month tabs, like the sheet; the current month and year come up by themselves */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <h2 className="text-xl font-bold text-slate-900">Month: {monthLabel(month)}</h2>
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Month">
            {months.map((m) => (
              <button key={m} role="tab" aria-selected={m === month} onClick={() => setMonth(m)} className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold', m === month ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                {monthLabel(m, true)}
                {m.slice(0, 4) !== RECORDS_START.slice(0, 4) ? ` ’${m.slice(2, 4)}` : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs font-bold tracking-wide text-slate-500 uppercase">
                <th className="sticky left-0 z-10 bg-slate-50" colSpan={2} />
                {cols.team.length > 0 && <th colSpan={cols.team.length} className="border-l border-slate-200 py-1.5">Team</th>}
                {cols.interns.length > 0 && <th colSpan={cols.interns.length} className="border-l border-slate-200 py-1.5">Interns</th>}
              </tr>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="sticky left-0 z-10 w-12 bg-slate-50 px-3 py-2 text-left">Date</th>
                <th className="w-24 px-2 py-2 text-left">Day</th>
                {all.map((m, i) => (
                  <th key={m.id} className={cx('min-w-24 px-2 py-2 text-center align-bottom text-[0.8rem] leading-tight font-semibold', (i === 0 || i === cols.team.length) && 'border-l border-slate-200')}>
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const we = isWeekend(d)
                const isToday = d === t
                return (
                  <tr key={d} className={cx('border-b border-slate-100', we && 'bg-slate-50/70', isToday && 'bg-brand-50/60')}>
                    <td className={cx('sticky left-0 z-10 px-3 py-1.5 font-semibold tabular-nums', we ? 'bg-slate-50 text-slate-400' : isToday ? 'bg-brand-50 text-brand-700' : 'bg-white text-slate-900')}>{Number(d.slice(8))}</td>
                    <td className={cx('px-2 py-1.5', we ? 'text-slate-400' : 'text-slate-700')}>{dayName(d, true)}</td>
                    {all.map((m, i) => {
                      const r = attendance[m.id]?.days[d]
                      const autoA = isAutoAbsent(attendance[m.id], d, t, openSet) // not marked by the end of the day
                      const clickable = !!r || admin || autoA
                      return (
                        <td key={m.id} className={cx('px-1 py-1 text-center', (i === 0 || i === cols.team.length) && 'border-l border-slate-100')}>
                          {clickable && d <= t ? (
                            <button onClick={() => setOpen({ m, d })} className="min-h-8 w-full rounded-md px-1 hover:bg-slate-100" aria-label={`${m.name}, ${fmtDay(d)}: ${r?.s ? STATUS[r.s].label : 'not marked'}`}>
                              {autoA ? <span className="opacity-60" title="Not marked: counted as Absent"><Pill s="A" small /></span> : <Pill s={r?.s} small />}
                              {!r?.s && r?.note && <span className="text-xs text-slate-400">note</span>}
                            </button>
                          ) : null}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              {(['P', 'WFH', 'L', 'A'] as AttendanceStatus[]).map((k) => (
                <tr key={k} className="bg-slate-50 text-slate-700">
                  <td colSpan={2} className="sticky left-0 bg-slate-50 px-3 py-1.5 font-semibold">Total {STATUS[k].label}</td>
                  {all.map((m, i) => (
                    <td key={m.id} className={cx('px-2 py-1.5 text-center font-semibold tabular-nums', (i === 0 || i === cols.team.length) && 'border-l border-slate-200')}>
                      {tally(attendance[m.id], days[0], monthEnd, t, openSet)[k].length || ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tfoot>
          </table>
        </div>
        <div className="flex flex-wrap gap-3 border-t border-slate-100 p-4 text-xs text-slate-600">
          {STATUS_ORDER.map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <Pill s={k} small /> {STATUS[k].label}
            </span>
          ))}
          <span className="text-slate-400">· Click a mark to see that day’s progress.</span>
        </div>
      </Card>

      <Link to="/daily" className="flex items-center justify-between rounded-2xl bg-brand-50 px-5 py-4 font-semibold text-brand-800 ring-1 ring-brand-100 hover:bg-brand-100">
        <span>Write or read everyone’s daily progress</span>
        <span aria-hidden>→</span>
      </Link>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${open.m.name} · ${dayName(open.d, true)}, ${fmtDay(open.d)}` : ''}>
        {open &&
          (() => {
            const r = attendance[open.m.id]?.days[open.d]
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  {r?.s ? <Pill s={r.s} /> : isAutoAbsent(attendance[open.m.id], open.d, t, openSet) ? <span className="text-slate-600">Not marked, so counted as <b>Absent</b></span> : <span className="text-slate-500">Not marked</span>}
                  {r?.by === 'attendance sheet' && <span className="text-sm text-slate-400">(from the attendance sheet)</span>}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-700">Progress that day</div>
                  <p className="mt-1 whitespace-pre-wrap text-slate-800">{r?.note || <span className="text-slate-400">Nothing written.</span>}</p>
                </div>
                {admin && (
                  <div className="border-t border-slate-100 pt-4">
                    <div className="mb-2 text-sm font-semibold text-slate-700">Change attendance (Lab Incharge)</div>
                    <div className="flex flex-wrap gap-2">
                      {STATUS_ORDER.map((k) => (
                        <button key={k} onClick={() => setStatus(open.m, open.d, k)} className={cx('rounded-lg px-3 py-1.5 font-semibold ring-1', r?.s === k ? STATUS[k].cls + ' ring-2' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50')}>
                          {STATUS[k].label}
                        </button>
                      ))}
                      {r?.s && (
                        <button onClick={() => setStatus(open.m, open.d, undefined)} className="rounded-lg px-3 py-1.5 text-slate-500 hover:bg-slate-100">
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })()}
      </Modal>
    </div>
  )
}
