import { Navigate } from 'react-router-dom'
import { ExternalLink, Plus } from 'lucide-react'
import { DATA_OWNER, DATA_REPO, GROUPS, ROLES } from '../lib/config'
import { useStore } from '../lib/store'
import type { Member, MemberGroup } from '../lib/types'
import { Avatar, Badge, Button, Card, Field, Input, Modal, OwnerActions, PageHeader, Select, useConfirm } from '../components/ui'
import { useEditor } from '../components/people'

/** Admin only: add, edit or remove lab members */
export default function Manage() {
  const { members, saveMembers, session } = useStore()
  const confirm = useConfirm()
  const ed = useEditor<Member>()
  if (!session?.isAdmin) return <Navigate to="/" replace />

  const slug = (s: string) => s.toLowerCase().replace(/^dr\.?\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const save = (m: Member) => {
    const final = { ...m, id: m.id || slug(m.name) }
    return ed.run(() => saveMembers((f) => ({ ...f, members: f.members.some((x) => x.id === final.id) ? f.members.map((x) => (x.id === final.id ? final : x)) : [...f.members, final] }), `Members: ${final.name}`))
  }
  const remove = async (m: Member) => {
    if (!(await confirm(`Remove ${m.name} from the lab? Their past updates stay saved in the data repository.`, 'Remove'))) return
    await saveMembers((f) => ({ ...f, members: f.members.filter((x) => x.id !== m.id) }), `Remove member: ${m.name}`)
  }

  return (
    <div>
      <PageHeader
        title="Manage members"
        subtitle="Add or remove members, set their role and group, and link their GitHub username so they can sign in."
        action={<Button icon={<Plus className="size-4" />} onClick={() => ed.setItem({ id: '', name: '', role: 'Graduate Research Assistant', group: 'team', githubUsername: '', active: true })}>Add member</Button>}
      />
      <Card className="mb-5 bg-brand-50 p-4 text-sm text-slate-700">
        <b>Two steps to give someone access:</b> (1) add them here with their GitHub username, and (2) add them as a collaborator on the private data repository{' '}
        <a href={`https://github.com/${DATA_OWNER}/${DATA_REPO}/settings/access`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 underline">
          {DATA_REPO} → Collaborators <ExternalLink className="size-3.5" />
        </a>
        . To remove access, remove them in both places.
      </Card>
      {GROUPS.map((g) => {
        const ms = members.filter((m) => m.group === g.key)
        if (!ms.length) return null
        return (
          <div key={g.key} className="mb-6">
            <h2 className="mb-2 text-sm font-bold tracking-wider text-slate-500 uppercase">{g.label}</h2>
            <Card className="divide-y divide-slate-100">
              {ms.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center gap-4 p-4">
                  <Avatar member={m} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900">{m.name}</div>
                    <div className="text-sm text-slate-500">{m.role}</div>
                  </div>
                  {m.githubUsername ? <code className="rounded bg-slate-100 px-2 py-0.5 text-sm">{m.githubUsername}</code> : <Badge tone="amber">GitHub not linked</Badge>}
                  {!m.active && <Badge>Alumni</Badge>}
                  <OwnerActions small onEdit={() => ed.setItem(m)} onDelete={m.isIncharge ? undefined : () => remove(m)} />
                </div>
              ))}
            </Card>
          </div>
        )
      })}
      {ed.item && (
        <Modal open onClose={() => ed.setItem(null)} title={ed.item.id ? 'Edit member' : 'Add member'} wide>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(ed.item!)
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input required value={ed.item.name} onChange={(e) => ed.setItem({ ...ed.item!, name: e.target.value })} />
              </Field>
              <Field label="GitHub username" hint="Exactly as on github.com">
                <Input value={ed.item.githubUsername ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, githubUsername: e.target.value.trim() })} />
              </Field>
              <Field label="Role">
                <Select value={ed.item.role} onChange={(e) => ed.setItem({ ...ed.item!, role: e.target.value })}>
                  {[...new Set([...ROLES, ed.item.role])].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Group (as on the lab website)">
                <Select value={ed.item.group} onChange={(e) => ed.setItem({ ...ed.item!, group: e.target.value as MemberGroup })}>
                  {GROUPS.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Title (optional)">
                <Input value={ed.item.title ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, title: e.target.value })} placeholder="e.g. Doctoral Candidate" />
              </Field>
              <Field label="Email">
                <Input type="email" value={ed.item.email ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, email: e.target.value })} />
              </Field>
              <Field label="Photo URL">
                <Input value={ed.item.photo ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, photo: e.target.value })} />
              </Field>
              <Field label="LinkedIn">
                <Input value={ed.item.linkedin ?? ''} onChange={(e) => ed.setItem({ ...ed.item!, linkedin: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={ed.item.active} onChange={(e) => ed.setItem({ ...ed.item!, active: e.target.checked })} /> Active member (untick to show as alumni)
            </label>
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
