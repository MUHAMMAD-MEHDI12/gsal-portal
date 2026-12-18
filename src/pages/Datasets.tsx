import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Database, Download, ExternalLink, FileUp, HardDrive, Link2, Pencil, Plus, Search, Trash2, X, Calendar, MapPin, Scale, Globe2 } from 'lucide-react'
import { DATASET_CATEGORIES, MAX_UPLOAD_MB, PATHS } from '../lib/config'
import { driveEmbedUrl, driveFolderId, isDriveLink } from '../lib/drive'
import { Link } from 'react-router-dom'
import { fmtBytes, fmtDate, today, uid, useStore } from '../lib/store'
import type { Dataset } from '../lib/types'
import { Avatar, Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, TagInput, Textarea, useConfirm } from '../components/ui'

export default function Datasets() {
  const { datasets, members, session } = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [owner, setOwner] = useState('')
  const [editing, setEditing] = useState<Dataset | null>(null)

  const openId = params.get('open')
  const open = datasets.datasets.find((d) => d.id === openId)

  const list = useMemo(() => {
    const s = q.toLowerCase()
    return [...datasets.datasets]
      .filter((d) => !cat || d.category === cat)
      .filter((d) => !owner || d.ownerId === owner)
      .filter((d) => !s || [d.name, d.description, d.region, d.source, d.format, ...d.tags].join(' ').toLowerCase().includes(s))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [datasets, q, cat, owner])

  const totalSize = datasets.datasets.reduce((s, d) => s + d.files.reduce((x, f) => x + f.size, 0), 0)
  const blank = (): Dataset => ({ id: uid(), name: '', category: DATASET_CATEGORIES[0], tags: [], ownerId: session?.member?.id ?? '', createdAt: today(), files: [], links: [] })

  return (
    <div>
      <PageHeader
        title="Lab Datasets"
        subtitle={`${datasets.datasets.length} datasets · ${fmtBytes(totalSize)} stored in the lab repository`}
        action={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing(blank())} disabled={!session?.member && !session?.isAdmin}>
            Add dataset
          </Button>
        }
      />

      <DrivePanel />
      <Card className="mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_220px_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, region, source, tags…" className="pl-9" />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {DATASET_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
          <option value="">All contributors</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </Card>

      {list.length === 0 ? (
        <Empty icon={<Database className="size-5" />} title="No datasets found" text="Add the lab's cleaned datasets with their source and license so everyone can find and reuse them." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => {
            const m = members.find((x) => x.id === d.ownerId)
            return (
              <button key={d.id} onClick={() => setParams({ open: d.id })} className="text-left">
                <Card className="flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-200">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{d.category}</Badge>
                    {d.format && <span className="text-xs font-medium text-slate-500">{d.format}</span>}
                  </div>
                  <h3 className="mt-3 font-semibold text-slate-900">{d.name}</h3>
                  {d.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{d.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {d.region && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" /> {d.region}
                      </span>
                    )}
                    {d.temporalCoverage && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5" /> {d.temporalCoverage}
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="flex items-center gap-2">
                      <Avatar member={m} size={22} /> {m?.name.split(' ').slice(0, 2).join(' ') ?? 'Unknown'}
                    </span>
                    <span>
                      {d.files.length} file{d.files.length !== 1 && 's'}
                      {d.links.length > 0 && ` · ${d.links.length} link${d.links.length !== 1 ? 's' : ''}`}
                    </span>
                  </div>
                </Card>
              </button>
            )
          })}
        </div>
      )}

      {open && <DatasetDetail d={open} onClose={() => setParams({})} onEdit={() => setEditing(open)} />}
      {editing && <DatasetForm initial={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function DatasetDetail({ d, onClose, onEdit }: { d: Dataset; onClose(): void; onEdit(): void }) {
  const { members, backend, canEdit, saveDatasets, notify } = useStore()
  const confirm = useConfirm()
  const [dl, setDl] = useState('')
  const owner = members.find((m) => m.id === d.ownerId)
  const editable = canEdit(d.ownerId)

  const download = async (path: string, name: string) => {
    if (!backend) return
    setDl(path)
    try {
      const blob = await backend.downloadFile(path)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Download failed', 'err')
    } finally {
      setDl('')
    }
  }

  const remove = async () => {
    if (!backend || !(await confirm(`Delete dataset "${d.name}" and its uploaded files?`))) return
    try {
      for (const f of d.files) await backend.deleteFile(f.path, `Delete file ${f.name}`)
      await saveDatasets((x) => ({ datasets: x.datasets.filter((y) => y.id !== d.id) }), `Delete dataset: ${d.name}`)
      onClose()
    } catch {
      /* toast shown */
    }
  }

  const meta: [React.ReactNode, string, string | undefined][] = [
    [<MapPin className="size-4" />, 'Region', d.region],
    [<Calendar className="size-4" />, 'Temporal coverage', d.temporalCoverage],
    [<Globe2 className="size-4" />, 'Source', d.source],
    [<Scale className="size-4" />, 'License', d.license],
  ]

  return (
    <Modal open onClose={onClose} title={d.name} wide>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="blue">{d.category}</Badge>
        {d.format && <Badge>{d.format}</Badge>}
        {d.tags.map((t) => (
          <Badge key={t}>#{t}</Badge>
        ))}
      </div>
      {d.description && <p className="mt-4 text-sm whitespace-pre-wrap text-slate-700">{d.description}</p>}
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        {meta
          .filter(([, , v]) => v)
          .map(([icon, l, v]) => (
            <div key={l} className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm">
              <span className="mt-0.5 text-slate-400">{icon}</span>
              <div>
                <dt className="text-xs text-slate-500">{l}</dt>
                <dd className="font-medium text-slate-800">{v}</dd>
              </div>
            </div>
          ))}
      </dl>

      <h4 className="mt-6 mb-2 text-sm font-semibold text-slate-900">Files</h4>
      {d.files.length === 0 && d.links.length === 0 && <p className="text-sm text-slate-500">No files or links attached.</p>}
      <ul className="space-y-2">
        {d.files.map((f) => (
          <li key={f.path} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 ring-1 ring-slate-200">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-slate-800">{f.name}</div>
              <div className="text-xs text-slate-500">{fmtBytes(f.size)}</div>
            </div>
            <Button variant="secondary" busy={dl === f.path} icon={<Download className="size-4" />} onClick={() => download(f.path, f.name)}>
              Download
            </Button>
          </li>
        ))}
        {d.links.map((l) => (
          <li key={l} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 ring-1 ring-slate-200">
            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
              {isDriveLink(l) ? <HardDrive className="size-4 shrink-0 text-emerald-600" /> : <Link2 className="size-4 shrink-0 text-slate-400" />}
              <span className="truncate">{l}</span>
            </div>
            <a href={l} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
              Open <ExternalLink className="size-3.5" />
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Avatar member={owner} size={28} /> Added by <b className="text-slate-700">{owner?.name ?? 'Unknown'}</b> · {fmtDate(d.createdAt)}
        </div>
        {editable && (
          <div className="flex gap-2">
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={remove}>
              Delete
            </Button>
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={onEdit}>
              Edit
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

function DatasetForm({ initial, onClose }: { initial: Dataset; onClose(): void }) {
  const { saveDatasets, backend, notify, members, session, datasets } = useStore()
  const [d, setD] = useState(initial)
  const [pending, setPending] = useState<File[]>([])
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const isNew = !datasets.datasets.some((x) => x.id === initial.id)
  const set = <K extends keyof Dataset>(k: K, v: Dataset[K]) => setD((x) => ({ ...x, [k]: v }))

  const pick = (files: FileList | null) => {
    if (!files) return
    const ok: File[] = []
    for (const f of Array.from(files)) {
      if (f.size > MAX_UPLOAD_MB * 1024 * 1024) notify(`${f.name} is larger than ${MAX_UPLOAD_MB} MB. Upload it to Drive/Zenodo and add the link instead.`, 'err')
      else ok.push(f)
    }
    setPending((p) => [...p, ...ok])
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!backend) return
    setBusy(true)
    try {
      const uploaded = [...d.files]
      for (const [i, f] of pending.entries()) {
        setStatus(`Uploading ${i + 1}/${pending.length}: ${f.name}`)
        const safe = f.name.replace(/[^\w.\-]+/g, '_')
        const path = PATHS.datasetFile(d.id, safe)
        await backend.uploadFile(path, f, `Upload ${safe} to dataset "${d.name}" — by ${session?.login}`)
        uploaded.push({ path, name: safe, size: f.size })
      }
      setStatus('Saving catalogue…')
      const final = { ...d, files: uploaded, links: link.trim() ? [...d.links, link.trim()] : d.links }
      await saveDatasets(
        (x) => ({ datasets: isNew ? [final, ...x.datasets] : x.datasets.map((y) => (y.id === final.id ? final : y)) }),
        `${isNew ? 'Add' : 'Edit'} dataset: ${final.name}`,
      )
      onClose()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'err')
      setBusy(false)
      setStatus('')
    }
  }

  return (
    <Modal open onClose={busy ? () => {} : onClose} title={isNew ? 'Add dataset' : 'Edit dataset'} wide>
      <form onSubmit={save} className="space-y-4">
        <Field label="Dataset name">
          <Input required value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Lahore LULC 2000–2025 (30 m)" />
        </Field>
        <Field label="Description">
          <Textarea rows={3} value={d.description ?? ''} onChange={(e) => set('description', e.target.value)} placeholder="What it contains, processing steps, CRS, resolution…" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category">
            <Select value={d.category} onChange={(e) => set('category', e.target.value)}>
              {DATASET_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Format">
            <Input value={d.format ?? ''} onChange={(e) => set('format', e.target.value)} placeholder="GeoTIFF, Shapefile, CSV…" />
          </Field>
          <Field label="Contributor">
            <Select value={d.ownerId} onChange={(e) => set('ownerId', e.target.value)} disabled={!session?.isAdmin}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Region">
            <Input value={d.region ?? ''} onChange={(e) => set('region', e.target.value)} />
          </Field>
          <Field label="Temporal coverage">
            <Input value={d.temporalCoverage ?? ''} onChange={(e) => set('temporalCoverage', e.target.value)} placeholder="2015–2025" />
          </Field>
          <Field label="License">
            <Input value={d.license ?? ''} onChange={(e) => set('license', e.target.value)} placeholder="CC BY 4.0, internal…" />
          </Field>
        </div>
        <Field label="Source">
          <Input value={d.source ?? ''} onChange={(e) => set('source', e.target.value)} placeholder="USGS EarthExplorer, Copernicus, field survey…" />
        </Field>
        <Field label="Tags">
          <TagInput value={d.tags} onChange={(v) => set('tags', v)} placeholder="Add tags" />
        </Field>

        <div className="rounded-xl border border-dashed border-slate-300 p-4">
          <label className="flex cursor-pointer flex-col items-center gap-1 text-center text-sm text-slate-600">
            <FileUp className="size-6 text-brand-500" />
            <span className="font-medium text-brand-600">Choose files to upload</span>
            <span className="text-xs text-slate-500">Up to {MAX_UPLOAD_MB} MB each. Zip shapefiles first. Larger data → add a link below.</span>
            <input type="file" multiple className="hidden" onChange={(e) => pick(e.target.files)} />
          </label>
          {(d.files.length > 0 || pending.length > 0) && (
            <ul className="mt-3 space-y-1 text-sm">
              {d.files.map((f) => (
                <li key={f.path} className="flex justify-between text-slate-600">
                  <span className="truncate">{f.name}</span>
                  <span className="text-xs text-slate-400">{fmtBytes(f.size)} · uploaded</span>
                </li>
              ))}
              {pending.map((f, i) => (
                <li key={i} className="flex items-center justify-between text-slate-800">
                  <span className="truncate">{f.name}</span>
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    {fmtBytes(f.size)}
                    <button type="button" onClick={() => setPending((p) => p.filter((_, j) => j !== i))} aria-label="Remove">
                      <X className="size-3.5" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Field label="Google Drive or other link (for big files: Drive, Zenodo, GEE asset…)" hint={d.links.length ? `Already attached: ${d.links.length} link(s)` : undefined}>
          <Input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
        </Field>
        <div className="flex items-center justify-between gap-3 pt-2">
          <span className="text-xs text-slate-500">{status}</span>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" busy={busy}>
              {isNew ? 'Add dataset' : 'Save'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

/** Lab Google Drive: open it, or browse its files right here */
function DrivePanel() {
  const { incharge, session } = useStore()
  const [show, setShow] = useState(false)
  const url = incharge.settings?.driveFolderUrl
  const id = driveFolderId(url)
  if (!url)
    return session?.isAdmin ? (
      <Card className="mb-6 flex flex-wrap items-center gap-4 border-dashed bg-emerald-50/50 p-5">
        <HardDrive className="size-8 text-emerald-600" />
        <div className="flex-1">
          <div className="font-semibold text-slate-900">Connect the lab's Google Drive</div>
          <div className="text-sm text-slate-600">Keep big rasters and shared files in one Drive folder. It takes 3 steps.</div>
        </div>
        <Link to="/manage" className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
          Connect Google Drive
        </Link>
      </Card>
    ) : null
  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <HardDrive className="size-8 text-emerald-600" />
        <div className="flex-1">
          <div className="font-semibold text-slate-900">Lab Google Drive</div>
          <div className="text-sm text-slate-600">Large files live here. Add the Drive link of a file or folder to a dataset entry so others can find it.</div>
        </div>
        {id && (
          <Button variant="secondary" onClick={() => setShow(!show)}>
            {show ? 'Hide files' : 'Show files here'}
          </Button>
        )}
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
          Open in Drive <ExternalLink className="size-4" />
        </a>
      </div>
      {show && id && (
        <div className="mt-4">
          <iframe title="Lab Google Drive" src={driveEmbedUrl(id)} className="h-96 w-full rounded-xl border border-slate-200 bg-white" />
          <p className="mt-2 text-xs text-slate-500">You see the files your Google account can open. If this stays empty, sign in to Google in this browser, or use Open in Drive.</p>
        </div>
      )}
    </Card>
  )
}
