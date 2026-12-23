import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, ExternalLink, Link2, Video } from 'lucide-react'
import { useStore, today, fmtDate } from '../lib/store'
import { Button, Card, Input, PageHeader } from '../components/ui'
import type { LabSettings } from '../lib/types'

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** A private, hard-to-guess room name for the lab, made once. */
function newRoom() {
  const a = crypto.getRandomValues(new Uint8Array(6))
  return `https://meet.jit.si/GSAL-Lab-${Array.from(a, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 10)}`
}

function JoinButton({ link, big }: { link: string; big?: boolean }) {
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className={'inline-flex items-center gap-2 rounded-xl bg-emerald-600 font-semibold text-white shadow hover:bg-emerald-700 ' + (big ? 'px-5 py-3 text-lg' : 'px-4 py-2')}>
      <Video className={big ? 'size-5' : 'size-4'} /> Join meeting
    </a>
  )
}

/** Banner shown on the dashboard while a meeting is on. */
export function LiveMeetingPill() {
  const { incharge } = useStore()
  const live = incharge.settings?.liveMeeting
  if (!live) return null
  return (
    <a href={live.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-semibold text-white shadow ring-1 ring-emerald-300 hover:bg-emerald-600">
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
        <span className="relative inline-flex size-2.5 rounded-full bg-white" />
      </span>
      Meeting now: {live.title} · Join
    </a>
  )
}

export default function Meetings() {
  const { incharge, session, saveIncharge } = useStore()
  const admin = !!session?.isAdmin
  const settings: LabSettings = incharge.settings ?? {}
  const live = settings.liveMeeting
  const room = settings.meetingLink
  const [title, setTitle] = useState('Lab meeting')
  const [linkDraft, setLinkDraft] = useState(room ?? '')
  const [busy, setBusy] = useState(false)
  useEffect(() => setLinkDraft(room ?? ''), [room])
  const t = today()
  const upcoming = incharge.events.filter((e) => e.type === 'Meeting' && (e.endDate || e.date) >= t).sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))

  const saveSettings = async (patch: Partial<LabSettings>, msg: string) => {
    setBusy(true)
    try {
      await saveIncharge((f) => ({ ...f, settings: { ...(f.settings ?? {}), ...patch } }), msg)
    } finally {
      setBusy(false)
    }
  }
  const start = async () => {
    const link = room || newRoom()
    // open the room right away (inside the click, so the browser allows the new tab)
    window.open(link, '_blank', 'noopener')
    await saveSettings({ meetingLink: link, liveMeeting: { title: title.trim() || 'Lab meeting', link, startedAt: new Date().toISOString(), by: session?.login } }, `Meeting started: ${title}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Meetings" subtitle="Lab video meetings. The meeting opens in a new tab: allow your camera and microphone when the browser asks." />

      {live ? (
        <Card className="border-2 border-emerald-400 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold tracking-wide text-emerald-700 uppercase">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                </span>
                Happening now
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{live.title}</div>
              <div className="text-slate-500">Started at {timeOf(live.startedAt)}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <JoinButton link={live.link} big />
              {admin && (
                <Button variant="secondary" busy={busy} onClick={() => saveSettings({ liveMeeting: undefined }, 'Meeting ended')}>
                  End meeting
                </Button>
              )}
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-6">
          {admin ? (
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-64 flex-1">
                <span className="text-sm font-semibold text-slate-700">Meeting title</span>
                <Input className="mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <Button onClick={start} busy={busy}>
                <Video className="size-4" /> Start meeting now
              </Button>
            </div>
          ) : (
            <p className="text-slate-600">No meeting right now. When Sir starts one, a green “Join” button appears here and on the dashboard.</p>
          )}
          {admin && <p className="mt-3 text-sm text-slate-500">Everyone sees a green “Join” button on the dashboard until you click “End meeting”.</p>}
        </Card>
      )}

      <Card className="p-6">
        <h2 className="text-lg font-bold text-slate-900">Upcoming meetings</h2>
        {upcoming.length ? (
          <ul className="mt-3 divide-y divide-slate-100">
            {upcoming.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold text-slate-900">{e.title}</div>
                  <div className="text-sm text-slate-500">
                    {fmtDate(e.date)}
                    {e.time && ` · ${e.time}`}
                    {e.location && ` · ${e.location}`}
                  </div>
                </div>
                {(e.link || room) && e.date === t ? <JoinButton link={e.link || room!} /> : <span className="text-sm text-slate-400">Join link appears on the day</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-slate-500">No meetings scheduled.</p>
        )}
        {admin && (
          <Link to="/calendar" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            <CalendarPlus className="size-4" /> Schedule a meeting in the Calendar
          </Link>
        )}
      </Card>

      {admin && (
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Link2 className="size-5" /> Lab meeting room
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            The portal makes a private Jitsi room for the lab (free, no app needed). If you prefer, paste your own Google Meet or Zoom link instead.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Input className="min-w-72 flex-1" value={linkDraft} onChange={(e) => setLinkDraft(e.target.value)} placeholder="Made automatically when you start the first meeting" />
            <Button variant="secondary" busy={busy} disabled={!/^https:\/\//.test(linkDraft.trim()) || linkDraft.trim() === room} onClick={() => saveSettings({ meetingLink: linkDraft.trim() }, 'Meeting room link')}>
              Save link
            </Button>
            {room && (
              <a href={room} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">
                <ExternalLink className="size-4" /> Open room
              </a>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">Free Jitsi rooms end after about 95 minutes; the first person to join may be asked to sign in with Google or GitHub.</p>
        </Card>
      )}
    </div>
  )
}
