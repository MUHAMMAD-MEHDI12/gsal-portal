import type { AttendanceDay, AttendanceFile, AttendanceStatus } from './types'

export const STATUS: Record<AttendanceStatus, { label: string; short: string; cls: string; dot: string }> = {
  P: { label: 'Present', short: 'P', cls: 'bg-emerald-100 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500' },
  WFH: { label: 'Work from home', short: 'WFH', cls: 'bg-sky-100 text-sky-800 ring-sky-200', dot: 'bg-sky-500' },
  F: { label: 'Field survey', short: 'Field', cls: 'bg-violet-100 text-violet-800 ring-violet-200', dot: 'bg-violet-500' },
  L: { label: 'Leave', short: 'Leave', cls: 'bg-amber-100 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  A: { label: 'Absent', short: 'A', cls: 'bg-red-100 text-red-800 ring-red-200', dot: 'bg-red-500' },
}
export const STATUS_ORDER: AttendanceStatus[] = ['P', 'WFH', 'F', 'L', 'A']

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const isWeekend = (s: string) => {
  const g = new Date(s + 'T00:00:00').getDay()
  return g === 0 || g === 6
}
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = []
  const d = new Date(from + 'T00:00:00')
  const end = new Date(to + 'T00:00:00')
  while (d <= end) {
    out.push(ymd(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}
export const dayName = (s: string, long = false) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short' })
export const fmtDay = (s: string) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** Lab attendance records start with the lab (April 2026). */
export const RECORDS_START = '2026-04-01'

export interface Tally {
  P: string[]
  WFH: string[]
  F: string[]
  L: string[]
  A: string[]
  /** working days (Mon–Fri) before today with nothing marked */
  none: string[]
  notes: { date: string; note: string }[]
}

/**
 * Counts one member's attendance between two dates.
 * Unmarked weekdays count as "not marked" only on days the lab was open, from their first record on, and never today (the day isn't over).
 */
/** Days the lab was open: someone marked attendance (days blank for everyone are holidays). */
export function openDays(files: Record<string, AttendanceFile | undefined>): Set<string> {
  const s = new Set<string>()
  for (const f of Object.values(files)) for (const [d, r] of Object.entries(f?.days ?? {})) if (r?.s) s.add(d)
  return s
}

/** A working day that is over, that the lab was open (someone marked it), and that this member left unmarked. */
export function isAutoAbsent(file: AttendanceFile | undefined, d: string, todayStr: string, open?: Set<string>) {
  const days = file?.days ?? {}
  if (days[d]?.s || d >= todayStr || isWeekend(d) || (open && !open.has(d))) return false
  const first = Object.keys(days).filter((k) => days[k]?.s).sort()[0]
  return !!first && d >= first
}

export function tally(file: AttendanceFile | undefined, from: string, to: string, todayStr: string, open?: Set<string>): Tally {
  const t: Tally = { P: [], WFH: [], F: [], L: [], A: [], none: [], notes: [] }
  const days = file?.days ?? {}
  for (const d of daysBetween(from, to)) {
    const r: AttendanceDay | undefined = days[d]
    if (r?.s) t[r.s].push(d)
    else if (isAutoAbsent(file, d, todayStr, open)) t.A.push(d) // working day over and not marked: Absent
    if (r?.note?.trim()) t.notes.push({ date: d, note: r.note.trim() })
  }
  return t
}

/** Share of working days present in the lab or from home. */
export const attendanceRate = (t: Tally) => {
  const total = t.P.length + t.WFH.length + t.F.length + t.L.length + t.A.length + t.none.length
  return total ? Math.round(((t.P.length + t.WFH.length + t.F.length) / total) * 100) : null
}

/** Groups consecutive dates for short display: "3–5 Nov, 12 Nov". */
export function compactDates(dates: string[]): string {
  if (!dates.length) return ''
  const parts: string[] = []
  let start = dates[0]
  let prev = dates[0]
  const next = (s: string) => {
    const d = new Date(s + 'T00:00:00')
    d.setDate(d.getDate() + 1)
    return ymd(d)
  }
  const label = (a: string, b: string) => {
    const da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00')
    const mon = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short' })
    if (a === b) return `${da.getDate()} ${mon(da)}`
    return da.getMonth() === db.getMonth() ? `${da.getDate()}–${db.getDate()} ${mon(db)}` : `${da.getDate()} ${mon(da)} – ${db.getDate()} ${mon(db)}`
  }
  for (const d of dates.slice(1)) {
    if (d === next(prev)) {
      prev = d
      continue
    }
    parts.push(label(start, prev))
    start = prev = d
  }
  parts.push(label(start, prev))
  return parts.join(', ')
}
