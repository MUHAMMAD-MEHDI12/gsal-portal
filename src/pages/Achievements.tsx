import { PhotoField } from '../components/Photos'
import { useState } from 'react'
import { ChevronDown, ExternalLink, Map, Plus, Trophy } from 'lucide-react'
import { uid, useCanManage, useStore } from '../lib/store'
import type { Achievement, Visualization } from '../lib/types'
import { Avatar, Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, Textarea, cx, useConfirm } from '../components/ui'
import { MemberPicker, Names, People, useEditor } from '../components/people'

/** Lab achievements (awards, diplomas, competitions) and visualizations made by members */
export default function Achievements() {
  const { incharge, saveIncharge, session, members } = useStore()
  const canManage = useCanManage()
  const [openId, setOpenId] = useState<string | null>(null)
  // Keyboard: ↑/↓ move between people, Home/End jump, Enter/Space open, Esc closes
  const onKeys = (e: React.KeyboardEvent<HTMLButtonElement>, key: string) => {
    const all = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-viz-head]'))
    const i = all.indexOf(e.currentTarget)
    const go = (j: number) => {
      e.preventDefault()
      all[(j + all.length) % all.length]?.focus()
    }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(all.length - 1)
    else if (e.key === 'Escape' && openId === key) {
      e.preventDefault()
      setOpenId(null)
    }
  }
  // One group per person, in roster order (Sir first); a shared visualization appears under each maker
  const groups = members
    .map((m) => ({ m, items: incharge.visualizations.filter((v) => v.members.includes(m.id)) }))
    .filter((g) => g.items.length)
  const unassigned = incharge.visualizations.filter((v) => !v.members.some((id) => members.some((m) => m.id === id)))
  const confirm = useConfirm()
  const ach = useEditor<Achievement>()
  const viz = useEditor<Visualization>()
  const me = session?.member?.id ?? session?.login

  const saveAch = (a: Achievement) => ach.run(() => saveIncharge((f) => ({ ...f, achievements: f.achievements.some((x) => x.id === a.id) ? f.achievements.map((x) => (x.id === a.id ? a : x)) : [a, ...f.achievements] }), `Achievement: ${a.title}`))
  const saveViz = (v: Visualization) => viz.run(() => saveIncharge((f) => ({ ...f, visualizations: f.visualizations.some((x) => x.id === v.id) ? f.visualizations.map((x) => (x.id === v.id ? v : x)) : [v, ...f.visualizations] }), `Visualization: ${v.title}`))
  const mine = session?.member ? [session.member.id] : []

  return (
    <div className="space-y-10">
      <section>
        <PageHeader title="Achievements" subtitle="Awards, diplomas and competitions won by lab members." action={<Button icon={<Plus className="size-4" />} onClick={() => ach.setItem({ id: uid(), title: '', members: mine, createdBy: me })}>Add achievement</Button>} />
        {incharge.achievements.length === 0 ? (
          <Empty icon={<Trophy className="size-6" />} title="No achievements yet" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {incharge.achievements.map((a) => (
              <Card key={a.id} className="flex gap-4 bg-gradient-to-br from-amber-50 to-white p-5 ring-amber-200">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-400 text-white">
                  <Trophy className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-lg font-semibold text-slate-900">{a.title}</div>
                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                    <People ids={a.members} size={26} /> <Names ids={a.members} />
                    {a.date && <span className="text-slate-400">· {a.date}</span>}
                  </div>
                  {canManage(a.createdBy) && (
                    <div className="mt-3">
                      <OwnerActions small onEdit={() => ach.setItem(a)} onDelete={async () => (await confirm('Delete this achievement?')) && saveIncharge((f) => ({ ...f, achievements: f.achievements.filter((x) => x.id !== a.id) }), 'Delete achievement')} />
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <PageHeader title="Visualizations" subtitle="Grouped by person. Click a name to see all of their visualizations." action={<Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => viz.setItem({ id: uid(), title: '', members: mine, createdBy: me })}>Add visualization</Button>} />
        {incharge.visualizations.length === 0 ? (
          <Empty icon={<Map className="size-6" />} title="No visualizations yet" />
        ) : (
          <div className="space-y-3">
            {[...groups.map((g) => ({ key: g.m.id, member: g.m, items: g.items })), ...(unassigned.length ? [{ key: '_none', member: undefined, items: unassigned }] : [])].map((g) => {
              const open = openId === g.key
              return (
                <Card key={g.key} className={cx('overflow-hidden transition', open && 'ring-brand-300')}>
                  <button data-viz-head onKeyDown={(e) => onKeys(e, g.key)} onClick={() => setOpenId(open ? null : g.key)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-slate-50 sm:p-5" aria-expanded={open}>
                    {g.member ? <Avatar member={g.member} size={48} /> : <Map className="size-8 text-slate-400" />}
                    <div className="min-w-0 flex-1">
                      <div className="text-lg font-semibold text-slate-900">{g.member ? `${g.member.name}'s visualizations` : 'Other visualizations'}</div>
                      <div className="text-sm text-slate-500">{g.member?.role}</div>
                    </div>
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">{g.items.length}</span>
                    <ChevronDown className={cx('size-5 text-slate-400 transition', open && 'rotate-180')} />
                  </button>
                  {open && (
                    <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/50">
                      {g.items.map((v) => (
                        <div key={v.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                          <Map className="size-5 shrink-0 text-brand-600" />
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-slate-900">{v.title}</div>
                            {v.members.length > 1 && (
                              <div className="text-sm text-slate-500">
                                With <Names ids={v.members.filter((id) => id !== g.key)} />
                              </div>
                            )}
                          </div>
                          {v.link && (
                            <a href={v.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                              Open <ExternalLink className="size-3.5" />
                            </a>
                          )}
                          {canManage(v.createdBy) && <OwnerActions small onEdit={() => viz.setItem(v)} onDelete={async () => (await confirm('Delete this visualization?')) && saveIncharge((f) => ({ ...f, visualizations: f.visualizations.filter((x) => x.id !== v.id) }), 'Delete visualization')} />}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {ach.item && (
        <Modal open onClose={() => ach.setItem(null)} title="Achievement" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveAch(ach.item!)
            }}
            className="space-y-4"
          >
            <Field label="What was achieved?">
              <Input required autoFocus value={ach.item.title} onChange={(e) => ach.setItem({ ...ach.item!, title: e.target.value })} placeholder="e.g. 1st position, national GIS competition" />
            </Field>
            <Field label="Date or year (optional)">
              <Input value={ach.item.date ?? ''} onChange={(e) => ach.setItem({ ...ach.item!, date: e.target.value })} placeholder="e.g. 2026" />
            </Field>
            <Field label="Members">
              <MemberPicker value={ach.item.members} onChange={(v) => ach.setItem({ ...ach.item!, members: v })} />
            </Field>
            <Field label="Photos (optional)">
              <PhotoField value={ach.item.photos} onChange={(v) => ach.setItem({ ...ach.item!, photos: v })} folder="achievements" />
            </Field>
            <Field label="Details (optional)">
              <Textarea rows={3} value={ach.item.details ?? ''} onChange={(e) => ach.setItem({ ...ach.item!, details: e.target.value })} placeholder="Which competition or award, who gave it, what was presented" />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => ach.setItem(null)}>
                Cancel
              </Button>
              <Button type="submit" busy={ach.busy}>
                Save
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {viz.item && (
        <Modal open onClose={() => viz.setItem(null)} title="Visualization" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              saveViz(viz.item!)
            }}
            className="space-y-4"
          >
            <Field label="Title">
              <Input required autoFocus value={viz.item.title} onChange={(e) => viz.setItem({ ...viz.item!, title: e.target.value })} />
            </Field>
            <Field label="When (optional)">
              <Input value={viz.item.date ?? ''} onChange={(e) => viz.setItem({ ...viz.item!, date: e.target.value })} placeholder="e.g. 2026-11-15 or November 2026" />
            </Field>
            <Field label="Description (optional)">
              <Textarea rows={2} value={viz.item.details ?? ''} onChange={(e) => viz.setItem({ ...viz.item!, details: e.target.value })} />
            </Field>
            <Field label="Link (optional)">
              <Input type="url" value={viz.item.link ?? ''} onChange={(e) => viz.setItem({ ...viz.item!, link: e.target.value })} placeholder="https://" />
            </Field>
            <Field label="Image of the map or a frame of the animation (optional)">
              <PhotoField value={viz.item.photos} onChange={(v) => viz.setItem({ ...viz.item!, photos: v })} folder="visualizations" />
            </Field>
            <Field label="Made by">
              <MemberPicker value={viz.item.members} onChange={(v) => viz.setItem({ ...viz.item!, members: v })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => viz.setItem(null)}>
                Cancel
              </Button>
              <Button type="submit" busy={viz.busy}>
                Save
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
