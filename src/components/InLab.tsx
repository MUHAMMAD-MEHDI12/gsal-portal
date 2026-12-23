import { Link } from 'react-router-dom'
import { usePresence } from '../lib/presence'
import { shortName, useStore } from '../lib/store'
import { Avatar, cx } from './ui'

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Side menu block: who is in the lab now (shown automatically on the lab Wi-Fi) */
export function InLabPanel({ onNavigate }: { onNavigate?(): void }) {
  const { inLab, onLabWifi, labConfigured } = usePresence()
  const { members, session } = useStore()
  if (!labConfigured) return null
  const here = members.filter((m) => inLab[m.id])
  const me = session?.member
  return (
    <div className="mx-3 mt-2 border-t border-slate-100 pt-3">
      <div className="flex items-center justify-between px-3 pb-1">
        <span className="text-xs font-semibold tracking-wide text-slate-400 uppercase">In the lab now</span>
        <span className="rounded-full bg-emerald-50 px-2 text-xs font-semibold text-emerald-700">{here.length}</span>
      </div>
      {here.length === 0 ? (
        <p className="px-3 py-1.5 text-sm text-slate-400">Nobody right now</p>
      ) : (
        <ul className="space-y-0.5">
          {here.map((m) => (
            <li key={m.id}>
              <Link to={`/team/${m.id}`} onClick={onNavigate} className="flex items-center gap-2.5 rounded-xl px-3 py-1.5 hover:bg-slate-100">
                <Avatar member={m} size={28} live />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{shortName(m.name)}</span>
                <span className="text-xs text-slate-400">since {time(inLab[m.id])}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {me && onLabWifi && <p className="mt-1 px-3 text-xs text-emerald-600">You are on the lab Wi-Fi</p>}
    </div>
  )
}

/** Banner chip: "3 in the lab now: Iqra, Sadia, Mehdi" */
export function InLabChip() {
  const { inLab, labConfigured } = usePresence()
  const { members } = useStore()
  if (!labConfigured) return null
  const here = members.filter((m) => inLab[m.id])
  return (
    <Link to="/team" className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 py-1.5 pr-4 pl-2 text-sm font-medium text-white ring-1 ring-white/20 hover:bg-white/20">
      <span className="flex -space-x-2">
        {here.slice(0, 5).map((m) => (
          <Avatar key={m.id} member={m} size={26} />
        ))}
      </span>
      <span className="relative flex size-2.5">
        <span className={cx('absolute inline-flex size-full rounded-full opacity-75', here.length > 0 && 'animate-ping bg-emerald-400')} />
        <span className={cx('relative inline-flex size-2.5 rounded-full', here.length ? 'bg-emerald-400' : 'bg-slate-400')} />
      </span>
      <span className="truncate">{here.length ? `${here.length} in the lab now: ${here.map((m) => shortName(m.name)).join(', ')}` : 'Nobody in the lab right now'}</span>
    </Link>
  )
}
