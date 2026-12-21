// Understands plain requests typed into the dashboard, e.g.
//   "make a newsletter for the last two months"
//   "what is Mehdi doing right now?"   "Iqra ke tasks batao"
//   "which projects are in progress and who is on them?"
// Everything runs in the browser on the lab's own data; nothing is sent anywhere.

import type { AttendanceFile, AttendanceStatus, InchargeFile, LabProject, LabTask, Member, ProgressFile, ProgressUpdate } from './types'
import { RECORDS_START, STATUS, attendanceRate, compactDates, dayName, fmtDay, isWeekend, openDays, tally } from './attendance'
import { shortName, today } from './store'

export type Intent = 'attendance' | 'dailyLog' | 'newsletter' | 'person' | 'projects' | 'tasks' | 'updates' | 'notUpdated' | 'publications' | 'achievements' | 'events' | 'help'

export interface Period {
  from: string // YYYY-MM-DD
  to: string
  label: string
  given: boolean // did the request mention a time?
}

export interface Parsed {
  intent: Intent
  members: Member[]
  period: Period
  /** 'in-progress' | 'completed' | 'overdue' | undefined */
  state?: 'in-progress' | 'completed' | 'overdue'
  projects: LabProject[]
  /** attendance kinds asked about, e.g. only absences */
  kinds: AttendanceStatus[] | 'none-only' | undefined
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const NUMS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, couple: 2, few: 3, ek: 1, do: 2, teen: 3 }
const HONORIFICS = new Set(['dr', 'dr.', 'muhammad', 'muhammed', 'mohammad', 'syed', 'syeda', 'hafiz', 'sir', 'miss', 'ms', 'mr', 'bibi', 'rana', 'malik', 'ch', 'ali'])

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function periodLabel(from: string, to: string) {
  return `${fmt(from)} – ${fmt(to)}`
}

/** Finds a time span in the text. */
export function parsePeriod(q: string, fallbackDays: number): Period {
  const now = new Date()
  const t = today()
  const make = (from: Date, to: Date = now): Period => ({ from: ymd(from), to: ymd(to), label: periodLabel(ymd(from), ymd(to)), given: true })

  // explicit dates: 2026-10-01 to 2026-12-15
  const iso = q.match(/(\d{4}-\d{2}-\d{2})/g)
  if (iso && iso.length >= 2) return { from: iso[0], to: iso[1], label: periodLabel(iso[0], iso[1]), given: true }
  if (iso && iso.length === 1) return { from: iso[0], to: t, label: periodLabel(iso[0], t), given: true }

  // last/past N days|weeks|months
  const n = q.match(/(?:last|past|previous|pichl[ae]|guzr[ae])?\s*(\d+|a|an|one|two|three|four|five|six|couple of|few|ek|do|teen)\s*(day|din|week|hafte|hafta|month|mahine|mahina|year|saal)s?/)
  if (n) {
    const k = /^\d+$/.test(n[1]) ? Number(n[1]) : NUMS[n[1].replace(' of', '')] ?? 1
    const from = new Date(now)
    const unit = n[2]
    if (/day|din/.test(unit)) from.setDate(from.getDate() - k)
    else if (/week|haft/.test(unit)) from.setDate(from.getDate() - 7 * k)
    else if (/month|mahin/.test(unit)) from.setMonth(from.getMonth() - k)
    else from.setFullYear(from.getFullYear() - k)
    return make(from)
  }
  if (/\b(today|aaj)\b/.test(q)) return make(now)
  if (/\b(yesterday|kal)\b/.test(q)) {
    const y = new Date(now)
    y.setDate(y.getDate() - 1)
    return make(y, y)
  }
  if (/\b(this week|is hafte)\b/.test(q)) {
    const from = new Date(now)
    from.setDate(from.getDate() - ((from.getDay() + 6) % 7))
    return make(from)
  }
  if (/\b(last|past|previous) week\b/.test(q)) {
    const from = new Date(now)
    from.setDate(from.getDate() - 7)
    return make(from)
  }
  if (/\b(this month|is mahine)\b/.test(q)) return make(new Date(now.getFullYear(), now.getMonth(), 1))
  if (/\b(last|previous|pichl[ae]) (month|mahine|mahina)\b/.test(q)) return make(new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 0))
  if (/\b(this year|is saal)\b/.test(q)) return make(new Date(now.getFullYear(), 0, 1))
  if (/\b(quarter|three months)\b/.test(q)) {
    const from = new Date(now)
    from.setMonth(from.getMonth() - 3)
    return make(from)
  }
  if (/\b(since|from) (the )?(start|beginning)\b|\ball time\b|\bever\b/.test(q)) return make(new Date(2026, 3, 1))

  // month names: "november", "october to december", "since october", "nov 2026"
  const found: { m: number; y?: number }[] = []
  for (const mm of q.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/g)) {
    if (mm[1] === 'may' && !/\bmay\s+(\d{4}|to|till|until|-)/.test(q) && !/(in|of|during|for|since|from) may/.test(q)) continue
    found.push({ m: MONTHS.indexOf(mm[1].slice(0, 3)), y: mm[2] ? Number(mm[2]) : undefined })
  }
  if (found.length) {
    const yearOf = (f: { m: number; y?: number }) => f.y ?? (f.m > now.getMonth() ? now.getFullYear() - 1 : now.getFullYear())
    const a = found[0], b = found[found.length - 1]
    const from = new Date(yearOf(a), a.m, 1)
    const since = /\b(since|from)\b/.test(q) && found.length === 1
    const to = since ? now : new Date(yearOf(b), b.m + 1, 0)
    return make(from, to > now ? now : to)
  }

  const from = new Date(now)
  from.setDate(from.getDate() - fallbackDays)
  return { from: ymd(from), to: t, label: periodLabel(ymd(from), t), given: false }
}

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/** Names mentioned in the text: full name, first name, any distinctive part, small typos allowed. */
export function findMembers(q: string, members: Member[]): Member[] {
  const words = q.replace(/[^a-z\s'-]/g, ' ').split(/\s+/).map((w) => w.replace(/'s$/, '')).filter(Boolean)
  const out: Member[] = []
  for (const m of members) {
    const parts = m.name.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((p) => p.length >= 3 && !HONORIFICS.has(p))
    const short = shortName(m.name).toLowerCase().replace(/^dr\.\s*/, '')
    const names = new Set([...parts, short])
    if (m.githubUsername) names.add(m.githubUsername.toLowerCase())
    const hit = words.some((w) => [...names].some((n) => w === n || (n.length >= 5 && w.length >= 4 && lev(w, n) <= 1)))
    const sir = m.isIncharge && /\b(sir|incharge|in-charge|supervisor)\b/.test(q) && /\b(sir'?s|sir ka|sir ki|incharge'?s)\b/.test(q)
    if (hit || sir) out.push(m)
  }
  // groups
  const add = (list: Member[]) => list.forEach((m) => !out.includes(m) && out.push(m))
  if (/\bintern/.test(q)) add(members.filter((m) => m.group === 'summer-intern'))
  if (/\bvolunteer/.test(q)) add(members.filter((m) => m.group === 'volunteer'))
  if (/research assistant|\bgra\b|\bra\b/.test(q)) add(members.filter((m) => /assistant/i.test(m.role)))
  return out
}

function findProjects(q: string, projects: LabProject[]) {
  return projects.filter((p) => {
    const key = p.title.toLowerCase()
    const tokens = key.split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !['the', 'and', 'for', 'project', 'lab', 'with'].includes(t))
    return q.includes(key) || (tokens.length > 0 && tokens.filter((t) => q.includes(t)).length >= Math.min(2, tokens.length))
  })
}

export function parse(raw: string, members: Member[], projects: LabProject[]): Parsed {
  const q = ' ' + raw.toLowerCase().replace(/\s+/g, ' ') + ' '
  const ms = findMembers(q, members.filter((m) => m.active))
  const ps = findProjects(q, projects)
  const state: Parsed['state'] = /overdue|late|missed|der se/.test(q)
    ? 'overdue'
    : /complet|finish|done|deliver|achieved|mukammal|ho gay/.test(q)
      ? 'completed'
      : /in.?progress|ongoing|current|right now|abhi|doing|working|kar rah|kar rahi|chal rah|active/.test(q)
        ? 'in-progress'
        : undefined

  const ATT = /attend|ha+zi?ri|hazir|haazir|\bpresents?\b|absent|absence|\bleaves?\b|chh?utt?i|\bwfh\b|work from home|ghair|field survey|nahi a+y[ai]|\ba+y[ae]\b|\ba+yi\b|came to (the )?lab|kon a+ya|kaun a+ya/
  const LOG = /daily (progress|log|notes?|report|work)|rozana|roz ka kaam|what did .+ (do|work on) (on|today|yesterday)|kya kaam kiya|kaam kya kiya/
  const kinds: AttendanceStatus[] = []
  if (/absent|absence|ghair|nahi a+y|\babs\b/.test(q)) kinds.push('A')
  if (/\bleaves?\b|chh?utt?i/.test(q)) kinds.push('L')
  if (/\bwfh\b|work from home|ghar se/.test(q)) kinds.push('WFH')
  if (/field/.test(q)) kinds.push('F')
  if (/\bpresents?\b/.test(q) || (/haa?zir/.test(q) && !/ghair/.test(q)) || (/came|\ba+y[ae]\b|\ba+yi\b/.test(q) && !/nahi|not/.test(q))) kinds.unshift('P')

  let intent: Intent
  if (LOG.test(q)) intent = 'dailyLog'
  else if (ATT.test(q) && !/news.?letter/.test(q)) intent = 'attendance'
  else if (/news.?letter|bulletin|digest|magazine|lab report|progress report|report of|summary of the lab|lab summary/.test(q)) intent = 'newsletter'
  else if (/not updat|no update|haven'?t updat|didn'?t updat|inactive|silent|missing update|update nahi/.test(q)) intent = 'notUpdated'
  else if (/publication|paper|article|journal|manuscript/.test(q)) intent = 'publications'
  else if (/achievement|award|prize|diploma|won\b|competition/.test(q)) intent = 'achievements'
  else if (/meeting|event|conference|workshop|seminar|calendar|upcoming|schedule/.test(q) && !ms.length) intent = 'events'
  else if (/project/.test(q) && !/task/.test(q)) intent = 'projects'
  else if (/task|assign|deadline|due|pending|overdue|kaam/.test(q)) intent = 'tasks'
  else if (ms.length) intent = 'person'
  else if (ps.length) intent = 'projects'
  else if (/update|progress|work|did|done|completed|ongoing|doing|kya/.test(q)) intent = 'updates'
  else intent = 'help'

  const period = parsePeriod(q, 30)
  return { intent, members: ms, period, state, projects: ps, kinds: kinds.length ? kinds : undefined }
}

// ---------- Answers ----------

export interface Item {
  title: string
  meta?: string
  tone?: 'green' | 'blue' | 'amber' | 'red' | 'slate'
  badge?: string
  href?: string
}
export interface Section {
  heading: string
  sub?: string
  items: Item[]
  empty?: string
}
export interface Answer {
  title: string
  summary?: string
  sections: Section[]
  newsletter?: { from: string; to: string }
}

export interface Data {
  attendance: Record<string, AttendanceFile>
  members: Member[]
  progress: Record<string, ProgressFile>
  incharge: InchargeFile
}

const inRange = (d: string | undefined, p: Period) => !!d && d >= p.from && d <= p.to
const nameOf = (data: Data, id: string) => data.members.find((m) => m.id === id)?.name ?? id
const projName = (data: Data, id?: string) => (id ? data.incharge.projects.find((p) => p.id === id)?.title : undefined)

/** Latest state of each piece of work (same title counts once, newest wins). */
export function currentWork(p?: ProgressFile) {
  const seen = new Map<string, ProgressUpdate>()
  for (const u of [...(p?.updates ?? [])].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))) {
    const k = u.title.trim().toLowerCase()
    if (!seen.has(k)) seen.set(k, u)
  }
  return [...seen.values()]
}

function updateItem(data: Data, u: ProgressUpdate, withPerson?: string): Item {
  const bits = [withPerson, u.date ? fmt(u.date) : undefined, projName(data, u.projectId)].filter(Boolean)
  const done = u.status === 'completed'
  return {
    title: u.title,
    meta: bits.join(' · '),
    badge: done ? u.statusLabel || 'Completed' : u.percent != null ? `${u.percent}%` : u.statusLabel || (u.status === 'in-progress' ? 'In progress' : undefined),
    tone: done ? 'green' : 'blue',
  }
}

function taskItem(data: Data, t: LabTask, showPeople = true): Item {
  const late = t.status !== 'done' && t.due && t.due < today()
  const bits = [showPeople ? t.assignees.map((a) => shortName(nameOf(data, a))).join(', ') : undefined, t.due ? `due ${fmt(t.due)}` : undefined, projName(data, t.projectId)].filter(Boolean)
  return {
    title: t.title,
    meta: bits.join(' · '),
    badge: t.status === 'done' ? 'Done' : late ? 'Overdue' : t.priority !== 'normal' ? t.priority[0].toUpperCase() + t.priority.slice(1) : t.status === 'in-progress' ? 'In progress' : 'Open',
    tone: t.status === 'done' ? 'green' : late ? 'red' : t.priority === 'urgent' ? 'red' : t.priority === 'high' ? 'amber' : 'slate',
  }
}

function projectItem(data: Data, p: LabProject): Item {
  const team = p.team.map((id) => shortName(nameOf(data, id)))
  return {
    title: p.title,
    meta: [p.scope, p.funder, team.length ? `Team: ${team.join(', ')}` : p.pi ? `Led by ${p.pi}` : undefined].filter(Boolean).join(' · '),
    badge: p.status === 'active' ? 'In progress' : p.status[0].toUpperCase() + p.status.slice(1).replace('-', ' '),
    tone: p.status === 'active' ? 'blue' : p.status === 'completed' ? 'green' : 'slate',
  }
}

function personSections(data: Data, m: Member, parsed: Parsed): Section[] {
  const work = currentWork(data.progress[m.id])
  const inProg = work.filter((u) => u.status !== 'completed')
  const done = work.filter((u) => u.status === 'completed' && (parsed.period.given ? inRange(u.date, parsed.period) : true))
  const tasks = data.incharge.tasks.filter((t) => t.assignees.includes(m.id))
  const projects = data.incharge.projects.filter((p) => p.team.includes(m.id) || work.some((u) => u.projectId === p.id))
  const profile = data.progress[m.id]?.profile
  const out: Section[] = []
  const wantDone = parsed.state === 'completed'
  const wantNow = parsed.state === 'in-progress'
  if (!wantDone) out.push({ heading: 'Working on now', items: inProg.map((u) => updateItem(data, u)), empty: 'No work marked as in progress.' })
  if (!wantNow) out.push({ heading: parsed.period.given ? `Completed (${parsed.period.label})` : 'Completed', items: done.slice(0, 15).map((u) => updateItem(data, u)), empty: 'Nothing marked completed.' })
  out.push({ heading: 'Tasks from Sir', items: tasks.filter((t) => (wantDone ? t.status === 'done' : t.status !== 'done')).map((t) => taskItem(data, t, false)), empty: wantDone ? 'No finished tasks.' : 'No open tasks.' })
  if (projects.length) out.push({ heading: 'Projects', items: projects.map((p) => projectItem(data, p)) })
  if (profile?.researchTitle) out.unshift({ heading: 'Research', items: [{ title: profile.researchTitle, meta: [profile.program, profile.researchArea].filter(Boolean).join(' · ') }] })
  return out
}

export function answer(parsed: Parsed, data: Data): Answer {
  const { period } = parsed
  const students = data.members.filter((m) => m.active && !m.isIncharge)
  switch (parsed.intent) {
    case 'attendance':
      return attendanceAnswer(parsed, data)
    case 'dailyLog': {
      const t = today()
      const p = parsed.period.given ? parsed.period : parsePeriod('last 7 days', 7)
      const who = parsed.members.length ? parsed.members : students
      return {
        title: `Daily progress (${p.from === p.to ? fmtDay(p.from) : p.label})`,
        sections: who.map((m) => {
          const tl = tally(data.attendance[m.id], p.from, p.to, t)
          return { heading: m.name, items: tl.notes.slice().reverse().map((n) => ({ title: n.note, meta: `${dayName(n.date, true)}, ${fmtDay(n.date)}` })), empty: 'No daily progress written.' }
        }),
      }
    }
    case 'newsletter': {
      const p = parsed.period.given ? period : parsePeriod('last 2 months', 60)
      return { title: 'Newsletter ready', summary: `Covering ${p.label}. Open it to read, edit any wording and save it as a PDF.`, sections: [], newsletter: { from: p.from, to: p.to } }
    }
    case 'person': {
      if (parsed.members.length === 1) {
        const m = parsed.members[0]
        return { title: m.name, summary: m.role, sections: personSections(data, m, parsed) }
      }
      return {
        title: parsed.members.map((m) => shortName(m.name)).join(', '),
        sections: parsed.members.map((m) => {
          const work = currentWork(data.progress[m.id])
          const list = parsed.state === 'completed' ? work.filter((u) => u.status === 'completed') : work.filter((u) => u.status !== 'completed')
          return { heading: m.name, sub: m.role, items: list.slice(0, 8).map((u) => updateItem(data, u)), empty: 'Nothing recorded.' }
        }),
      }
    }
    case 'projects': {
      let list = parsed.projects.length ? parsed.projects : data.incharge.projects
      if (parsed.members.length) list = list.filter((p) => parsed.members.some((m) => p.team.includes(m.id)))
      if (parsed.state === 'in-progress') list = list.filter((p) => p.status === 'active')
      if (parsed.state === 'completed') list = list.filter((p) => p.status === 'completed')
      return {
        title: parsed.state === 'in-progress' ? 'Projects in progress' : parsed.state === 'completed' ? 'Completed projects' : 'Projects',
        summary: `${list.length} project${list.length === 1 ? '' : 's'}`,
        sections: [{ heading: '', items: list.map((p) => projectItem(data, p)), empty: 'No matching projects.' }],
      }
    }
    case 'tasks': {
      let list = data.incharge.tasks
      if (parsed.members.length) list = list.filter((t) => parsed.members.some((m) => t.assignees.includes(m.id)))
      if (parsed.state === 'overdue') list = list.filter((t) => t.status !== 'done' && t.due && t.due < today())
      else if (parsed.state === 'completed') list = list.filter((t) => t.status === 'done')
      else list = list.filter((t) => t.status !== 'done')
      if (period.given) list = list.filter((t) => inRange(t.due ?? t.createdAt.slice(0, 10), period))
      list = [...list].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))
      const who = parsed.members.length ? ` – ${parsed.members.map((m) => shortName(m.name)).join(', ')}` : ''
      const kind = parsed.state === 'overdue' ? 'Overdue tasks' : parsed.state === 'completed' ? 'Finished tasks' : 'Open tasks'
      return { title: kind + who, summary: `${list.length} task${list.length === 1 ? '' : 's'}`, sections: [{ heading: '', items: list.map((t) => taskItem(data, t)), empty: 'No matching tasks.' }] }
    }
    case 'notUpdated': {
      const days = period.given ? Math.max(1, Math.round((Date.now() - new Date(period.from).getTime()) / 864e5)) : 7
      const list = students.filter((m) => {
        const last = [...(data.progress[m.id]?.updates ?? [])].sort((a, b) => b.date.localeCompare(a.date))[0]
        return !last || last.date < (period.given ? period.from : parsePeriod('last 7 days', 7).from)
      })
      return {
        title: `No update in the last ${days} day${days === 1 ? '' : 's'}`,
        summary: `${list.length} of ${students.length} members`,
        sections: [{ heading: '', items: list.map((m) => {
          const last = [...(data.progress[m.id]?.updates ?? [])].sort((a, b) => b.date.localeCompare(a.date))[0]
          return { title: m.name, meta: last ? `Last update ${fmt(last.date)}` : 'No updates yet', tone: 'amber' as const }
        }), empty: 'Everyone has updated. 👍' }],
      }
    }
    case 'publications':
      return { title: 'Publications', sections: [{ heading: '', items: data.incharge.publications.map((p) => ({ title: p.citation, meta: [p.year, p.authors?.map((a) => shortName(nameOf(data, a))).join(', ')].filter(Boolean).join(' · '), badge: p.status.replace('-', ' '), tone: p.status === 'published' || p.status === 'accepted' ? ('green' as const) : ('slate' as const) })), empty: 'No publications recorded yet.' }] }
    case 'achievements':
      return { title: 'Achievements', sections: [{ heading: '', items: data.incharge.achievements.filter((a) => !parsed.members.length || parsed.members.some((m) => a.members.includes(m.id))).map((a) => ({ title: a.title, meta: [a.members.map((id) => shortName(nameOf(data, id))).join(', '), a.date ? fmt(a.date) : undefined].filter(Boolean).join(' · '), tone: 'amber' as const })), empty: 'No achievements recorded yet.' }] }
    case 'events': {
      const t = today()
      const list = data.incharge.events.filter((e) => (period.given ? inRange(e.date, period) : (e.endDate || e.date) >= t)).sort((a, b) => a.date.localeCompare(b.date))
      return { title: period.given ? `Events (${period.label})` : 'Coming up', sections: [{ heading: '', items: list.map((e) => ({ title: e.title, meta: [e.type, fmt(e.date), e.time, e.location].filter(Boolean).join(' · '), tone: e.important ? ('amber' as const) : ('blue' as const), badge: e.important ? 'Important' : undefined })), empty: 'Nothing on the calendar.' }] }
    }
    case 'updates': {
      const p = period
      const list = students
        .flatMap((m) =>
          parsed.state === 'in-progress'
            ? currentWork(data.progress[m.id]).filter((u) => u.status !== 'completed').map((u) => ({ u, m }))
            : (data.progress[m.id]?.updates ?? []).filter((u) => inRange(u.date, p) && (parsed.state !== 'completed' || u.status === 'completed')).map((u) => ({ u, m })),
        )
        .sort((a, b) => b.u.date.localeCompare(a.u.date))
      return { title: parsed.state === 'in-progress' ? 'Work in progress' : parsed.state === 'completed' ? `Completed work (${p.label})` : `Work updates (${p.label})`, summary: `${list.length} item${list.length === 1 ? '' : 's'}`, sections: [{ heading: '', items: list.slice(0, 60).map(({ u, m }) => updateItem(data, u, shortName(m.name))), empty: 'No updates in this period.' }] }
    }
    default:
      return { title: "I didn't catch that", summary: 'Try one of the examples below, or mention a member, a project, tasks, or a newsletter.', sections: [] }
  }
}

export const EXAMPLES = [
  'Mehdi total presents and absents',
  'Aaj kon kon aaya?',
  'Iqra ki chuttiyan November',
  'Daily progress of Nimra this week',
  'Make a newsletter for the last 2 months',
  'What is Mehdi doing right now?',
  'Projects in progress and who is on them',
  'Overdue tasks',
  'Who has not updated this week?',
  'What did Iqra complete in December?',
]


// ---------- Attendance ----------

const timeOf = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '')
const KIND_TONE: Record<AttendanceStatus, Item['tone']> = { P: 'green', WFH: 'blue', F: 'blue', L: 'amber', A: 'red' }

function attendanceAnswer(parsed: Parsed, data: Data): Answer {
  const t = today()
  const open = openDays(data.attendance)
  const tracked = data.members.filter((m) => m.active && !m.isIncharge && Object.keys(data.attendance[m.id]?.days ?? {}).length)
  const p = parsed.period
  const oneDay = p.given && p.from === p.to

  // One day (today / yesterday / a date): who came, at what time
  if (oneDay) {
    const d = p.from
    const rows = tracked.map((m) => ({ m, r: data.attendance[m.id]?.days[d] }))
    const want = parsed.kinds
    const list = rows.filter(({ m, r }) => (!parsed.members.length || parsed.members.includes(m)) && (!Array.isArray(want) || (r?.s ? want.includes(r.s) : want.includes('A'))))
    return {
      title: `Attendance — ${dayName(d, true)}, ${fmtDay(d)}`,
      summary: isWeekend(d) ? 'Weekend' : `${rows.filter(({ r }) => r?.s === 'P').length} present · ${rows.filter(({ r }) => r?.s === 'WFH').length} from home · ${rows.filter(({ r }) => r?.s === 'L').length} on leave · ${rows.filter(({ r }) => !r?.s).length} not marked`,
      sections: [
        {
          heading: '',
          items: list.map(({ m, r }) => ({
            title: m.name,
            meta: [r?.at ? `marked at ${timeOf(r.at)}` : undefined, r?.note].filter(Boolean).join(' · ') || undefined,
            badge: r?.s ? STATUS[r.s].label : 'Not marked',
            tone: r?.s ? KIND_TONE[r.s] : 'slate',
          })),
          empty: 'Nobody matches.',
        },
      ],
    }
  }

  const from = p.given ? p.from : RECORDS_START
  const to = p.given ? p.to : t
  const range = p.given ? p.label : `since ${fmtDay(RECORDS_START)}`
  const kinds: AttendanceStatus[] = Array.isArray(parsed.kinds) ? parsed.kinds : []

  // One or more named people: totals with dates
  if (parsed.members.length) {
    const sections: Section[] = []
    for (const m of parsed.members) {
      const tl = tally(data.attendance[m.id], from, to, t, open)
      const rate = attendanceRate(tl)
      const show: (AttendanceStatus | 'none')[] = kinds.length ? [...kinds, ...(kinds.includes('A') ? (['none'] as const) : [])] : ['P', 'WFH', 'F', 'L', 'A', 'none']
      const items: Item[] = show
        .map((k) => {
          const dates = k === 'none' ? tl.none : tl[k]
          if (!dates.length && (kinds.length === 0 ? k !== 'P' : false)) return null
          const label = k === 'none' ? 'Not marked (working days)' : STATUS[k].label
          const listDates = kinds.length || dates.length <= 25 ? dates.map((d) => `${fmtDay(d).replace(/ \d{4}$/, '')} (${dayName(d)})`).join(', ') : compactDates(dates)
          return { title: `${label}: ${dates.length} day${dates.length === 1 ? '' : 's'}`, meta: listDates || undefined, tone: k === 'none' ? ('slate' as const) : KIND_TONE[k] } as Item
        })
        .filter(Boolean) as Item[]
      sections.push({
        heading: m.name,
        sub: `${range}${rate != null ? ` · attendance ${rate}%` : ''}`,
        items,
        empty: 'No attendance recorded.',
      })
    }
    const k1 = kinds.length === 1 ? STATUS[kinds[0]].label : 'Attendance'
    return { title: `${k1} — ${parsed.members.map((m) => shortName(m.name)).join(', ')}`, summary: range, sections }
  }

  // Whole lab: totals per person
  const rows = tracked.map((m) => ({ m, tl: tally(data.attendance[m.id], from, to, t, open) }))
  if (kinds.length) rows.sort((a, b) => kinds.reduce((s, k) => s + b.tl[k].length, 0) - kinds.reduce((s, k) => s + a.tl[k].length, 0))
  return {
    title: kinds.length ? `${kinds.map((k) => STATUS[k].label).join(' & ')} — whole lab` : 'Attendance — whole lab',
    summary: range,
    sections: [
      {
        heading: '',
        items: rows.map(({ m, tl }) => {
          const rate = attendanceRate(tl)
          if (kinds.length) {
            const dates = kinds.flatMap((k) => tl[k]).sort()
            return { title: `${m.name}: ${dates.length}`, meta: compactDates(dates) || 'none', tone: KIND_TONE[kinds[0]] }
          }
          return {
            title: m.name,
            meta: `Present ${tl.P.length} · WFH ${tl.WFH.length}${tl.F.length ? ` · Field ${tl.F.length}` : ''} · Leave ${tl.L.length} · Absent ${tl.A.length}${tl.none.length ? ` · Not marked ${tl.none.length}` : ''}`,
            badge: rate != null ? `${rate}%` : undefined,
            tone: rate == null ? 'slate' : rate >= 85 ? 'green' : rate >= 70 ? 'amber' : 'red',
          }
        }),
        empty: 'No attendance recorded yet.',
      },
    ],
  }
}
