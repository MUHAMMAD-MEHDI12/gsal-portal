import { ExternalLink, Map, Plus, Trophy } from 'lucide-react'
import { uid, useCanManage, useStore } from '../lib/store'
import type { Achievement, Visualization } from '../lib/types'
import { Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, useConfirm } from '../components/ui'
import { MemberPicker, Names, People, useEditor } from '../components/people'

/** Lab achievements (awards, diplomas, competitions) and visualizations made by members */
export default function Achievements() {
  const { incharge, saveIncharge, session } = useStore()
  const canManage = useCanManage()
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
        <PageHeader title="Visualizations" subtitle="Maps, animations and dashboards made by lab members." action={<Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => viz.setItem({ id: uid(), title: '', members: mine, createdBy: me })}>Add visualization</Button>} />
        {incharge.visualizations.length === 0 ? (
          <Empty icon={<Map className="size-6" />} title="No visualizations yet" />
        ) : (
          <Card className="divide-y divide-slate-100">
            {incharge.visualizations.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-4 p-4">
                <Map className="size-5 shrink-0 text-brand-600" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-900">{v.title}</div>
                  <div className="text-sm text-slate-500">
                    <Names ids={v.members} />
                  </div>
                </div>
                {v.link && (
                  <a href={v.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                    Open <ExternalLink className="size-3.5" />
                  </a>
                )}
                <People ids={v.members} size={26} />
                {canManage(v.createdBy) && <OwnerActions small onEdit={() => viz.setItem(v)} onDelete={async () => (await confirm('Delete this visualization?')) && saveIncharge((f) => ({ ...f, visualizations: f.visualizations.filter((x) => x.id !== v.id) }), 'Delete visualization')} />}
              </div>
            ))}
          </Card>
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
            <Field label="Link (optional)">
              <Input type="url" value={viz.item.link ?? ''} onChange={(e) => viz.setItem({ ...viz.item!, link: e.target.value })} placeholder="https://" />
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
