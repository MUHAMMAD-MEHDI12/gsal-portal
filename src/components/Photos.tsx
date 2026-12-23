import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { uid, useStore } from '../lib/store'
import type { Photo } from '../lib/types'

// Photos live in the PRIVATE data repository, so they are fetched with the member's sign-in
// (never by a public link). Loaded photos are kept for the session.
const cache = new Map<string, Promise<string>>()

export function usePhotoUrl(path?: string) {
  const { backend } = useStore()
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!path || !backend) return
    let live = true
    if (!cache.has(path)) cache.set(path, backend.downloadFile(path).then((b) => URL.createObjectURL(b)))
    cache
      .get(path)!
      .then((u) => live && setUrl(u))
      .catch(() => cache.delete(path))
    return () => {
      live = false
    }
  }, [path, backend])
  return url
}

export function RepoImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const url = usePhotoUrl(path)
  return url ? <img src={url} alt={alt} className={className} /> : <span className={'inline-grid place-items-center bg-slate-100 text-xs text-slate-400 ' + (className ?? '')}>Loading photo…</span>
}

/** Shrinks a photo to at most 1600 px and JPEG, so the repository stays light. */
async function shrink(file: File): Promise<File> {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 1600 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.82))
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

/** Add photos (with captions) to an item in a form. */
export function PhotoField({ value = [], onChange, folder }: { value?: Photo[]; onChange(v: Photo[]): void; folder: string }) {
  const { backend, notify } = useStore()
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const add = async (files: FileList | null) => {
    if (!files?.length || !backend) return
    setBusy(true)
    try {
      const added: Photo[] = []
      for (const f of Array.from(files)) {
        if (!f.type.startsWith('image/')) continue
        const small = await shrink(f)
        const path = `media/${folder}/${uid()}.jpg`
        await backend.uploadFile(path, small, `Photo: ${f.name}`)
        added.push({ path, caption: '' })
      }
      onChange([...value, ...added])
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Photo upload failed', 'err')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        {value.map((p, i) => (
          <div key={p.path} className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
            <div className="relative">
              <RepoImage path={p.path} alt={p.caption || 'Photo'} className="h-32 w-full rounded-lg object-cover" />
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute top-1.5 right-1.5 rounded-full bg-white/90 p-1 text-slate-600 shadow hover:text-red-600" aria-label="Remove photo">
                <X className="size-4" />
              </button>
            </div>
            <input defaultValue={p.caption ?? ''} onBlur={(e) => e.target.value !== (p.caption ?? '') && onChange(value.map((x, j) => (j === i ? { ...x, caption: e.target.value.trim() } : x)))} placeholder="Caption, e.g. Team at the World GIS Day seminar" className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm" aria-label="Photo caption" />
          </div>
        ))}
      </div>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50 disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {busy ? 'Uploading…' : 'Add photos'}
      </button>
      <p className="mt-1 text-xs text-slate-500">Real photos only. They appear as figures in the progress report and stay private to lab members.</p>
    </div>
  )
}
