import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from './store'
import type { PresenceFile } from './types'

/**
 * "In the lab" status.
 * While a member has the dashboard open, it checks the public internet address of the network they're on.
 * If it's the lab's Wi-Fi (set once by the admin), it marks them as in the lab every few minutes.
 * Others see them as "In the lab" until 15 minutes after the last mark.
 * The member's IP is only compared in their own browser and never saved. Only the latest time is kept
 * (no history), in presence.json on a separate "presence" branch of the data repo.
 * Members opt in per device.
 */
const BRANCH = 'presence'
const PATH = 'presence.json'
const BEAT_MS = 5 * 60_000 // mark every 5 minutes while on lab Wi-Fi
const POLL_MS = 2 * 60_000 // refresh everyone's status every 2 minutes
const FRESH_MS = 15 * 60_000 // counted as "in the lab" for 15 minutes after the last mark
const OPT_KEY = 'gsal.presence'
const EMPTY: PresenceFile = { members: {} }

/**
 * This network's public IPv4 address. Tries several services in turn, because some networks
 * block or time out on one of them (api.ipify.org times out on the lab's network).
 * IPv4 only, so every device on the same Wi-Fi gets the same answer.
 */
const IP_SERVICES = ['https://ipv4.icanhazip.com/', 'https://api.ipify.org/', 'https://ipinfo.io/ip', 'https://v4.ident.me/']
const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/

export async function publicIp(): Promise<string | null> {
  for (const url of IP_SERVICES) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 4000)
      const r = await fetch(url, { cache: 'no-store', signal: ctrl.signal })
      clearTimeout(timer)
      const ip = (await r.text()).trim()
      if (r.ok && IPV4.test(ip)) return ip
    } catch {
      /* try the next one */
    }
  }
  return null
}

interface Presence {
  /** member id -> since (ISO) for everyone in the lab now */
  inLab: Record<string, string>
  enabled: boolean
  setEnabled(on: boolean): void
  /** the network this device is on right now */
  onLabWifi: boolean | null
  labConfigured: boolean
}

const Ctx = createContext<Presence>({ inLab: {}, enabled: false, setEnabled() {}, onLabWifi: null, labConfigured: false })
export const usePresence = () => useContext(Ctx)

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { backend, session, incharge } = useStore()
  const labIps = useMemo(() => incharge.settings?.labIps ?? [], [incharge.settings?.labIps])
  const [file, setFile] = useState<PresenceFile>(EMPTY)
  const [onLabWifi, setOnLabWifi] = useState<boolean | null>(null)
  const [now, setNow] = useState(Date.now())
  const [enabled, setEnabledState] = useState(() => {
    try {
      return localStorage.getItem(OPT_KEY) === '1'
    } catch {
      return false
    }
  })
  const me = session?.member?.id
  const busy = useRef(false)

  const setEnabled = useCallback(
    (on: boolean) => {
      setEnabledState(on)
      try {
        if (on) localStorage.setItem(OPT_KEY, '1')
        else localStorage.removeItem(OPT_KEY)
      } catch {
        /* ignore */
      }
      // switching off removes you from the list straight away
      if (!on && backend && me && session?.mode === 'github')
        backend
          .updateJSON<PresenceFile>(PATH, EMPTY, (f) => {
            delete f.members[me]
            return f
          }, 'Presence: left', BRANCH)
          .then(setFile)
          .catch(() => {})
    },
    [backend, me, session?.mode],
  )

  // read everyone's status
  const poll = useCallback(async () => {
    if (!backend) return
    if (session?.mode === 'demo') {
      const t = new Date(Date.now() - 40 * 60_000).toISOString()
      setFile({ members: { 'iqra-komal': { lastSeen: new Date().toISOString(), since: t }, 'syeda-sadia-bano-bukhari': { lastSeen: new Date().toISOString(), since: t } } })
      return
    }
    try {
      setFile(await backend.readJSON<PresenceFile>(PATH, EMPTY, BRANCH))
    } catch {
      /* offline: keep last */
    }
    setNow(Date.now())
  }, [backend, session?.mode])

  // mark myself if I'm on the lab Wi-Fi
  const beat = useCallback(async () => {
    if (!backend || !me || !labIps.length || busy.current) return
    busy.current = true
    try {
      const ip = await publicIp()
      const here = !!ip && labIps.includes(ip)
      setOnLabWifi(ip ? here : null)
      if (!enabled || !here || session?.mode !== 'github') return
      const t = new Date().toISOString()
      const next = await backend.updateJSON<PresenceFile>(
        PATH,
        EMPTY,
        (f) => {
          const prev = f.members[me]
          const fresh = prev && Date.now() - new Date(prev.lastSeen).getTime() < FRESH_MS
          f.members[me] = { lastSeen: t, since: fresh ? prev.since : t }
          // tidy: drop anyone not seen today, so no history builds up
          for (const [id, v] of Object.entries(f.members)) if (Date.now() - new Date(v.lastSeen).getTime() > 12 * 3600_000) delete f.members[id]
          return f
        },
        'Presence: in the lab',
        BRANCH,
      )
      setFile(next)
    } catch {
      /* try again next beat */
    } finally {
      busy.current = false
    }
  }, [backend, me, labIps, enabled, session?.mode])

  useEffect(() => {
    if (!session) return
    poll()
    beat()
    const a = setInterval(poll, POLL_MS)
    const b = setInterval(beat, BEAT_MS)
    const c = setInterval(() => setNow(Date.now()), 60_000)
    const vis = () => document.visibilityState === 'visible' && (beat(), poll())
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(a)
      clearInterval(b)
      clearInterval(c)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [session, poll, beat])

  const inLab = useMemo(() => {
    const out: Record<string, string> = {}
    for (const [id, v] of Object.entries(file.members)) if (now - new Date(v.lastSeen).getTime() < FRESH_MS) out[id] = v.since
    return out
  }, [file, now])

  return <Ctx.Provider value={{ inLab, enabled, setEnabled, onLabWifi, labConfigured: labIps.length > 0 || session?.mode === 'demo' }}>{children}</Ctx.Provider>
}
