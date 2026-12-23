import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Printer, Check } from 'lucide-react'
import logo from '../assets/gsal-logo-site.png'
import { GROUPS, LAB } from '../lib/config'
import { shortName, useStore } from '../lib/store'
import { currentWork, parsePeriod } from '../lib/ask'
import type { ProgressUpdate } from '../lib/types'

const fmt = (d?: string, long = false) =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', long ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' }) : ''

function issueName(from: string, to: string) {
  const a = new Date(from + 'T00:00:00'), b = new Date(to + 'T00:00:00')
  const m = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long' })
  if (a.getFullYear() === b.getFullYear()) return a.getMonth() === b.getMonth() ? `${m(a)} ${a.getFullYear()}` : `${m(a)} – ${m(b)} ${b.getFullYear()}`
  return `${m(a)} ${a.getFullYear()} – ${m(b)} ${b.getFullYear()}`
}

const serif = { fontFamily: "Georgia, Cambria, 'Times New Roman', serif" }

function H2({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="nl-avoid mt-9 mb-4 flex items-baseline gap-3 border-b-2 border-navy-900 pb-1.5 text-[1.45rem] font-bold text-navy-900" style={serif}>
      <span className="text-sm font-semibold tracking-widest text-brand-600">{String(n).padStart(2, '0')}</span>
      {children}
    </h2>
  )
}

export default function Newsletter() {
  const { members, progress, incharge, attendance } = useStore()
  const [sp] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const def = parsePeriod('last 2 months', 60)
  const from = sp.get('from') || def.from
  const to = sp.get('to') || def.to
  const inP = (d?: string) => !!d && d >= from && d <= to
  const t = new Date().toISOString().slice(0, 10)

  const data = useMemo(() => {
    const active = members.filter((m) => m.active && !m.isIncharge)
    const people = active
      .map((m) => {
        const all = progress[m.id]?.updates ?? []
        const done = all.filter((u) => inP(u.date) && u.status !== 'in-progress').sort((a, b) => a.date.localeCompare(b.date))
        const ongoing = currentWork(progress[m.id]).filter((u) => u.status === 'in-progress')
        const daily = Object.entries(attendance[m.id]?.days ?? {})
          .filter(([d, r]) => inP(d) && r?.note?.trim())
          .map(([d, r]) => ({ date: d, note: r.note!.trim() }))
          .sort((a, b) => b.date.localeCompare(a.date))
        return { m, done, ongoing, daily, profile: progress[m.id]?.profile }
      })
      .filter((p) => p.done.length || p.ongoing.length || p.daily.length)
    const projects = incharge.projects.filter((p) => p.status === 'active' || (p.status === 'completed' && (!p.endDate || inP(p.endDate)))).sort((a, b) => Number(b.priority === 'highest') - Number(a.priority === 'highest'))
    const events = incharge.events.filter((e) => inP(e.date)).sort((a, b) => a.date.localeCompare(b.date))
    const upcoming = incharge.events.filter((e) => e.date > t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
    const achievements = incharge.achievements.filter((a) => !a.date || inP(a.date))
    const pubs = incharge.publications.filter((p) => ['submitted', 'under-review', 'accepted', 'published'].includes(p.status))
    const viz = incharge.visualizations
    const tasksDone = incharge.tasks.filter((x) => x.status === 'done' && inP(x.createdAt.slice(0, 10))).length
    const totalDone = people.reduce((s, p) => s + p.done.length + p.daily.length, 0)
    return { active, people, projects, events, upcoming, achievements, pubs, viz, tasksDone, totalDone }
  }, [members, progress, incharge, attendance, from, to])

  const name = (id: string) => members.find((m) => m.id === id)?.name ?? id
  const proj = (u: ProgressUpdate) => incharge.projects.find((p) => p.id === u.projectId)?.title
  const issue = issueName(from, to)
  const sections = [
    data.projects.length && 'Research Projects',
    data.people.length && 'Team Highlights',
    data.achievements.length && 'Achievements & Recognition',
    data.pubs.length && 'Publications',
    data.viz.length && 'Maps & Visualizations',
    (data.events.length || data.upcoming.length) && 'Events & Upcoming',
  ].filter(Boolean) as string[]
  let n = 0

  return (
    <div className="min-h-screen bg-slate-200 py-6 print:min-h-0 print:bg-white print:py-0">
      <style>{`@page{size:A4;margin:14mm} @media print{.nl-toolbar{display:none!important} .nl-sheet{box-shadow:none!important;margin:0!important;padding:0!important;max-width:none!important} .nl-avoid{break-inside:avoid} html{font-size:15px} html,body{background:#fff!important} h2,h3{break-after:avoid}}`}</style>

      {/* toolbar (not printed) */}
      <div className="nl-toolbar sticky top-0 z-20 mx-auto mb-5 flex max-w-[860px] flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-2 shadow ring-1 ring-slate-200 backdrop-blur">
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">
          <ArrowLeft className="size-4" /> Dashboard
        </Link>
        <div className="mr-auto text-sm text-slate-500">
          <span className="hidden sm:inline">Period: </span>
          <b className="text-slate-700">
            {fmt(from)} {from.slice(0, 4)} – {fmt(to)} {to.slice(0, 4)}
          </b>
        </div>
        <button onClick={() => setEditing((e) => !e)} className={'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium ring-1 ' + (editing ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'text-slate-700 ring-slate-200 hover:bg-slate-50')}>
          {editing ? <Check className="size-4" /> : <Pencil className="size-4" />} {editing ? 'Done editing' : 'Edit text'}
        </button>
        <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
          <Printer className="size-4" /> Save as PDF / Print
        </button>
      </div>
      {editing && <p className="nl-toolbar mx-auto mb-3 max-w-[860px] text-center text-sm text-slate-600">Click any text in the newsletter to change it, then save as PDF.</p>}

      <article
        contentEditable={editing}
        suppressContentEditableWarning
        className={'nl-sheet mx-auto max-w-[860px] bg-white px-8 py-10 text-[15px] leading-relaxed text-slate-800 shadow-xl sm:px-14 ' + (editing ? 'outline-2 outline-offset-4 outline-brand-400 outline-dashed' : '')}
      >
        {/* Masthead */}
        <header>
          <div className="h-1.5 bg-gradient-to-r from-navy-900 via-brand-700 to-brand-500" />
          <div className="flex items-center gap-5 border-b border-slate-300 py-5">
            <img src={logo} alt="GeoScape Analytics Lab (GSAL) logo" className="h-28 w-auto shrink-0 object-contain" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold tracking-[0.3em] text-brand-700 uppercase">Newsletter</div>
              <h1 className="text-[2.1rem] leading-tight font-bold text-navy-900" style={serif}>
                {LAB.name} ({LAB.short})
              </h1>
              <div className="text-sm text-slate-600">{LAB.institute}</div>
            </div>
            <div className="hidden shrink-0 border-l border-slate-300 pl-5 text-right text-sm sm:block">
              <div className="font-semibold text-navy-900" style={serif}>{issue}</div>
              <div className="text-slate-500">Published {fmt(t, true)}</div>
              <div className="text-slate-500">Est. {LAB.established}</div>
            </div>
          </div>
          <div className="flex justify-between border-b-4 border-double border-slate-300 py-1.5 text-xs tracking-wide text-slate-500 uppercase sm:hidden">
            <span>{issue}</span>
            <span>Published {fmt(t, true)}</span>
          </div>
        </header>

        {/* Lead + contents */}
        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_210px]">
          <div>
            <h2 className="text-xl font-bold text-navy-900" style={serif}>
              From the Lab
            </h2>
            <p className="mt-2 first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:leading-none first-letter:font-bold first-letter:text-navy-900" style={serif}>
              Between {fmt(from, true)} and {fmt(to, true)}, members of the {LAB.name} reported <b>{data.totalDone}</b> pieces of work
              {data.people.reduce((s, p) => s + p.ongoing.length, 0) > 0 && (
                <>
                  , with <b>{data.people.reduce((s, p) => s + p.ongoing.length, 0)}</b> more still in progress
                </>
              )}
              , across <b>{data.projects.filter((p) => p.status === 'active').length}</b> active research projects. This issue brings together the lab’s research projects, the work of each team member, recognition received and what lies ahead.
            </p>
          </div>
          <aside className="nl-avoid self-start rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200">
            <div className="text-xs font-bold tracking-widest text-brand-700 uppercase">In this issue</div>
            <ol className="mt-2 space-y-1 text-sm">
              {sections.map((s, i) => (
                <li key={s} className="flex gap-2">
                  <span className="font-semibold text-brand-600">{String(i + 1).padStart(2, '0')}</span> {s}
                </li>
              ))}
            </ol>
          </aside>
        </div>

        {/* At a glance */}
        <div className="nl-avoid mt-7 grid grid-cols-2 overflow-hidden rounded-lg bg-navy-900 text-white sm:grid-cols-5">
          {[
            [data.active.length, 'Team members'],
            [data.projects.filter((p) => p.status === 'active').length, 'Active projects'],
            [data.totalDone, 'Work items reported'],
            [data.achievements.length, 'Achievements'],
            [data.pubs.length + data.viz.length, 'Papers & maps'],
          ].map(([v, l]) => (
            <div key={l as string} className="border-white/10 px-4 py-3 text-center sm:border-l first:sm:border-l-0">
              <div className="text-3xl font-bold" style={serif}>{v}</div>
              <div className="text-xs tracking-wide text-brand-200 uppercase">{l}</div>
            </div>
          ))}
        </div>

        {data.projects.length > 0 && (
          <>
            <H2 n={++n}>Research Projects</H2>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.projects.map((p) => (
                <div key={p.id} className="nl-avoid border-l-4 border-brand-600 bg-slate-50 px-4 py-3">
                  <div className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
                    {p.scope} · {p.status === 'active' ? 'Ongoing' : 'Completed'}
                    {p.priority === 'highest' ? ' · Priority' : ''}
                  </div>
                  <div className="mt-0.5 font-bold text-navy-900" style={serif}>{p.title}</div>
                  {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
                  <div className="mt-1.5 text-sm text-slate-600">
                    {p.funder && <>Funded by {p.funder}. </>}
                    {p.team.length ? <>Team: {p.team.map(name).join(', ')}.</> : p.pi ? <>Led by {p.pi}.</> : null}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {data.people.length > 0 && (
          <>
            <H2 n={++n}>Team Highlights</H2>
            {GROUPS.map((g) => {
              const ppl = data.people.filter((p) => p.m.group === g.key)
              if (!ppl.length) return null
              return (
                <div key={g.key} className="mb-2">
                  <h3 className="mt-5 mb-3 text-xs font-bold tracking-[0.2em] text-slate-500 uppercase">{g.label}</h3>
                  <div className="space-y-5">
                    {ppl.map(({ m, done, ongoing, daily, profile }) => (
                      <div key={m.id} className="nl-avoid border-b border-slate-200 pb-4 last:border-0">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <div className="text-lg font-bold text-navy-900" style={serif}>{m.name}</div>
                          <div className="text-sm text-slate-500">{m.role}</div>
                        </div>
                        {profile?.researchTitle && <div className="text-sm text-slate-600 italic" style={serif}>{profile.researchTitle}</div>}
                        {daily.length > 0 && (
                          <div className="mt-2">
                            <div className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                              Daily progress <span className="font-medium text-slate-400 normal-case">· {daily.length} day{daily.length === 1 ? '' : 's'} reported</span>
                            </div>
                            <ul className="mt-1 space-y-1 text-sm">
                              {daily.slice(0, 12).map((x) => (
                                <li key={x.date} className="flex gap-2">
                                  <span className="w-14 shrink-0 text-slate-400 tabular-nums">{fmt(x.date)}</span>
                                  <span>{x.note}</span>
                                </li>
                              ))}
                              {daily.length > 12 && <li className="pl-16 text-slate-400 italic">and {daily.length - 12} more days</li>}
                            </ul>
                          </div>
                        )}
                        <div className={'mt-2 grid gap-x-8 gap-y-2 ' + (done.length && ongoing.length ? 'sm:grid-cols-2' : '')}>
                          {done.length > 0 && (
                            <div>
                              <div className="text-xs font-bold tracking-wide text-emerald-700 uppercase">{done.every((u) => u.status === 'completed') ? 'Completed' : 'Work reported'}</div>
                              <ul className="mt-1 space-y-1 text-sm">
                                {done.map((u) => (
                                  <li key={u.id} className="flex gap-2">
                                    <span className="w-14 shrink-0 text-slate-400 tabular-nums">{fmt(u.date)}</span>
                                    <span>
                                      {u.title}
                                      {u.statusLabel && u.statusLabel.toLowerCase() !== 'completed' && <span className="text-slate-500"> — {u.statusLabel}</span>}
                                      {proj(u) && <span className="text-slate-500"> ({proj(u)})</span>}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {ongoing.length > 0 && (
                            <div>
                              <div className="text-xs font-bold tracking-wide text-brand-700 uppercase">In progress</div>
                              <ul className="mt-1 space-y-1 text-sm">
                                {ongoing.map((u) => (
                                  <li key={u.id} className="flex gap-2">
                                    <span className="w-14 shrink-0 font-semibold text-brand-700 tabular-nums">{u.percent != null ? `${u.percent}%` : '•'}</span>
                                    <span>
                                      {u.title}
                                      {proj(u) && <span className="text-slate-500"> ({proj(u)})</span>}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </>
        )}

        {data.achievements.length > 0 && (
          <>
            <H2 n={++n}>Achievements &amp; Recognition</H2>
            <ul className="space-y-2">
              {data.achievements.map((a) => (
                <li key={a.id} className="nl-avoid flex gap-3 bg-amber-50 px-4 py-3">
                  <span className="text-xl">🏆</span>
                  <div>
                    <div className="font-semibold text-navy-900" style={serif}>{a.title}</div>
                    <div className="text-sm text-slate-600">
                      {a.members.map(name).join(', ')}
                      {a.date && ` · ${fmt(a.date, true)}`}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {data.pubs.length > 0 && (
          <>
            <H2 n={++n}>Publications</H2>
            <ol className="list-decimal space-y-2 pl-6 text-sm">
              {data.pubs.map((p) => (
                <li key={p.id} className="nl-avoid">
                  {p.citation} <span className="text-slate-500 capitalize">[{p.status.replace('-', ' ')}]</span>
                </li>
              ))}
            </ol>
          </>
        )}

        {data.viz.length > 0 && (
          <>
            <H2 n={++n}>Maps &amp; Visualizations</H2>
            <ul className="grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
              {data.viz.map((v) => (
                <li key={v.id} className="nl-avoid">
                  <span className="font-medium text-navy-900">{v.title}</span>
                  <span className="text-slate-500"> — {v.members.map((id) => shortName(name(id))).join(', ')}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        {(data.events.length > 0 || data.upcoming.length > 0) && (
          <>
            <H2 n={++n}>Events &amp; Upcoming</H2>
            <div className="grid gap-6 sm:grid-cols-2">
              {data.events.length > 0 && (
                <div>
                  <div className="text-xs font-bold tracking-wide text-slate-500 uppercase">During this period</div>
                  <ul className="mt-1 space-y-1.5 text-sm">
                    {data.events.map((e) => (
                      <li key={e.id} className="flex gap-2">
                        <span className="w-14 shrink-0 text-slate-400">{fmt(e.date)}</span> {e.title} <span className="text-slate-500">({e.type})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {data.upcoming.length > 0 && (
                <div>
                  <div className="text-xs font-bold tracking-wide text-brand-700 uppercase">Coming up</div>
                  <ul className="mt-1 space-y-1.5 text-sm">
                    {data.upcoming.map((e) => (
                      <li key={e.id} className="flex gap-2">
                        <span className="w-14 shrink-0 font-semibold text-brand-700">{fmt(e.date)}</span> {e.title} <span className="text-slate-500">({e.type})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <footer className="nl-avoid mt-10 border-t-4 border-double border-slate-300 pt-4 text-center text-xs text-slate-500">
          <div className="font-semibold text-navy-900" style={serif}>
            {LAB.name} ({LAB.short}) · Established {LAB.established}
          </div>
          <div>
            {LAB.institute} · Lab Incharge: {LAB.incharge}
          </div>
          <div>{LAB.website.replace('https://', '')}</div>
          <div className="mt-2 italic">Compiled from the GSAL Progress Dashboard on {fmt(t, true)}.</div>
        </footer>
      </article>
    </div>
  )
}
