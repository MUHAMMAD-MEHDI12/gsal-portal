// Progress and Achievements Report: built from the dashboard's records in the layout of
// GSAL's official report (cover and title block, contents, 15 numbered sections with summary
// tables and one sub-section per item, Annex A chronology, approval and contact).
import { createContext, Fragment, useContext, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Images, Pencil, Printer } from 'lucide-react'
import { PhotoField, RepoImage } from '../components/Photos'
import logo from '../assets/gsal-logo-site.png'
import { LAB } from '../lib/config'
import { useStore } from '../lib/store'
import { parsePeriod } from '../lib/ask'
import { attendanceRate, openDays, tally } from '../lib/attendance'
import { withDefaults } from '../lib/reportDefaults'
import type { LabEvent, LabProject, Member, Photo, ProgressUpdate } from '../lib/types'

// ---------- dates ----------
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const pad = (n: number) => String(n).padStart(2, '0')
/** Reads "2026-11-12", "2026-11", "November 2026", "12 Nov 2026" or "2026" as a start date. */
function toISO(s?: string): string | null {
  if (!s) return null
  const t = s.trim().toLowerCase()
  let m = t.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/)
  if (m) return `${m[1]}-${m[2]}-${m[3] ?? '01'}`
  m = t.match(/(\d{1,2})?\s*([a-z]{3,})\.?\s+(\d{4})/)
  if (m) {
    const mi = MONTHS.findIndex((x) => x.startsWith(m![2].slice(0, 3)))
    if (mi >= 0) return `${m[3]}-${pad(mi + 1)}-${pad(Number(m[1] ?? 1))}`
  }
  m = t.match(/^(\d{4})$/)
  if (m) return `${m[1]}-01-01`
  return null
}
const long = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const monthYear = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
/** Date as written in the report: exact day if known, else month and year, else as given. */
function showDate(raw?: string) {
  if (!raw) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return long(raw)
  if (/^\d{4}-\d{2}$/.test(raw)) return monthYear(raw + '-01')
  return raw
}
const shortMonth = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short' })
const PUB_STATUS: Record<string, string> = { idea: 'Idea', drafting: 'In preparation', submitted: 'Submitted', 'under-review': 'Under review', accepted: 'Accepted', published: 'Published' }

/** Two-month reporting periods across the report, e.g. Apr–May 2026, Jun–Jul 2026 … */
function biMonths(from: string, to: string) {
  const out: { from: string; to: string; label: string }[] = []
  const d = new Date(from.slice(0, 7) + '-01T00:00:00')
  const end = new Date(to + 'T00:00:00')
  while (d <= end) {
    const a = new Date(d)
    const b = new Date(d.getFullYear(), d.getMonth() + 2, 0)
    out.push({
      from: `${a.getFullYear()}-${pad(a.getMonth() + 1)}-01`,
      to: `${b.getFullYear()}-${pad(b.getMonth() + 1)}-${pad(b.getDate())}`,
      label: `${shortMonth(a)}–${shortMonth(b)} ${b.getFullYear()}`,
    })
    d.setMonth(d.getMonth() + 2)
  }
  return out
}

// ---------- building blocks in the report's style ----------
const serif = { fontFamily: "'Times New Roman', Times, 'Liberation Serif', serif" }

function H1({ id, n, children }: { id: string; n?: number; children: ReactNode }) {
  return (
    <h2 id={id} className="rp-h1 mt-8 mb-3 scroll-mt-24 text-[13.5pt] font-bold tracking-wide uppercase">
      {n != null && `${n}. `}
      {children}
    </h2>
  )
}
function H2({ children }: { children: ReactNode }) {
  return <h3 className="rp-h2 mt-5 mb-2 text-[11.5pt] font-bold">{children}</h3>
}
function P({ children }: { children: ReactNode }) {
  return <p className="mb-2.5 text-justify">{children}</p>
}
function Table({ head, rows, widths, firstBold = true }: { head: string[]; rows: ReactNode[][]; widths?: string[]; firstBold?: boolean }) {
  return (
    <table className="rp-table mb-3 w-full border-collapse text-[10pt]">
      {widths && (
        <colgroup>
          {widths.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
      )}
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i} className="border border-black bg-[#d9d9d9] px-1.5 py-1 text-left align-top font-bold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="rp-row">
            {r.map((c, j) => (
              <td key={j} className={'border border-black px-1.5 py-1 align-top ' + (j === 0 && firstBold ? 'font-bold' : '')}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
/** The Lead | Status | Due / released | Progress strip each item has in the official report. */
function ItemStrip({ lead, status, due, progress }: { lead: string; status: string; due: string; progress: string }) {
  return <Table head={['Lead', 'Status', 'Due / released', 'Progress']} rows={[[lead, status, due, progress]]} widths={['30%', '25%', '25%', '20%']} firstBold={false} />
}
/** Figure numbers, in document order (path → number). */
const FigNo = createContext<Map<string, number>>(new Map())
/** Real photos of an item, each printed as “Figure N: caption”. */
function Figures({ photos }: { photos?: Photo[] }) {
  const no = useContext(FigNo)
  if (!photos?.length) return null
  return (
    <div className={'my-3 grid gap-3 ' + (photos.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
      {photos.map((ph) => (
        <figure key={ph.path} className="rp-keep text-center">
          <RepoImage path={ph.path} alt={ph.caption || 'Photo'} className={'mx-auto w-full rounded-sm border border-slate-300 object-cover ' + (photos.length > 1 ? 'h-[55mm]' : 'max-h-[95mm] object-contain')} />
          <figcaption className="mt-1 text-[9.5pt] italic">
            Figure {no.get(ph.path)}: {ph.caption || 'Photograph'}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
const None = ({ what }: { what: string }) => <P>No {what} were recorded on the dashboard for this period.</P>

type RP = {
  leadOf(p: LabProject): string
  statusOf(p: LabProject): string
  dueOf(p: LabProject): string
  pct(p: LabProject): number | undefined
  notesOf(p: LabProject): { label: string; text: string }[]
}

/** One platform or project: Lead/Status/Due/Progress strip, description and two-monthly progress notes. */
function ProjectProfile({ n, p, R }: { n: string; p: LabProject; R: RP }) {
  const v = R.pct(p)
  return (
    <div className="rp-keep">
      <H2>
        {n} {p.title}
      </H2>
      <ItemStrip lead={R.leadOf(p)} status={R.statusOf(p).replace(/ \(\d+%\)$/, '')} due={R.dueOf(p)} progress={v != null ? `${v}%` : '—'} />
      {p.description && <P>{p.description}</P>}
      <Figures photos={p.photos} />
      {(p.funder || p.partners) && (
        <P>
          {p.funder && (
            <>
              <b>Funder:</b> {p.funder}.{' '}
            </>
          )}
          {p.partners && (
            <>
              <b>Partners:</b> {p.partners}.
            </>
          )}
        </P>
      )}
      {R.notesOf(p).map((x) => (
        <Fragment key={x.label}>
          <P>
            <b>{x.label}:</b> {x.text}
          </P>
        </Fragment>
      ))}
      {p.link && <P>→ {p.link.replace(/^https?:\/\//, '')}</P>}
    </div>
  )
}

const SECTIONS = [
  ['executive-summary', 'Executive Summary'],
  ['background', 'Background of the Laboratory'],
  ['at-a-glance', 'Summary of Achievements at a Glance'],
  ['recognition', 'Recognition and Awards'],
  ['platforms', 'Digital Platforms and Tools'],
  ['research', 'Research Projects'],
  ['publications', 'Publications, Chapters and Abstracts'],
  ['visualizations', 'Visualizations and Knowledge Products'],
  ['seminars', 'Seminars, Workshops and Outreach'],
  ['visitors', 'Institutional Engagement and Visitors'],
  ['team', 'Team and Human Resources'],
  ['infrastructure', 'Infrastructure, Support and Partnerships'],
  ['collaboration', 'Collaboration and Partnerships'],
  ['support', 'Support Required and Requests for Consideration'],
  ['way-forward', 'Way Forward'],
] as const
const num = (id: (typeof SECTIONS)[number][0]) => SECTIONS.findIndex((s) => s[0] === id) + 1
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

// ---------- the report ----------
export default function Newsletter() {
  const { members, progress, incharge, attendance, saveIncharge } = useStore()
  const D = withDefaults(incharge.settings?.report)
  const [sp] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const def = parsePeriod('last 2 months', 60)
  const from = sp.get('from') || def.from
  const to = sp.get('to') || def.to
  const t = new Date().toISOString().slice(0, 10)
  const periodText = `${long(from)} – ${long(to)}`
  const periodShort = (() => {
    const a = new Date(from + 'T00:00:00'), b = new Date(to + 'T00:00:00')
    const m = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long' })
    if (a.getFullYear() !== b.getFullYear()) return `${m(a)} ${a.getFullYear()} – ${m(b)} ${b.getFullYear()}`
    return a.getMonth() === b.getMonth() ? `${m(a)} ${a.getFullYear()}` : `${m(a)}–${m(b)} ${b.getFullYear()}`
  })()
  const docTitle = `Progress and Achievements Report, ${periodShort}`

  const R = useMemo(() => {
    /** in the reporting period; items with no date are kept */
    const inP = (raw?: string) => {
      const d = toISO(raw)
      if (!d) return true
      if (/^\d{4}$/.test((raw ?? '').trim())) return d.slice(0, 4) >= from.slice(0, 4) && d.slice(0, 4) <= to.slice(0, 4)
      return d >= from.slice(0, 7) + '-01' && d <= to
    }
    const nm = (id: string) => members.find((m) => m.id === id)?.name ?? id
    const names = (ids: string[]) => {
      const n = ids.map(nm)
      return n.length <= 1 ? (n[0] ?? '—') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]
    }
    const allUpdates: ProgressUpdate[] = Object.values(progress).flatMap((f) => f?.updates ?? [])

    const activeIn = (p: LabProject) => (p.startDate ?? '0000') <= to && (p.endDate ?? '9999') >= from
    const pct = (p: LabProject) => {
      if (p.progress != null) return p.progress
      const u = allUpdates.filter((x) => x.projectId === p.id && x.percent != null).sort((a, b) => b.date.localeCompare(a.date))[0]
      if (u?.percent != null) return u.percent
      return p.status === 'completed' ? 100 : undefined
    }
    const leadOf = (p: LabProject) => (p.team.length ? names(p.team) : p.pi || '—')
    const statusOf = (p: LabProject) => {
      const v = pct(p)
      const base = { active: 'In progress', completed: 'Completed', proposed: 'Proposed', 'on-hold': 'On hold' }[p.status]
      if (p.status === 'active' && v != null) return `${base} (${v}%)`
      if (p.status === 'completed' && p.endDate) return `${base}, ${showDate(p.endDate)}`
      return base
    }
    const dueOf = (p: LabProject) => (p.status === 'completed' ? showDate(p.endDate) : p.endDate && p.endDate >= t ? showDate(p.endDate) : 'To be confirmed')
    const notesOf = (p: LabProject) =>
      biMonths(from, to)
        .map((bm) => ({
          label: bm.label,
          text: allUpdates
            .filter((u) => u.projectId === p.id && u.date >= bm.from && u.date <= bm.to)
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((u) => {
              const s = [u.title, u.body].filter(Boolean).join(': ')
              return /[.!?]$/.test(s) ? s : s + '.'
            })
            .join(' '),
        }))
        .filter((x) => x.text)

    const projects = incharge.projects.filter(activeIn)
    const platforms = projects.filter((p) => p.category === 'platform')
    const competitions = projects.filter((p) => p.category === 'competition')
    const research = projects.filter((p) => !p.category || p.category === 'research')
    const pubs = incharge.publications.filter((p) => p.status !== 'idea')
    const submitted = pubs.filter((p) => ['submitted', 'under-review', 'accepted', 'published'].includes(p.status))
    const viz = incharge.visualizations.filter((v) => inP(v.date))
    const awards = incharge.achievements.filter((a) => inP(a.date)).sort((a, b) => (toISO(b.date) ?? '').localeCompare(toISO(a.date) ?? ''))
    const evIn = (e: LabEvent) => e.date >= from && e.date <= to
    const seminars = incharge.events.filter((e) => evIn(e) && ['Seminar', 'Workshop', 'Conference'].includes(e.type)).sort((a, b) => a.date.localeCompare(b.date))
    const meetings = incharge.events.filter((e) => evIn(e) && e.type === 'Meeting').sort((a, b) => a.date.localeCompare(b.date))
    const visits = incharge.events.filter((e) => evIn(e) && e.type === 'Visit').sort((a, b) => a.date.localeCompare(b.date))
    const upcoming = incharge.events.filter((e) => e.date > to).sort((a, b) => a.date.localeCompare(b.date))

    const team = members.filter((m) => m.active).sort((a, b) => Number(!!b.isIncharge) - Number(!!a.isIncharge))
    const contributions = (m: Member) => {
      const mine = (p: LabProject) => p.team.includes(m.id) || (!!m.isIncharge && !p.team.length)
      const nViz = viz.filter((v) => v.members.includes(m.id)).length
      const bits = [
        ...projects.filter(mine).map((p) => p.title),
        ...pubs.filter((p) => p.authors?.includes(m.id)).map((p) => (p.citation.length > 80 ? p.citation.slice(0, 77) + '…' : p.citation)),
        ...(nViz ? [plural(nViz, 'visualization')] : []),
        ...awards.filter((a) => a.members.includes(m.id)).map((a) => a.title),
      ]
      return bits.length ? bits.join('; ') + '.' : m.isIncharge ? 'Overall leadership of the lab.' : '—'
    }
    const open = openDays(attendance)
    const att = team.filter((m) => !m.isIncharge).map((m) => ({ m, tl: tally(attendance[m.id], from, to, t, open) }))
    const daily = att.map(({ m, tl }) => ({ m, notes: tl.notes.slice().reverse() })).filter((x) => x.notes.length)
    const onBench = (bf: string, bt: string) =>
      team.filter((m) => {
        if (m.isIncharge) return false
        const x = tally(attendance[m.id], bf, bt, t, open)
        return x.P.length + x.WFH.length + x.F.length > 0
      }).length

    const periods = biMonths(from, to).map((bm) => ({
      ...bm,
      active: incharge.projects.filter((p) => (p.startDate ?? '0000') <= bm.to && (p.endDate ?? '9999') >= bm.from && (p.category ?? 'research') === 'research').length,
      completed: incharge.projects.filter((p) => p.status === 'completed' && p.endDate && p.endDate >= bm.from && p.endDate <= bm.to).length,
      launched: incharge.projects.filter((p) => p.category === 'platform' && p.status === 'completed' && p.endDate && p.endDate >= bm.from && p.endDate <= bm.to).length,
      visits: incharge.events.filter((e) => e.type === 'Visit' && e.date >= bm.from && e.date <= bm.to).length,
      seminars: incharge.events.filter((e) => ['Seminar', 'Workshop', 'Conference'].includes(e.type) && e.date >= bm.from && e.date <= bm.to).length,
      bench: onBench(bm.from, bm.to),
    }))

    // Annex A: everything dated, in order
    const chron: { d: string; text: string }[] = [
      ...awards.filter((a) => toISO(a.date)).map((a) => ({ d: toISO(a.date)!, text: `${a.title}${a.members.length ? ` (${names(a.members)})` : ''}.` })),
      ...incharge.events.filter((e) => evIn(e) && e.type !== 'Deadline' && e.type !== 'Meeting').map((e) => ({ d: e.date, text: `${e.type === 'Visit' ? 'Visit: ' : ''}${e.title}${e.location ? `, ${e.location}` : ''}.` })),
      ...projects.filter((p) => p.status === 'completed' && p.endDate && p.endDate >= from && p.endDate <= to).map((p) => ({ d: p.endDate!, text: `${p.title} completed.` })),
      ...projects.filter((p) => p.startDate && p.startDate >= from && p.startDate <= to).map((p) => ({ d: p.startDate!, text: `${p.title} started.` })),
      ...viz.filter((v) => toISO(v.date)).map((v) => ({ d: toISO(v.date)!, text: `Visualization released: ${v.title}.` })),
    ].sort((a, b) => a.d.localeCompare(b.d))

    // Way forward: open work with dates after the period, undated open work, upcoming events, papers in preparation
    const kind = (p: LabProject) => (p.category === 'platform' ? 'Platform' : p.category === 'competition' ? 'Proposal' : 'Project')
    const ahead = [
      ...incharge.projects.filter((p) => p.status !== 'completed' && (p.endDate ?? '') > to).map((p) => ({ d: p.endDate!, work: p.title, type: kind(p) })),
      ...incharge.projects.filter((p) => p.status !== 'completed' && !p.endDate).map((p) => ({ d: '9999', work: p.title, type: kind(p) })),
      ...upcoming.map((e) => ({ d: e.date, work: e.title, type: e.type })),
      ...pubs.filter((p) => p.status === 'drafting').map((p) => ({ d: '9999', work: p.citation, type: 'Submission' })),
    ].sort((a, b) => a.d.localeCompare(b.d))

    return { names, platforms, competitions, research, pubs, submitted, viz, awards, seminars, meetings, visits, team, contributions, att, daily, periods, chron, ahead, leadOf, statusOf, dueOf, pct, notesOf }
  }, [members, progress, incharge, attendance, from, to, t])

  // Figures in the order they appear in the report
  const figList: Photo[] = [
    ...D.PHOTOS.laboratory,
    ...R.awards.flatMap((a) => a.photos ?? []),
    ...R.platforms.flatMap((p) => p.photos ?? []),
    ...R.research.flatMap((p) => p.photos ?? []),
    ...R.viz.flatMap((v) => v.photos ?? []),
    ...R.seminars.flatMap((e) => e.photos ?? []),
    ...R.visits.flatMap((e) => e.photos ?? []),
    ...D.PHOTOS.infrastructure,
  ]
  const figNo = new Map(figList.map((f, i) => [f.path, i + 1]))
  const [photoPanel, setPhotoPanel] = useState(false)
  const saveLabPhotos = (key: 'laboratory' | 'infrastructure') => (v: Photo[]) =>
    saveIncharge((f) => ({ ...f, settings: { ...(f.settings ?? {}), report: { ...(f.settings?.report ?? {}), photos: { ...(f.settings?.report?.photos ?? {}), [key]: v } } } }), 'Report photos')

  const live = R.platforms.filter((p) => p.status === 'completed' || (R.pct(p) ?? 0) >= 100).length
  const grads = R.team.filter((m) => /graduate/i.test(m.role) && !/undergraduate/i.test(m.role)).length
  const ugs = R.team.filter((m) => /undergraduate/i.test(m.role)).length
  const interns = R.team.filter((m) => /\bintern\b/i.test(m.role)).length
  const vols = R.team.filter((m) => /volunteer/i.test(m.role)).length
  const others = R.team.length - 1

  const pageCss = `
    @page { size: A4; margin: 22mm 20mm 20mm 20mm;
      @top-left { content: "${docTitle.replace(/["\\]/g, '')}"; font: 9pt 'Times New Roman', serif; }
      @bottom-left { content: "For official circulation"; font: 9pt 'Times New Roman', serif; }
      @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 9pt 'Times New Roman', serif; } }
    @page :first { @top-left { content: none } @bottom-left { content: none } @bottom-right { content: none } }
    @media print {
      .nl-toolbar { display: none !important }
      html, body { background: #fff !important }
      .rp-sheet { box-shadow: none !important; margin: 0 !important; padding: 0 !important; max-width: none !important; outline: none !important }
      .rp-break { break-before: page }
      .rp-h1, .rp-h2 { break-after: avoid }
      .rp-row, .rp-keep { break-inside: avoid }
      a { color: inherit; text-decoration: none }
    }`

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-slate-200 py-6 print:min-h-0 print:bg-white print:py-0">
      <style>{pageCss}</style>

      <div className="nl-toolbar sticky top-0 z-20 mx-auto mb-5 flex max-w-[210mm] flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-2 shadow ring-1 ring-slate-200 backdrop-blur">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <div className="mr-auto text-sm text-slate-500">
          Reporting period: <b className="text-slate-700">{periodText}</b>
        </div>
        <button onClick={() => setEditing((e) => !e)} className={'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium ring-1 ' + (editing ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'text-slate-700 ring-slate-200 hover:bg-slate-50')}>
          {editing ? <Check className="size-4" /> : <Pencil className="size-4" />} {editing ? 'Done editing' : 'Edit text'}
        </button>
        <button onClick={() => setPhotoPanel((x) => !x)} className={'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium ring-1 ' + (photoPanel ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'text-slate-700 ring-slate-200 hover:bg-slate-50')}>
          <Images className="size-4" /> Lab photos
        </button>
        <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
          <Printer className="size-4" /> Save as PDF / Print
        </button>
      </div>
      {photoPanel && (
        <div className="nl-toolbar mx-auto mb-4 max-w-[210mm] space-y-4 rounded-2xl bg-white p-4 text-sm shadow ring-1 ring-slate-200">
          <p className="text-slate-600">Photos of awards, projects, visualizations, seminars and visits are added on their own forms (Achievements, Projects, Calendar). Add photos of the lab itself here.</p>
          <div>
            <b className="text-slate-800">Section 2, the laboratory</b> (team, lab room, inauguration)
            <PhotoField value={D.PHOTOS.laboratory} onChange={saveLabPhotos('laboratory')} folder="report" />
          </div>
          <div>
            <b className="text-slate-800">Section 12, infrastructure</b> (equipment, workstations, donations)
            <PhotoField value={D.PHOTOS.infrastructure} onChange={saveLabPhotos('infrastructure')} folder="report" />
          </div>
        </div>
      )}
      {editing && <p className="nl-toolbar mx-auto mb-3 max-w-[210mm] text-center text-sm text-slate-600">Click any text to change it (for example “Submitted to” or the reference number), then save as PDF.</p>}

      <FigNo.Provider value={figNo}>
      <article
        contentEditable={editing}
        suppressContentEditableWarning
        style={serif}
        className={'rp-sheet mx-auto max-w-[210mm] bg-white px-[18mm] py-[16mm] text-[11pt] leading-[1.4] text-black shadow-xl ' + (editing ? 'outline-2 outline-offset-4 outline-brand-400 outline-dashed' : '')}
      >
        {/* ---------- Cover ---------- */}
        <section className="text-center">
          <img src={logo} alt="GeoScape Analytics Lab (GSAL) logo" className="mx-auto mt-6 h-36 w-auto" />
          <div className="mt-4 text-[14pt] font-bold uppercase">
            {LAB.name} ({LAB.short})
          </div>
          <div className="text-[11pt]">{LAB.institute}</div>
          <div className="mx-auto mt-8 border-y-[3px] border-double border-black py-2 text-[14pt] font-bold uppercase">Progress and Achievements Report</div>
          <div className="mt-4 font-bold">Reporting period: {periodText}</div>
          <div className="mx-auto mt-10 max-w-[150mm] text-left">
            <table className="w-full border-collapse text-[10.5pt]">
              <tbody>
                {[
                  ['Document title', docTitle],
                  ['Prepared by', `Office of the Director, ${LAB.name}`],
                  ['Submitted to', '[Name and designation of recipient]'],
                  ['Date of issue', long(t)],
                  ['Reference no.', `${LAB.short}/${to.slice(0, 4)}-${pad(Number(to.slice(5, 7)))}`],
                  ['Version', '1.0 (Final)'],
                  ['Classification', 'For official circulation'],
                ].map(([a, b]) => (
                  <tr key={a}>
                    <td className="w-[35%] border border-black bg-[#d9d9d9] px-2 py-1 font-bold">{a}</td>
                    <td className="border border-black px-2 py-1">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ---------- Contents ---------- */}
        <section className="rp-break pt-6">
          <H1 id="contents">Contents</H1>
          <ol className="space-y-1">
            {SECTIONS.map(([id, label], i) => (
              <li key={id} className="flex gap-3">
                <span className="w-7 text-right">{i + 1}.</span>
                <a href={`#${id}`} onClick={go(id)} className="flex-1 border-b border-dotted border-slate-400 hover:text-brand-700">
                  {label}
                </a>
              </li>
            ))}
            {[
              ['annex-a', 'Annex A: Chronology of Key Events'],
              ['approval', 'Approval and Contact'],
            ].map(([id, label]) => (
              <li key={id} className="flex gap-3">
                <span className="w-7" />
                <a href={`#${id}`} onClick={go(id)} className="flex-1 border-b border-dotted border-slate-400 hover:text-brand-700">
                  {label}
                </a>
              </li>
            ))}
          </ol>
          {figList.length > 0 && (
            <>
              <H2>List of Figures</H2>
              <ol className="space-y-0.5">
                {figList.map((f, k) => (
                  <li key={f.path} className="flex gap-3">
                    <span className="w-20">Figure {k + 1}</span>
                    <span className="flex-1">{f.caption || 'Photograph'}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>

        <section className="rp-break pt-6">
          {/* ---------- 1 ---------- */}
          <H1 id="executive-summary" n={num('executive-summary')}>
            Executive Summary
          </H1>
          <P>
            This report summarises the work of the {LAB.name} ({LAB.short}), {LAB.institute.replace(', Lahore', '')}, from {long(from)} to {long(to)}. It consolidates the lab’s records for this period and is submitted to demonstrate what the lab has delivered and to request continued institutional recognition and support.
          </P>
          <P>
            In this period, {LAB.short} has worked on {plural(R.platforms.length, 'digital platform and tool', 'digital platforms and tools')}, carried out {plural(R.research.length, 'research project')}, submitted {plural(R.submitted.length, 'article, chapter or abstract', 'articles, chapters and abstracts')}, produced {plural(R.viz.length, 'visualization')} and hosted {plural(R.visits.length, 'institutional visit')}.
            {R.awards.length > 0 && ` The lab’s work received ${plural(R.awards.length, 'recognition')}: ${R.awards.map((a) => a.title).join('; ')}.`}
          </P>
          <H2>Principal outcomes</H2>
          <ul className="mb-3 list-disc space-y-1.5 pl-6 text-justify">
            <li>
              <b>Recognition:</b> {R.awards.length ? R.awards.map((a) => a.title).join('; ') : 'none recorded in this period'}.
            </li>
            <li>
              <b>Platforms:</b> {plural(R.platforms.length, 'digital platform and tool', 'digital platforms and tools')}
              {R.platforms.length ? `, of which ${live} ${live === 1 ? 'is' : 'are'} live, shipped or completed and ${R.platforms.length - live} in development, including ${R.platforms.slice(0, 3).map((p) => p.title).join(', ')}` : ''}.
            </li>
            <li>
              <b>Research:</b> {R.research.length ? R.research.slice(0, 6).map((p) => p.title).join('; ') : 'no research projects recorded'}.
            </li>
            <li>
              <b>Scholarly output:</b> {plural(R.submitted.length, 'article, chapter or abstract', 'articles, chapters and abstracts')} submitted{R.pubs.length > R.submitted.length ? `, with ${R.pubs.length - R.submitted.length} more in preparation` : ''}.
            </li>
            <li>
              <b>Engagement:</b> {plural(R.visits.length, 'institutional visit')} hosted and {plural(R.seminars.length, 'seminar, workshop or conference', 'seminars, workshops and conferences')} attended.
            </li>
            <li>
              <b>Team:</b> {plural(others, 'researcher, intern or volunteer', 'researchers, interns and volunteers')} (plus the Director), with attendance and daily progress recorded on the {LAB.short} Progress Dashboard.
            </li>
          </ul>
          <H2>How this report is organized</H2>
          <P>Sections 3 to 15 summarize the lab’s record in tables. Sections 4 to 11 give a detailed account of each award, platform, project, publication, visualization, event, visit and team member. Annex A lists key events in date order. All figures are taken from the lab’s own records on the {LAB.short} Progress Dashboard.</P>

          {/* ---------- 2 ---------- */}
          <H1 id="background" n={num('background')}>
            Background of the Laboratory
          </H1>
          {D.BACKGROUND.map((x) => (
            <P key={x.slice(0, 24)}>{x}</P>
          ))}
          <Figures photos={D.PHOTOS.laboratory} />
          <H2>{num('background')}.1 Research themes</H2>
          <Table head={['Theme', 'Work undertaken']} widths={['30%', '70%']} rows={D.RESEARCH_THEMES} />

          {/* ---------- 3 ---------- */}
          <H1 id="at-a-glance" n={num('at-a-glance')}>
            Summary of Achievements at a Glance
          </H1>
          <Table
            head={['Indicator', `Count (${periodShort})`]}
            widths={['62%', '38%']}
            rows={[
              ['Digital platforms and tools developed', R.platforms.length ? `${R.platforms.length} (${live} live, shipped or completed; ${R.platforms.length - live} in development)` : '0'],
              ['Research projects active or closed', R.research.length],
              ['Articles, chapters and abstracts submitted', R.submitted.length],
              ['Visualizations and animations produced', R.viz.length],
              ['Competitions and proposals entered', R.competitions.length],
              ['Recognitions and awards', R.awards.length],
              ['External seminars, workshops and conferences attended', R.seminars.length],
              ['Institutional visits hosted', R.visits.length],
              ['Internal lab meetings', R.meetings.length],
              ['Researchers, interns and volunteers', `${others} (plus the Director)`],
            ]}
          />
          {R.competitions.length > 0 && <P>The competitions and proposals counted above are: {R.competitions.map((c) => c.title).join('; ')}.</P>}
          <H2>{num('at-a-glance')}.1 Indicators by reporting period</H2>
          <Table
            head={['Indicator', ...R.periods.map((p) => p.label)]}
            rows={[
              ['Projects active or closed', ...R.periods.map((p) => p.active || '—')],
              ['Projects completed', ...R.periods.map((p) => p.completed || '—')],
              ['Platforms launched', ...R.periods.map((p) => p.launched || '—')],
              ['Institutional visits hosted', ...R.periods.map((p) => p.visits || '—')],
              ['Seminars, workshops and conferences', ...R.periods.map((p) => p.seminars || '—')],
              ['Researchers on the bench', ...R.periods.map((p) => p.bench || '—')],
            ]}
          />
          <P>Counts are as recorded for each period and should not be added across periods, because ongoing items are counted in every period in which they were active.</P>

          {/* ---------- 4 ---------- */}
          <H1 id="recognition" n={num('recognition')}>
            Recognition and Awards
          </H1>
          {R.awards.length ? (
            <>
              <Table head={['Date', 'Recognition', 'Details']} widths={['18%', '30%', '52%']} rows={R.awards.map((a) => [showDate(a.date), a.title, [a.details, a.members.length ? `Lead: ${R.names(a.members)}.` : ''].filter(Boolean).join(' ')])} />
              {R.awards.map((a, i) => (
                <div key={a.id} className="rp-keep">
                  <H2>
                    {num('recognition')}.{i + 1} {a.title}
                  </H2>
                  <ItemStrip lead={R.names(a.members)} status="Achieved" due={showDate(a.date)} progress="100%" />
                  {a.details && <P>{a.details}</P>}
                  <Figures photos={a.photos} />
                </div>
              ))}
            </>
          ) : (
            <None what="awards or recognitions" />
          )}
          <H2>
            {num('recognition')}.{R.awards.length + 1} Competitions and proposals entered
          </H2>
          {R.competitions.length ? (
            <>
              <P>The lab entered the following competitions and funding calls, each led by the person shown.</P>
              <Table head={['Entry', 'Lead', 'Details']} widths={['30%', '22%', '48%']} rows={R.competitions.map((c) => [c.title, R.leadOf(c), [c.description, c.funder ? `Funder: ${c.funder}.` : '', R.statusOf(c) + '.'].filter(Boolean).join(' ')])} />
            </>
          ) : (
            <None what="competitions or proposals" />
          )}

          {/* ---------- 5 ---------- */}
          <H1 id="platforms" n={num('platforms')}>
            Digital Platforms and Tools
          </H1>
          <P>The lab has prioritized tools that make satellite-derived information usable by people who are not remote sensing specialists.</P>
          {R.platforms.length ? (
            <>
              <Table head={['Platform / tool', 'Description', 'Lead', 'Status']} widths={['20%', '44%', '18%', '18%']} rows={R.platforms.map((p) => [p.title, p.description ?? '—', R.leadOf(p), R.statusOf(p)])} />
              <P>The following sub-sections give a profile of each platform, drawn from the lab’s records over the reporting period.</P>
              {R.platforms.map((p, i) => (
                <ProjectProfile key={p.id} n={`${num('platforms')}.${i + 1}`} p={p} R={R} />
              ))}
            </>
          ) : (
            <None what="digital platforms or tools (projects marked “Digital platform / tool”)" />
          )}

          {/* ---------- 6 ---------- */}
          <H1 id="research" n={num('research')}>
            Research Projects
          </H1>
          {R.research.length ? (
            <>
              <P>The table shows the status of research projects as last reported ({monthYear(to)}).</P>
              <Table head={['Project', 'Scope and key details', 'Lead', 'Status']} widths={['22%', '44%', '16%', '18%']} rows={R.research.map((p) => [p.title, [p.scope, p.description, p.funder ? `Funded by ${p.funder}.` : ''].filter(Boolean).join(' · '), R.leadOf(p), R.statusOf(p)])} />
              <P>Where a recorded due date has passed or is missing for ongoing work, the profiles below show the date as “to be confirmed”.</P>
              {R.research.map((p, i) => (
                <ProjectProfile key={p.id} n={`${num('research')}.${i + 1}`} p={p} R={R} />
              ))}
            </>
          ) : (
            <None what="research projects" />
          )}

          {/* ---------- 7 ---------- */}
          <H1 id="publications" n={num('publications')}>
            Publications, Chapters and Abstracts
          </H1>
          {R.pubs.length ? (
            <>
              <Table head={['Title', 'Author(s)', 'Type', 'Status']} widths={['44%', '22%', '16%', '18%']} firstBold={false} rows={R.pubs.map((p) => [p.citation, p.authors?.length ? R.names(p.authors) : '—', p.type ?? '—', PUB_STATUS[p.status] + (p.year ? `, ${p.year}` : '')])} />
              <P>
                In total, {plural(R.submitted.length, 'distinct item has', 'distinct items have')} been submitted
                {R.pubs.length > R.submitted.length ? ` and ${R.pubs.length - R.submitted.length} ${R.pubs.length - R.submitted.length === 1 ? 'is' : 'are'} in preparation` : ''}. The sub-sections below describe each item.
              </P>
              {R.pubs.map((p, i) => (
                <div key={p.id} className="rp-keep">
                  <H2>
                    {num('publications')}.{i + 1} {p.citation.length > 110 ? p.citation.slice(0, 107) + '…' : p.citation}
                    {p.type ? ` (${p.type})` : ''}
                  </H2>
                  <ItemStrip lead={p.authors?.length ? R.names(p.authors) : '—'} status={PUB_STATUS[p.status]} due={p.year ?? '—'} progress={['accepted', 'published'].includes(p.status) ? '100%' : '—'} />
                  {p.link && <P>→ {p.link.replace(/^https?:\/\//, '')}</P>}
                </div>
              ))}
            </>
          ) : (
            <None what="publications, chapters or abstracts" />
          )}

          {/* ---------- 8 ---------- */}
          <H1 id="visualizations" n={num('visualizations')}>
            Visualizations and Knowledge Products
          </H1>
          <P>{LAB.short} produces maps and animations that communicate national-scale findings to a general audience; each is a lab product.</P>
          {R.viz.length ? (
            <>
              <Table head={['Visualization', 'Lead', 'Period']} widths={['58%', '24%', '18%']} firstBold={false} rows={R.viz.map((v) => [v.title, v.members.length ? R.names(v.members) : '—', showDate(v.date)])} />
              {R.viz.map((v, i) => (
                <div key={v.id} className="rp-keep">
                  <H2>
                    {num('visualizations')}.{i + 1} {v.title}
                  </H2>
                  <P>
                    <b>Lead:</b> {v.members.length ? R.names(v.members) : '—'}. <b>Period:</b> {showDate(v.date)}.
                  </P>
                  {v.details && <P>{v.details}</P>}
                  {v.link && <P>→ {v.link.replace(/^https?:\/\//, '')}</P>}
                  <Figures photos={v.photos} />
                </div>
              ))}
            </>
          ) : (
            <None what="visualizations" />
          )}

          {/* ---------- 9 ---------- */}
          <H1 id="seminars" n={num('seminars')}>
            Seminars, Workshops and Outreach
          </H1>
          {R.seminars.length || R.meetings.length ? (
            <>
              <Table
                head={['Date', 'Event', 'Role and outcome']}
                widths={['18%', '32%', '50%']}
                rows={[
                  ...R.seminars.map((e) => [showDate(e.date), `${e.type}: ${e.title}`, [e.details, e.location].filter(Boolean).join('. ') || (e.attendees.length ? `Attended by ${R.names(e.attendees)}.` : 'Attended by the team.')]),
                  ...(R.meetings.length ? [[periodShort, 'Internal lab meetings', `${plural(R.meetings.length, 'lab meeting')} held: ${R.meetings.map((m) => m.title).join('; ')}.`]] : []),
                ]}
              />
              {R.seminars.map((e, i) => (
                <div key={e.id} className="rp-keep">
                  <H2>
                    {num('seminars')}.{i + 1} {e.type}: {e.title}
                  </H2>
                  <P>
                    On {long(e.date)}
                    {e.location ? `, at ${e.location},` : ''} {e.attendees.length ? R.names(e.attendees) : 'the team'} took part in “{e.title}”.{e.details ? ` ${e.details}` : ''}
                  </P>
                  <Figures photos={e.photos} />
                </div>
              ))}
            </>
          ) : (
            <None what="seminars, workshops or conferences (Calendar events of type Seminar, Workshop or Conference)" />
          )}

          {/* ---------- 10 ---------- */}
          <H1 id="visitors" n={num('visitors')}>
            Institutional Engagement and Visitors
          </H1>
          <P>{LAB.short} has hosted representatives of universities, government bodies and research institutions, opening routes to collaboration.</P>
          {R.visits.length ? <Table head={['Date', 'Visitor', 'Purpose and outcome']} widths={['18%', '40%', '42%']} rows={R.visits.map((e) => [showDate(e.date), e.title, e.details || '—'])} /> : <None what="institutional visits (Calendar events of type Visit)" />}
          {R.visits.map((e) => (
            <Figures key={e.id} photos={e.photos} />
          ))}

          {/* ---------- 11 ---------- */}
          <H1 id="team" n={num('team')}>
            Team and Human Resources
          </H1>
          <Table head={['Name', 'Position', 'Principal contributions']} widths={['24%', '24%', '52%']} rows={R.team.map((m) => [m.name, m.isIncharge ? 'Director' : m.role, R.contributions(m)])} />
          <P>
            As of {long(to)} the active research team comprises the Director
            {[grads && plural(grads, 'graduate researcher'), ugs && plural(ugs, 'undergraduate researcher'), interns && plural(interns, 'intern'), vols && plural(vols, 'volunteer researcher')].filter(Boolean).map((x, i, arr) => (i === arr.length - 1 && arr.length > 0 ? ` and ${x}` : `, ${x}`))}.
          </P>
          <H2>{num('team')}.1 Attendance</H2>
          <Table
            head={['Name', 'Present', 'Work from home', 'Field survey', 'Leave', 'Absent', 'Attendance']}
            widths={['30%', '11%', '13%', '12%', '10%', '10%', '14%']}
            rows={R.att.filter(({ tl }) => tl.P.length + tl.WFH.length + tl.F.length + tl.L.length + tl.A.length > 0).map(({ m, tl }) => [m.name, tl.P.length, tl.WFH.length, tl.F.length, tl.L.length, tl.A.length, attendanceRate(tl) != null ? `${attendanceRate(tl)}%` : '—'])}
          />
          <P>Attendance is marked daily on the {LAB.short} Progress Dashboard; “Attendance” is the share of working days present in the lab, working from home or on field survey.</P>
          <H2>{num('team')}.2 Daily progress</H2>
          {R.daily.length ? (
            R.daily.map(({ m, notes }) => (
              <div key={m.id} className="rp-keep">
                <P>
                  <b>{m.name}</b> ({plural(notes.length, 'day')} reported):{' '}
                  {notes
                    .slice(0, 8)
                    .map((x) => `${new Date(x.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: ${x.note.replace(/\s*\n\s*/g, '; ').replace(/[.;]\s*$/, '')}`)
                    .join('; ')}
                  {notes.length > 8 ? `; and ${notes.length - 8} more days.` : '.'}
                </P>
              </div>
            ))
          ) : (
            <None what="daily progress entries" />
          )}

          {/* ---------- 12 ---------- */}
          <H1 id="infrastructure" n={num('infrastructure')}>
            Infrastructure, Support and Partnerships
          </H1>
          <Table head={['Item', 'Details']} widths={['25%', '75%']} rows={D.INFRASTRUCTURE} />
          <Figures photos={D.PHOTOS.infrastructure} />
          <H2>{num('infrastructure')}.1 Donations</H2>
          <P>{D.DONATIONS}</P>
          <H2>{num('infrastructure')}.2 Founding supporter</H2>
          <P>{D.FOUNDING_SUPPORTER}</P>

          {/* ---------- 13 ---------- */}
          <H1 id="collaboration" n={num('collaboration')}>
            Collaboration and Partnerships
          </H1>
          <P>{LAB.short}’s outputs (open datasets, decision-support platforms and national-scale maps) are designed to be used by organisations beyond the lab. This section records the collaborations undertaken so far, the institutional data sources on which the lab’s work already depends, and the framework within which the lab proposes to formalise partnerships.</P>
          <H2>{num('collaboration')}.1 Collaboration to date</H2>
          <P>{LAB.short} has engaged {D.COLLABORATIONS.length} organisations and individuals across academic, public-sector, non-governmental, philanthropic, private-sector and technology categories.</P>
          <Table head={['Organisation', 'Sector', 'Nature of engagement', 'Period']} widths={['28%', '18%', '40%', '14%']} rows={D.COLLABORATIONS} />
          <H2>{num('collaboration')}.2 Institutional data sources in use</H2>
          <P>The lab’s models already depend on data from the following organisations. These are data sources and not formal agreements; they show where institutional partnerships would add the most value.</P>
          <Table head={['Organisation / source', 'Data used', 'Used in']} widths={['38%', '32%', '30%']} rows={D.DATA_SOURCES} />
          <H2>{num('collaboration')}.3 Proposed collaboration framework</H2>
          <P>The table sets out the categories of partner with which {LAB.short} proposes to work, what the lab can contribute and what it seeks in return. Named organisations are examples for discussion; no agreements are implied.</P>
          <Table head={['Partner category', 'Examples', `${LAB.short} can offer`, `${LAB.short} seeks`]} widths={['20%', '30%', '25%', '25%']} rows={D.FRAMEWORK} />
          <H2>{num('collaboration')}.4 Priority areas for partnership</H2>
          <Table head={['Theme', `${LAB.short} assets`, 'Suggested partner types']} widths={['26%', '38%', '36%']} rows={D.PRIORITY_AREAS} />
          <H2>{num('collaboration')}.5 Modes of engagement</H2>
          <ul className="mb-3 list-disc space-y-1 pl-6">
            {D.MODES.map(([a, b]) => (
              <li key={a}>
                <b>{a}</b>
                {b.startsWith(',') ? '' : ' '}
                {b}
              </li>
            ))}
          </ul>

          {/* ---------- 14 ---------- */}
          <H1 id="support" n={num('support')}>
            Support Required and Requests for Consideration
          </H1>
          <P>{LAB.short}’s models are only as good as the data they are validated against. The lab seeks the following support.</P>
          <Table head={['No.', 'Request']} widths={['8%', '92%']} firstBold={false} rows={D.SUPPORT_REQUESTS.map((r, i) => [i + 1, r])} />

          {/* ---------- 15 ---------- */}
          <H1 id="way-forward" n={num('way-forward')}>
            Way Forward
          </H1>
          {R.ahead.length ? (
            <Table
              head={['Timeline', 'Planned work', 'Type']}
              widths={['22%', '58%', '20%']}
              rows={Object.entries(
                R.ahead.reduce<Record<string, { work: string[]; type: Set<string> }>>((acc, x) => {
                  const k = x.d === '9999' ? 'Ongoing (date to be confirmed)' : monthYear(x.d)
                  acc[k] ??= { work: [], type: new Set() }
                  acc[k].work.push(x.work)
                  acc[k].type.add(x.type)
                  return acc
                }, {}),
              ).map(([k, v]) => [k, v.work.join('; '), [...v.type].join(' / ')])}
            />
          ) : (
            <None what="planned items" />
          )}

          {/* ---------- Annex A ---------- */}
          <H1 id="annex-a">Annex A: Chronology of Key Events</H1>
          {R.chron.length ? (
            <Table
              head={['Date', 'Event']}
              widths={['22%', '78%']}
              rows={Object.entries(
                R.chron.reduce<Record<string, string[]>>((acc, x) => {
                  ;(acc[x.d] ??= []).push(x.text)
                  return acc
                }, {}),
              ).map(([d, list]) => [long(d), list.join(' ')])}
            />
          ) : (
            <None what="dated events" />
          )}

          {/* ---------- Approval and contact ---------- */}
          <H1 id="approval">Approval and Contact</H1>
          <P>Submitted for the kind consideration of the recipient. The lab remains committed to building open, validated, national-scale geospatial datasets for Pakistan.</P>
          <table className="rp-keep mb-4 w-full border-collapse text-[10.5pt]">
            <thead>
              <tr>
                <th className="w-1/2 border border-black bg-[#d9d9d9] px-2 py-1 text-left">Prepared and submitted by</th>
                <th className="w-1/2 border border-black bg-[#d9d9d9] px-2 py-1 text-left">Received / approved by</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                {[
                  [LAB.incharge, `Director, ${LAB.name}`],
                  ['[Name]', '[Designation]'],
                ].map(([a, b], i) => (
                  <td key={i} className="border border-black px-2 pt-10 pb-2 align-top">
                    ______________________________
                    <br />
                    {a}
                    <br />
                    {b}
                    <br />
                    <br />
                    Date: ____________________
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <table className="w-full border-collapse text-[10.5pt]">
            <tbody>
              {[
                ['Email', D.CONTACT.email],
                ['Website', D.CONTACT.website],
                ['Address', D.CONTACT.address],
              ].map(([a, b]) => (
                <tr key={a}>
                  <td className="w-[22%] border border-black bg-[#d9d9d9] px-2 py-1 font-bold">{a}</td>
                  <td className="border border-black px-2 py-1">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </article>
      </FigNo.Provider>
    </div>
  )
}
