import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DemoBackend, GitHubBackend, verifyGitHubToken, type Backend } from './backend'
import { PATHS } from './config'
import { playChime } from './chime'
import { EMPTY_DATASETS, EMPTY_INCHARGE, MEMBERS, demoSeed, emptyProgress, normalizeIncharge, normalizeMembers } from './seed'
import type { AttendanceFile, DatasetsFile, InchargeFile, Member, MembersFile, ProgressFile, Session } from './types'

const TOKEN_KEY = 'gsal.token'

export const emptyAttendance = (memberId: string): AttendanceFile => ({ memberId, days: {} })

interface Toast {
  id: number
  kind: 'ok' | 'err'
  text: string
}

interface Store {
  session: Session | null
  loading: boolean
  members: Member[]
  membersFile: MembersFile
  progress: Record<string, ProgressFile>
  attendance: Record<string, AttendanceFile>
  incharge: InchargeFile
  datasets: DatasetsFile
  /** Tasks this person may see: their own, or all for the admin */
  visibleTasks: InchargeFile['tasks']
  backend: Backend | null
  toasts: Toast[]
  signIn(token: string, remember: boolean): Promise<void>
  signInDemo(asMember?: boolean): Promise<void>
  signOut(): void
  /** Repo owner only: act as lab admin in this browser, to test tagging and email */
  adminMode: boolean
  setAdminMode(on: boolean): void
  refresh(): Promise<void>
  canEdit(memberId: string): boolean
  saveProgress(memberId: string, mutate: (p: ProgressFile) => ProgressFile, msg: string): Promise<void>
  saveAttendance(memberId: string, mutate: (a: AttendanceFile) => AttendanceFile, msg: string, okMsg?: string): Promise<void>
  saveIncharge(mutate: (p: InchargeFile) => InchargeFile, msg: string): Promise<void>
  saveDatasets(mutate: (p: DatasetsFile) => DatasetsFile, msg: string): Promise<void>
  saveMembers(mutate: (p: MembersFile) => MembersFile, msg: string): Promise<void>
  notify(text: string, kind?: 'ok' | 'err'): void
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [backend, setBackend] = useState<Backend | null>(null)
  const [loading, setLoading] = useState(false)
  const [membersFile, setMembersFile] = useState<MembersFile>(MEMBERS)
  const [progress, setProgress] = useState<Record<string, ProgressFile>>({})
  const [attendance, setAttendance] = useState<Record<string, AttendanceFile>>({})
  const [incharge, setIncharge] = useState<InchargeFile>(EMPTY_INCHARGE)
  const [datasets, setDatasets] = useState<DatasetsFile>(EMPTY_DATASETS)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [adminMode, setAdminModeState] = useState(() => {
    try {
      return localStorage.getItem('gsal.adminMode') === '1'
    } catch {
      return false
    }
  })
  const setAdminMode = useCallback((on: boolean) => {
    setAdminModeState(on)
    try {
      if (on) localStorage.setItem('gsal.adminMode', '1')
      else localStorage.removeItem('gsal.adminMode')
    } catch {
      /* ignore */
    }
  }, [])
  const toastId = useRef(0)

  const notify = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = ++toastId.current
    setToasts((t) => [...t, { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'err' ? 7000 : 3000)
  }, [])

  const loadAll = useCallback(async (b: Backend) => {
    const mf = normalizeMembers(await b.readJSON<MembersFile>(PATHS.members, MEMBERS))
    const students = mf.members.filter((m) => !m.isIncharge)
    const [inc, ds, att, ...prog] = await Promise.all([
      b.readJSON<InchargeFile>(PATHS.incharge, EMPTY_INCHARGE),
      b.readJSON<DatasetsFile>(PATHS.datasets, EMPTY_DATASETS),
      Promise.all(students.map((m) => b.readJSON<AttendanceFile>(PATHS.attendance(m.id), emptyAttendance(m.id)))),
      ...students.map((m) => b.readJSON<ProgressFile>(PATHS.progress(m.id), emptyProgress(m.id))),
    ])
    setAttendance(Object.fromEntries(students.map((m, i) => [m.id, att[i]])))
    setMembersFile(mf)
    setIncharge(normalizeIncharge(inc))
    setDatasets(ds)
    setProgress(Object.fromEntries(students.map((m, i) => [m.id, prog[i]])))
    return mf
  }, [])

  const start = useCallback(
    async (b: Backend, login: string, avatarUrl: string | undefined, repoAdmin: boolean, mode: Session['mode']) => {
      setLoading(true)
      try {
        const mf = await loadAll(b)
        const member = mf.members.find((m) => m.githubUsername && m.githubUsername.toLowerCase() === login.toLowerCase())
        setBackend(b)
        // Sir (Lab Incharge) is the lab admin. The repo owner, if they are a student, is NOT:
        // they only get the setup page and otherwise see the portal like any member.
        const isAdmin = !!member?.isIncharge || (repoAdmin && !member)
        setSession({ login, avatarUrl, member, isAdmin, canSetup: isAdmin || repoAdmin, mode })
      } finally {
        setLoading(false)
      }
    },
    [loadAll],
  )

  const signIn = useCallback(
    async (token: string, remember: boolean) => {
      const info = await verifyGitHubToken(token.trim())
      ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token.trim())
      await start(new GitHubBackend(token.trim()), info.login, info.avatarUrl, info.isRepoAdmin, 'github')
    },
    [start],
  )

  const signInDemo = useCallback(
    async (asMember?: boolean) => {
      // demo: as Sir (admin), or as a member (Bilal) to see tags, tasks and "For you"
      await start(new DemoBackend(demoSeed()), asMember ? 'bilal-demo' : 'adeelpu', undefined, !asMember, 'demo')
    },
    [start],
  )

  const signOut = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY)
      sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      /* storage may be unavailable */
    }
    setSession(null)
    setBackend(null)
    setProgress({})
    setAttendance({})
  }, [])

  // Resume a saved session
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
    if (saved) {
      const remember = !!localStorage.getItem(TOKEN_KEY)
      setLoading(true)
      signIn(saved, remember).catch(() => {
        signOut()
        setLoading(false)
      })
    }
  }, [signIn, signOut])

  const canEdit = useCallback(
    (memberId: string) => !!session && (session.isAdmin || (session.canSetup && adminMode) || session.member?.id === memberId),
    [session, adminMode],
  )

  const guard = useCallback(
    async <T,>(fn: () => Promise<T>, okMsg: string) => {
      try {
        const r = await fn()
        notify(okMsg)
        return r
      } catch (e) {
        notify(e instanceof Error ? e.message : 'Save failed', 'err')
        throw e
      }
    },
    [notify],
  )

  const commitMsg = useCallback((msg: string) => `${msg} — by ${session?.login ?? 'unknown'}`, [session])

  const saveProgress: Store['saveProgress'] = useCallback(
    async (memberId, mutate, msg) => {
      if (!backend) return
      const next = await guard(
        () => backend.updateJSON(PATHS.progress(memberId), emptyProgress(memberId), mutate, commitMsg(msg)),
        'Saved',
      )
      setProgress((p) => ({ ...p, [memberId]: next }))
    },
    [backend, guard, commitMsg],
  )
  const saveAttendance: Store['saveAttendance'] = useCallback(
    async (memberId, mutate, msg, okMsg = 'Saved') => {
      if (!backend) return
      const next = await guard(() => backend.updateJSON(PATHS.attendance(memberId), emptyAttendance(memberId), mutate, commitMsg(msg)), okMsg)
      setAttendance((a) => ({ ...a, [memberId]: next }))
    },
    [backend, guard, commitMsg],
  )
  const saveIncharge: Store['saveIncharge'] = useCallback(
    async (mutate, msg) => {
      if (!backend) return
      setIncharge(normalizeIncharge(await guard(() => backend.updateJSON(PATHS.incharge, EMPTY_INCHARGE, (c) => mutate(normalizeIncharge(c)), commitMsg(msg)), 'Saved')))
    },
    [backend, guard, commitMsg],
  )
  const saveDatasets: Store['saveDatasets'] = useCallback(
    async (mutate, msg) => {
      if (!backend) return
      setDatasets(await guard(() => backend.updateJSON(PATHS.datasets, EMPTY_DATASETS, mutate, commitMsg(msg)), 'Saved'))
    },
    [backend, guard, commitMsg],
  )
  const saveMembers: Store['saveMembers'] = useCallback(
    async (mutate, msg) => {
      if (!backend) return
      setMembersFile(normalizeMembers(await guard(() => backend.updateJSON(PATHS.members, MEMBERS, (c) => mutate(normalizeMembers(c)), commitMsg(msg)), 'Saved')))
    },
    [backend, guard, commitMsg],
  )

  const refresh = useCallback(async () => {
    if (!backend) return
    setLoading(true)
    try {
      await loadAll(backend)
    } finally {
      setLoading(false)
    }
  }, [backend, loadAll])

  // ---------- live updates ----------
  // Every 10 s (and when the tab comes back into view) ask GitHub whether the data changed.
  // Unchanged answers are free (HTTP 304); on a change, reload quietly and announce what is new for you.
  const lastVersion = useRef('')
  const before = useRef<InchargeFile | null>(null)
  useEffect(() => {
    before.current = incharge
  }, [incharge])
  useEffect(() => {
    if (!backend || !session) return
    let stopped = false
    let busy = false
    const me = session.member?.id
    const mine = (by?: string) => !!by && (by === me || by === session.login)
    const check = async () => {
      if (busy || stopped || document.visibilityState !== 'visible') return
      busy = true
      try {
        const v = await backend.latestVersion()
        if (!lastVersion.current) {
          lastVersion.current = v
          return
        }
        if (v === lastVersion.current) return
        lastVersion.current = v
        const old = before.current
        const next = normalizeIncharge(await backend.readJSON<InchargeFile>(PATHS.incharge, EMPTY_INCHARGE))
        await loadAll(backend)
        if (!old || !me) return
        let fresh = 0
        const tell = (text: string) => {
          fresh++
          notify(text)
        }
        const oldTasks = new Set(old.tasks.map((t) => t.id))
        for (const t of next.tasks) if (!oldTasks.has(t.id) && t.assignees.includes(me) && !mine(t.createdBy)) tell(`New task: ${t.title}`)
        const oldAnn = new Set(old.announcements.map((a) => a.id))
        for (const a of next.announcements) if (!oldAnn.has(a.id) && (!a.to?.length || a.to.includes(me)) && !mine(a.createdBy)) tell(a.to?.length ? `Sir tagged you: ${a.title}` : `New announcement: ${a.title}`)
        // new replies on things you were tagged in, were given, or wrote
        const seen = new Set([...old.announcements, ...old.tasks].flatMap((x) => (x.replies ?? []).map((r) => r.id)))
        for (const x of [...next.announcements, ...next.tasks]) {
          const involved = session.isAdmin || mine(x.createdBy) || ('to' in x && x.to?.includes(me)) || ('assignees' in x && x.assignees.includes(me))
          if (!involved) continue
          for (const r of x.replies ?? []) if (!seen.has(r.id) && !mine(r.by)) tell(`${membersFile.members.find((m) => m.id === r.by)?.name ?? r.by} replied on “${x.title}”`)
        }
        if (fresh) playChime()
      } catch {
        /* offline or rate-limited: try again next time */
      } finally {
        busy = false
      }
    }
    const id = setInterval(check, 10000)
    const onShow = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('focus', onShow)
    check()
    return () => {
      stopped = true
      clearInterval(id)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', onShow)
    }
  }, [backend, session, loadAll, notify, membersFile.members])

  const effective = useMemo<Session | null>(() => (session && session.canSetup && !session.isAdmin && adminMode ? { ...session, isAdmin: true } : session), [session, adminMode])

  const visibleTasks = useMemo(
    () => incharge.tasks.filter((t) => !!effective && (effective.isAdmin || (!!effective.member && t.assignees.includes(effective.member.id)))),
    [incharge.tasks, effective],
  )

  const value = useMemo<Store>(
    () => ({
      visibleTasks,
      session: effective,
      adminMode,
      setAdminMode,
      loading,
      members: membersFile.members,
      membersFile,
      progress,
      attendance,
      incharge,
      datasets,
      backend,
      toasts,
      signIn,
      signInDemo,
      signOut,
      refresh,
      canEdit,
      saveProgress,
      saveAttendance,
      saveIncharge,
      saveDatasets,
      saveMembers,
      notify,
    }),
    [effective, adminMode, setAdminMode, session, loading, membersFile, progress, attendance, saveAttendance, incharge, visibleTasks, datasets, backend, toasts, signIn, signInDemo, signOut, refresh, canEdit, saveProgress, saveIncharge, saveDatasets, saveMembers, notify],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// ---------- helpers ----------
/** Can the signed-in person edit/delete something created by `ownerId` (member id or GitHub login)? */
export function useCanManage() {
  const { session } = useStore()
  return (owner?: string) => !!session && (session.isAdmin || (!!owner && (owner === session.member?.id || owner === session.login)))
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const today = () => {
  const x = new Date()
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
/** days from today until date (negative = overdue) */
export function daysUntil(date?: string) {
  if (!date) return Infinity
  return Math.round((new Date(date + 'T00:00:00').getTime() - new Date(today() + 'T00:00:00').getTime()) / 86400000)
}

export function completion(p?: ProgressFile) {
  if (!p || p.milestones.length === 0) return 0
  return Math.round((p.milestones.filter((m) => m.status === 'done').length / p.milestones.length) * 100)
}
export function lastUpdate(p?: ProgressFile) {
  if (!p || p.updates.length === 0) return undefined
  return [...p.updates].sort((a, b) => b.date.localeCompare(a.date))[0]
}
export function daysSince(date?: string) {
  if (!date) return Infinity
  return -daysUntil(date)
}
export function fmtDate(date?: string) {
  if (!date) return '—'
  return new Date(date + (date.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(2)} GB`
}

/** Name people are called by: "Hafiz Muhammad Bilal Tipu" → "Bilal", "Syeda Sadia Bano Bukhari" → "Sadia" */
export function shortName(name: string) {
  if (/^dr\.?\s/i.test(name)) return 'Dr. ' + (name.split(' ')[1] ?? '')
  const parts = name.split(' ').filter((w) => !/^(dr\.?|syeda|syed|hafiz|muhammad)$/i.test(w))
  return parts[0] ?? name.split(' ')[0]
}
