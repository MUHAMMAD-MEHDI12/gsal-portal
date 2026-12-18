import { Navigate } from 'react-router-dom'
import { useState } from 'react'
import { CheckCircle2, ExternalLink, FlaskConical, HardDrive, Mail, Plus, Wifi } from 'lucide-react'
import { useEffect } from 'react'
import { publicIp } from '../lib/presence'
import { sendEmailOnly } from '../lib/notify'
import { driveFolderId } from '../lib/drive'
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
  if (!session?.canSetup) return <Navigate to="/" replace />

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
      <TestMode />
      <LabWifi />
      <EmailSetup />
      <DriveSetup />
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

/** Connect the lab's shared Google Drive folder in 3 steps, no Google Cloud setup */
function DriveSetup() {
  const { incharge, saveIncharge } = useStore()
  const current = incharge.settings?.driveFolderUrl ?? ''
  const [url, setUrl] = useState(current)
  const [busy, setBusy] = useState(false)
  const valid = !url || !!driveFolderId(url)
  const save = async (v: string) => {
    setBusy(true)
    await saveIncharge((f) => ({ ...f, settings: { ...f.settings, driveFolderUrl: v || undefined } }), v ? 'Connect lab Google Drive folder' : 'Disconnect Google Drive').catch(() => {})
    setBusy(false)
  }
  return (
    <Card className="mb-6 p-5" >
      <div id="drive" className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <HardDrive className="size-5 text-emerald-600" /> Lab Google Drive
        </h2>
        {current && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" /> Connected
          </span>
        )}
      </div>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-600">
        <li>
          In{' '}
          <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">
            Google Drive
          </a>
          , make a folder for the lab, e.g. <b>GSAL Lab Data</b>.
        </li>
        <li>
          Right-click the folder → <b>Share</b> → add the members' Gmail addresses (Editor), or choose <i>Anyone in the group with the link</i>.
        </li>
        <li>
          Right-click → <b>Share → Copy link</b>, paste it below and click Save.
        </li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Input className="min-w-64 flex-1" value={url} onChange={(e) => setUrl(e.target.value.trim())} placeholder="https://drive.google.com/drive/folders/…" />
        <Button busy={busy} disabled={!valid || url === current} onClick={() => save(url)}>
          Save
        </Button>
        {current && (
          <Button variant="danger" onClick={() => (setUrl(''), save(''))}>
            Disconnect
          </Button>
        )}
      </div>
      {!valid && <p className="mt-2 text-sm text-red-600">That doesn't look like a Google Drive folder link. It should contain /folders/.</p>}
      <p className="mt-3 text-sm text-slate-500">
        It then appears in everyone's menu, on the dashboard and on the Datasets page. Each project can also have its own Drive folder. Files stay in Google Drive, with Drive's own sharing.
      </p>
    </Card>
  )
}

/** Automatic email: Gmail app password stored as a secret in the private data repo (never in the browser) */
function EmailSetup() {
  const { incharge, saveIncharge, session, backend, notify } = useStore()
  const st = incharge.settings ?? {}
  const [from, setFrom] = useState(st.emailFrom ?? '')
  const [busy, setBusy] = useState(false)
  const secretsUrl = `https://github.com/${DATA_OWNER}/${DATA_REPO}/settings/secrets/actions`
  const myEmail = session?.member?.email
  const save = async (enabled: boolean) => {
    setBusy(true)
    await saveIncharge((f) => ({ ...f, settings: { ...f.settings, emailEnabled: enabled, emailFrom: from || undefined } }), enabled ? 'Turn on automatic email' : 'Turn off automatic email').catch(() => {})
    setBusy(false)
  }
  const test = async () => {
    if (!backend || !myEmail) return
    setBusy(true)
    try {
      if (session?.mode === 'demo') notify(`Demo: a test email would go to ${myEmail}`)
      else {
        const n = await sendEmailOnly(backend, { to: [myEmail], subject: '[GSAL] Test email', body: 'This is a test from the GSAL Progress Dashboard. Automatic email works.', fromName: 'GSAL Progress Dashboard' })
        notify(`Test email sent to ${myEmail}. It arrives in about a minute. If it doesn't, open issue #${n} in ${DATA_REPO} to see why.`)
      }
    } catch {
      notify("Couldn't start the test. Your token needs 'Issues: Read and write' permission.", 'err')
    }
    setBusy(false)
  }
  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Mail className="size-5 text-red-500" /> Automatic email
        </h2>
        {st.emailEnabled && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" /> On{st.emailFrom ? ` · sent from ${st.emailFrom}` : ''}
          </span>
        )}
      </div>
      <p className="mt-1 text-slate-600">When Sir tags someone or assigns a task and ticks "Email", it is emailed to them automatically. One-time setup:</p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-slate-600">
        <li>
          Choose the Gmail account the emails should come from (Sir's, or a lab Gmail). It needs{' '}
          <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">
            2-Step Verification
          </a>{' '}
          turned on.
        </li>
        <li>
          Open{' '}
          <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">
            Google App passwords
          </a>
          , create one named <b>GSAL Dashboard</b> and copy the 16-letter password.
        </li>
        <li>
          Open{' '}
          <a href={secretsUrl} target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">
            {DATA_REPO} → Secrets → Actions
          </a>{' '}
          and add two <b>New repository secrets</b>: <code className="rounded bg-slate-100 px-1">MAIL_USERNAME</code> = the Gmail address, and <code className="rounded bg-slate-100 px-1">MAIL_PASSWORD</code> = the app password.
        </li>
        <li>Type the Gmail address below, click <b>Turn on</b>, then <b>Send me a test</b>.</li>
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Input className="min-w-64 flex-1" type="email" value={from} onChange={(e) => setFrom(e.target.value.trim())} placeholder="lab.gmail.address@gmail.com" />
        {st.emailEnabled ? (
          <>
            <Button variant="secondary" busy={busy} disabled={!myEmail} onClick={test}>
              Send me a test
            </Button>
            <Button variant="danger" onClick={() => save(false)}>
              Turn off
            </Button>
          </>
        ) : (
          <Button busy={busy} disabled={!from} onClick={() => save(true)}>
            Turn on
          </Button>
        )}
      </div>
      <p className="mt-3 text-sm text-slate-500">
        The password stays in GitHub's encrypted Secrets and never reaches anyone's browser. Emails go only to the addresses saved for lab members, only Sir and the admin can send them, and replies go to Sir's email. Gmail allows about 500 emails a day.
      </p>
    </Card>
  )
}

/** Repo owner (a student) can switch on Sir's tools in this browser only, to test tagging and email */
function TestMode() {
  const { session, adminMode, setAdminMode } = useStore()
  if (!session || session.member?.isIncharge || !session.member) return null
  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <FlaskConical className="size-6 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold text-slate-900">Admin mode, for testing</div>
          <p className="text-slate-600">Gives you Sir's tools (Tag members, Announce, Assign task) in this browser only, so you can test mentions and email. While it's on you also see everyone's tasks. Turn it off when you're done.</p>
        </div>
        <Button variant={adminMode ? 'danger' : 'primary'} onClick={() => setAdminMode(!adminMode)}>
          {adminMode ? 'Turn off' : 'Turn on'}
        </Button>
      </div>
    </Card>
  )
}

/** Tell the dashboard which internet connection is the lab's Wi-Fi (for "In the lab" status) */
function LabWifi() {
  const { incharge, saveIncharge } = useStore()
  const ips = incharge.settings?.labIps ?? []
  const [ip, setIp] = useState<string | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    publicIp().then(setIp)
  }, [])
  const save = async (next: string[]) => {
    setBusy(true)
    await saveIncharge((f) => ({ ...f, settings: { ...f.settings, labIps: next } }), 'Lab Wi-Fi network for presence').catch(() => {})
    setBusy(false)
  }
  const here = !!ip && ips.includes(ip)
  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Wifi className="size-5 text-emerald-600" /> Lab Wi-Fi ("In the lab" status)
        </h2>
        {ips.length > 0 && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" /> On
          </span>
        )}
      </div>
      <p className="mt-1 text-slate-600">
        Members who have the dashboard open while connected to the lab Wi-Fi show as <b>🟢 In the lab</b>. Each member switches it on for themselves in the menu ("Show me when I'm in the lab"). Nothing is shown about anyone who keeps it off, and no history is kept.
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-600">
        <li>
          <b>Sit in the lab</b> and connect this device to the <b>lab Wi-Fi</b>.
        </li>
        <li>
          Click <b>This is the lab Wi-Fi</b> below.
        </li>
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
        <span className="text-slate-600">
          This device's internet address: <code className="rounded bg-white px-1.5 py-0.5 ring-1 ring-slate-200">{ip === undefined ? 'checking…' : ip ?? 'unknown'}</code>
          {here && <span className="ml-2 font-semibold text-emerald-700">✓ lab Wi-Fi</span>}
        </span>
        {ip && !here && (
          <Button className="ml-auto" busy={busy} onClick={() => save([...ips, ip])}>
            This is the lab Wi-Fi
          </Button>
        )}
      </div>
      {ips.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-medium text-slate-700">Saved lab network address{ips.length > 1 ? 'es' : ''}:</div>
          <div className="flex flex-wrap gap-2">
            {ips.map((x) => (
              <span key={x} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1 text-sm ring-1 ring-slate-200">
                <code>{x}</code>
                <button onClick={() => save(ips.filter((y) => y !== x))} className="text-red-600 hover:underline">
                  Remove
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-sm text-slate-500">
        If the lab's internet is restarted and everyone stops showing as "In the lab", the address may have changed. Sit in the lab and click the button again.
      </p>
    </Card>
  )
}
