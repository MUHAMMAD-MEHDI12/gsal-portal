import { useState } from 'react'
import { MessageCircle, Send, Trash2 } from 'lucide-react'
import { uid, useStore } from '../lib/store'
import type { Reply } from '../lib/types'
import { Avatar, cx } from './ui'

const when = (iso: string) => {
  const d = new Date(iso)
  const today = new Date().toDateString() === d.toDateString()
  return today ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Reply thread under a mention (announcement with tagged members) or a task.
 * Who can write: the tagged members / assignees, whoever posted it, and Sir.
 */
export function Replies({ kind, id, replies = [], people }: { kind: 'announcement' | 'task'; id: string; replies?: Reply[]; people: string[] }) {
  const { session, members, saveIncharge, incharge } = useStore()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(replies.length > 0)
  const me = session?.member?.id ?? session?.login ?? ''
  const item = kind === 'task' ? incharge.tasks.find((t) => t.id === id) : incharge.announcements.find((a) => a.id === id)
  const canWrite = !!session && (session.isAdmin || people.includes(session.member?.id ?? '') || item?.createdBy === me || item?.createdBy === session.login)
  const nameOf = (by: string) => members.find((m) => m.id === by)?.name ?? by
  const memberOf = (by: string) => members.find((m) => m.id === by)

  const change = async (fn: (list: Reply[]) => Reply[], msg: string) => {
    setBusy(true)
    try {
      await saveIncharge((f) => {
        if (kind === 'task') f.tasks = f.tasks.map((t) => (t.id === id ? { ...t, replies: fn(t.replies ?? []) } : t))
        else f.announcements = f.announcements.map((a) => (a.id === id ? { ...a, replies: fn(a.replies ?? []) } : a))
        return f
      }, msg)
    } finally {
      setBusy(false)
    }
  }
  const send = async () => {
    const t = text.trim()
    if (!t) return
    await change((l) => [...l, { id: uid(), by: me, text: t, at: new Date().toISOString() }], `Reply on ${kind}: ${t.slice(0, 40)}`)
    setText('')
  }

  if (!canWrite && !replies.length) return null
  return (
    <div className="mt-3 border-t border-slate-200/70 pt-3">
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700" aria-expanded={open}>
        <MessageCircle className="size-4" />
        {replies.length ? `${replies.length} repl${replies.length === 1 ? 'y' : 'ies'}` : 'Reply'}
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {replies.map((r) => {
            const m = memberOf(r.by)
            const own = r.by === me
            return (
              <div key={r.id} className={cx('flex gap-2.5 rounded-xl px-3 py-2', own ? 'bg-brand-50/80' : 'bg-white/80 ring-1 ring-slate-200')}>
                {m ? <Avatar member={m} size={28} /> : <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">{r.by.slice(0, 2).toUpperCase()}</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-semibold text-slate-900">{nameOf(r.by)}</span>
                    <span className="text-xs text-slate-500">{when(r.at)}</span>
                    {own && (
                      <button onClick={() => change((l) => l.filter((x) => x.id !== r.id), 'Delete reply')} disabled={busy} className="ml-auto text-slate-400 hover:text-red-600" aria-label="Delete my reply" title="Delete my reply">
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm whitespace-pre-wrap text-slate-700">{r.text}</p>
                </div>
              </div>
            )
          })}
          {canWrite && (
            <div className="flex items-end gap-2">
              <textarea
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                placeholder="Write a reply… (Enter to send)"
                aria-label="Write a reply"
                className="min-h-10 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
              <button onClick={send} disabled={busy || !text.trim()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
                <Send className="size-4" /> Send
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
