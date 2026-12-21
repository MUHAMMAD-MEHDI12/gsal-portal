import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Newspaper, Sparkles } from 'lucide-react'
import { useStore } from '../lib/store'
import { answer, EXAMPLES, parse, type Answer } from '../lib/ask'
import { Badge, Modal } from './ui'

/** Sir types a plain request; the dashboard answers from the lab's own data. */
export function AskBox() {
  const { members, progress, incharge, attendance } = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [res, setRes] = useState<{ q: string; a: Answer } | null>(null)

  const run = (text: string) => {
    const t = text.trim()
    if (!t) return
    const a = answer(parse(t, members, incharge.projects), { members, progress, incharge, attendance })
    if (a.newsletter) {
      nav(`/newsletter?from=${a.newsletter.from}&to=${a.newsletter.to}`)
      return
    }
    setRes({ q: t, a })
  }

  return (
    <div className="w-full max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(q)
        }}
        className="flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 shadow-lg ring-1 ring-white/40"
      >
        <Sparkles className="size-5 shrink-0 text-brand-600" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask about the lab, or type “make a newsletter”"
          className="min-w-0 flex-1 bg-transparent py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none"
          aria-label="Ask the dashboard"
        />
        <button className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white hover:bg-brand-700">
          Ask <ArrowRight className="size-4" />
        </button>
      </form>

      <Modal open={!!res} onClose={() => setRes(null)} title={res ? `“${res.q}”` : ''} wide>
        {res && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{res.a.title}</h2>
              {res.a.summary && <p className="text-slate-500">{res.a.summary}</p>}
            </div>
            {res.a.sections.map((s, i) => (
              <section key={i}>
                {s.heading && (
                  <h3 className="mb-2 text-sm font-bold tracking-wide text-slate-500 uppercase">
                    {s.heading} {s.sub && <span className="font-medium normal-case">· {s.sub}</span>}
                  </h3>
                )}
                {s.items.length ? (
                  <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                    {s.items.map((it, j) => (
                      <li key={j} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900">{it.title}</div>
                          {it.meta && <div className="text-sm text-slate-500">{it.meta}</div>}
                        </div>
                        {it.badge && <Badge tone={it.tone === 'slate' ? 'slate' : it.tone}>{it.badge}</Badge>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">{s.empty}</p>
                )}
              </section>
            ))}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 text-xs font-semibold text-slate-400 uppercase">You can also ask</div>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((e) => (
                  <button key={e} onClick={() => run(e)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700">
                    {e.startsWith('Make a newsletter') && <Newspaper className="size-3.5" />} {e}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
