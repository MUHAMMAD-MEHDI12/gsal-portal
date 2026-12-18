import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { AlertTriangle, Flame, Loader2, Pencil, Trash2, X } from 'lucide-react'
import type { Member } from '../lib/types'

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export function Button({
  variant = 'primary',
  busy,
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; busy?: boolean; icon?: ReactNode }) {
  const styles: Record<BtnVariant, string> = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    secondary: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50',
  }
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed',
        styles[variant],
        className,
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]', className)}>{children}</div>
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'green' | 'amber' | 'red' | 'blue' | 'violet' }) {
  const t = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    blue: 'bg-brand-50 text-brand-700 ring-brand-200',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  }[tone]
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ring-transparent', t)}>{children}</span>
}

export function Avatar({ member, size = 40, live }: { member?: Pick<Member, 'name' | 'photo'>; size?: number; live?: boolean }) {
  const [broken, setBroken] = useState(false)
  const initials = (member?.name || '?')
    .replace(/^Dr\.?\s+/, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
  const style = { width: size, height: size, fontSize: size * 0.38 }
  // Initials sit underneath, so a slow or missing photo never leaves a blank circle
  const pic = (
    <div style={style} className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-teal-500 font-semibold text-white ring-2 ring-white">
      {initials}
      {member?.photo && !broken && <img src={member.photo} alt={member.name} onError={() => setBroken(true)} loading="lazy" className="absolute inset-0 size-full object-cover object-top" />}
    </div>
  )
  if (!live) return pic
  // green dot = in the lab right now
  const dot = Math.max(9, Math.round(size * 0.28))
  return (
    <span className="relative inline-flex shrink-0" title="In the lab now">
      {pic}
      <span className="absolute right-0 bottom-0 rounded-full bg-emerald-500 ring-2 ring-white" style={{ width: dot, height: dot }} />
    </span>
  )
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const color = value >= 75 ? 'bg-emerald-500' : value >= 40 ? 'bg-brand-500' : 'bg-amber-500'
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${value}%` }} />
    </div>
  )
}

export function ProgressRing({ value, size = 88 }: { value: number; size?: number }) {
  const r = size / 2 - 7
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={7} className="fill-none stroke-slate-100" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          className="fill-none stroke-brand-500 transition-all"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-900">{value}%</div>
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 px-6 py-10 text-center">
      <div className="mb-3 rounded-full bg-slate-50 p-3 text-slate-400">{icon}</div>
      <p className="font-medium text-slate-700">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose(): void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className={cx('max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

const fieldCls =
  'rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 outline-none'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}
const sized = (c?: string) => cx(fieldCls, /(^|\s)w-/.test(c ?? '') ? '' : 'w-full', c)
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={sized(p.className)} />
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={sized(p.className)} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={sized(p.className)} />

export function TagInput({ value, onChange, placeholder }: { value: string[]; onChange(v: string[]): void; placeholder?: string }) {
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim().replace(/,$/, '')
    if (t && !value.includes(t)) onChange([...value, t])
    setText('')
  }
  return (
    <div className={cx(fieldCls, 'w-full flex flex-wrap items-center gap-1.5')}>
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={add}
        placeholder={value.length ? '' : placeholder}
        className="min-w-24 flex-1 bg-transparent text-sm outline-none"
      />
    </div>
  )
}

export function Stat({ label, value, icon, sub }: { label: string; value: ReactNode; icon: ReactNode; sub?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">{icon}</div>
      </div>
    </Card>
  )
}

/** Clearly labelled Edit / Delete buttons for things the user owns */
export function OwnerActions({ onEdit, onDelete, small }: { onEdit?(): void; onDelete?(): void; small?: boolean }) {
  const b = cx('inline-flex items-center gap-1.5 rounded-lg font-medium ring-1 transition', small ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm')
  return (
    <div className="flex shrink-0 gap-2">
      {onEdit && (
        <button type="button" onClick={onEdit} className={cx(b, 'text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900')}>
          <Pencil className="size-3.5" /> Edit
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} className={cx(b, 'text-red-600 ring-red-200 hover:bg-red-50')}>
          <Trash2 className="size-3.5" /> Delete
        </button>
      )}
    </div>
  )
}

export function PriorityBadge({ p }: { p: 'normal' | 'high' | 'urgent' }) {
  if (p === 'urgent')
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
        <Flame className="size-3.5" /> Most important
      </span>
    )
  if (p === 'high') return <Badge tone="amber">High priority</Badge>
  return null
}

// ---------- Confirm dialog (replaces the browser's confirm popup) ----------
type ConfirmFn = (text: string, okLabel?: string) => Promise<boolean>
const ConfirmCtx = createContext<ConfirmFn>(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ text: string; ok: string } | null>(null)
  const resolver = useRef<(v: boolean) => void>(() => {})
  const ask = useCallback<ConfirmFn>((text, ok = 'Delete') => {
    setState({ text, ok })
    return new Promise<boolean>((r) => (resolver.current = r))
  }, [])
  const done = (v: boolean) => {
    resolver.current(v)
    setState(null)
  }
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onMouseDown={() => done(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-red-50 p-2 text-red-600">
                <AlertTriangle className="size-5" />
              </div>
              <p className="pt-1 text-slate-800">{state.text}</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => done(false)}>
                Cancel
              </Button>
              <Button className="bg-red-600 hover:bg-red-700" onClick={() => done(true)} autoFocus>
                {state.ok}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  )
}

/** Where a piece of work stands: Completed / In progress (with %) */
export function WorkStatus({ u }: { u: { status?: 'in-progress' | 'completed'; percent?: number; statusLabel?: string } }) {
  if (!u.status) return null
  const done = u.status === 'completed'
  const label = u.statusLabel && !/^(completed|done|in progress)$/i.test(u.statusLabel) ? u.statusLabel : done ? 'Completed' : u.percent ? `In progress · ${u.percent}%` : 'In progress'
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', done ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800')}>
      {done ? '✓' : '●'} {label}
    </span>
  )
}

export { cx }
