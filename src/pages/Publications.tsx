import { BookMarked, ExternalLink, Plus } from 'lucide-react'
import { uid, useCanManage, useStore } from '../lib/store'
import type { Publication } from '../lib/types'
import { PUBLICATION_TYPES } from '../lib/config'
import { Badge, Button, Card, Empty, Field, Input, Modal, OwnerActions, PageHeader, Select, Textarea, useConfirm } from '../components/ui'
import { MemberPicker, People, useEditor } from '../components/people'

const order: Publication['status'][] = ['idea', 'drafting', 'submitted', 'under-review', 'accepted', 'published']
const tone = { idea: 'slate', drafting: 'violet', submitted: 'amber', 'under-review': 'amber', accepted: 'blue', published: 'green' } as const
const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ')

export default function Publications() {
  const { incharge, saveIncharge, session } = useStore()
  const canManage = useCanManage()
  const confirm = useConfirm()
  const ed = useEditor<Publication>()
  const list = [...incharge.publications].sort((a, b) => order.indexOf(b.status) - order.indexOf(a.status))
  const save = (p: Publication) => ed.run(() => saveIncharge((f) => ({ ...f, publications: f.publications.some((x) => x.id === p.id) ? f.publications.map((x) => (x.id === p.id ? p : x)) : [p, ...f.publications] }), `Publication: ${p.citation.slice(0, 50)}`))

  return (
    <div>
      <PageHeader
        title="Publications"
        subtitle="Track the lab's papers from idea to published."
        action={<Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: uid(), citation: '', status: 'drafting', authors: session?.member && !session.member.isIncharge ? [session.member.id] : [], createdBy: session?.member?.id ?? session?.login })}>Add paper</Button>}
      />
      <Card className="divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-5">
            <Empty icon={<BookMarked className="size-6" />} title="No papers yet" />
          </div>
        ) : (
          list.map((p) => (
            <div key={p.id} className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
              <Badge tone={tone[p.status]}>{label(p.status)}</Badge>
              <div className="min-w-0 flex-1">
                <p className="text-slate-800">{p.citation}</p>
                <div className="mt-2 flex items-center gap-3">
                  {p.year && <span className="text-sm text-slate-500">{p.year}</span>}
                  {!!p.authors?.length && <People ids={p.authors} size={24} />}
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                      Link <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </div>
              </div>
              {canManage(p.createdBy) && (
                <OwnerActions small onEdit={() => ed.setItem(p)} onDelete={async () => (await confirm('Delete this paper?')) && saveIncharge((f) => ({ ...f, publications: f.publications.filter((x) => x.id !== p.id) }), 'Delete publication')} />
              )}
            </div>
          ))
        )}
      </Card>
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title="Paper" wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <Field label="Citation or working title">
              <Textarea required autoFocus rows={3} value={ed.item.citation} onChange={(e) => ed.setItem({ ...ed.item!, citation: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Status">
                <Select value={ed.item.status} onChange={(e) => ed.setItem({ ...ed.item!, status: e.target.value as Publication['status'] })}>
                  {order.map((o) => (
                    <option key={o} value={o}>
                      {label(o)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type">
                <Select value={ed.item.type ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, type: e.target.value || undefined })}>
                  <option value="">—</option>
                  {PUBLICATION_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Year">
                <Input value={ed.item.year ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, year: e.target.value })} />
              </Field>
              <Field label="DOI / link">
                <Input value={ed.item.link ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, link: e.target.value })} />
              </Field>
            </div>
            <Field label="Lab co-authors">
              <MemberPicker value={ed.item.authors ?? []} onChange={(v) => ed.setItem({ ...ed.item!, authors: v })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => ed.setItem(null)}>
                Cancel
              </Button>
              <Button type="submit" busy={ed.busy}>
                Save
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
