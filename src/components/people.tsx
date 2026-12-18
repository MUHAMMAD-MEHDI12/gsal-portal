import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GROUPS } from '../lib/config'
import { useStore } from '../lib/store'
import { Avatar, cx } from './ui'

export function MemberPicker({ value, onChange }: { value: string[]; onChange(v: string[]): void }) {
  const { members } = useStore()
  const list = members.filter((m) => !m.isIncharge && m.active)
  const all = list.length > 0 && list.every((m) => value.includes(m.id))
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => onChange(all ? [] : list.map((m) => m.id))} className="text-sm font-medium text-brand-600 hover:underline">
        {all ? 'Clear all' : 'Select everyone'}
      </button>
      {GROUPS.filter((g) => g.key !== 'leadership').map((g) => {
        const ms = list.filter((m) => m.group === g.key)
        if (!ms.length) return null
        return (
          <div key={g.key}>
            <div className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">{g.label}</div>
            <div className="flex flex-wrap gap-2">
              {ms.map((m) => {
                const on = value.includes(m.id)
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => onChange(on ? value.filter((x) => x !== m.id) : [...value, m.id])}
                    className={cx('flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-sm ring-1 transition', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:ring-brand-300')}
                  >
                    <Avatar member={m} size={24} />
                    {m.name.split(' ').slice(0, 2).join(' ')}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Overlapping avatars; hover shows names */
export function People({ ids, size = 28, max = 6 }: { ids: string[]; size?: number; max?: number }) {
  const { members } = useStore()
  const ms = ids.map((id) => members.find((x) => x.id === id)).filter(Boolean) as typeof members
  if (!ms.length) return <span className="text-sm text-slate-400">Whole lab</span>
  return (
    <div className="flex -space-x-2">
      {ms.slice(0, max).map((m) => (
        <Link key={m.id} to={`/team/${m.id}`} title={m.name}>
          <Avatar member={m} size={size} />
        </Link>
      ))}
      {ms.length > max && (
        <span className="flex items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600 ring-2 ring-white" style={{ width: size, height: size }}>
          +{ms.length - max}
        </span>
      )}
    </div>
  )
}

export function Names({ ids }: { ids: string[] }) {
  const { members } = useStore()
  return <>{ids.map((id) => members.find((m) => m.id === id)?.name.split(' ').slice(0, 2).join(' ')).filter(Boolean).join(', ') || 'Whole lab'}</>
}

/** Small reusable modal-state helper for add/edit forms */
export function useEditor<T>() {
  const [item, setItem] = useState<T | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      setItem(null)
    } catch {
      /* error toast already shown */
    } finally {
      setBusy(false)
    }
  }
  return { item, setItem, busy, run }
}
