import { useEffect, useRef, useState } from 'react'
import { today, useStore } from '../lib/store'
import { usePresence } from '../lib/presence'
import { isWeekend } from '../lib/attendance'
import type { AttendanceStatus } from '../lib/types'

/**
 * Marks today's attendance by itself when a member opens the dashboard on a weekday:
 * Present on the lab Wi-Fi, otherwise Work from home. Never changes a mark the member
 * (or Sir) made, and turns an automatic "Work from home" into "Present" once they open
 * the dashboard on the lab Wi-Fi.
 */
export function AutoAttendance() {
  const { session, attendance, saveAttendance, loading, incharge } = useStore()
  const { onLabWifi } = usePresence()
  // lab Wi-Fi addresses set by Sir in Manage → Lab Wi-Fi; without them everyone opening the dashboard counts as present
  const labConfigured = (incharge.settings?.labIps ?? []).length > 0
  const me = session?.member && !session.member.isIncharge ? session.member : undefined
  const [waited, setWaited] = useState(false)
  const doneFor = useRef('')

  // give the Wi-Fi check a few seconds before deciding
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 12000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!me || loading || !attendance[me.id]) return
    const d = today()
    if (isWeekend(d)) return
    if (labConfigured && onLabWifi === null && !waited) return // still checking the Wi-Fi
    const want: AttendanceStatus = !labConfigured || onLabWifi ? 'P' : 'WFH'
    const rec = attendance[me.id].days[d]
    const key = `${d}:${want}`
    if (doneFor.current === key) return
    const needs = !rec?.s || (rec.auto && rec.s === 'WFH' && want === 'P')
    if (!needs) return
    doneFor.current = key
    saveAttendance(
      me.id,
      (a) => {
        const old = a.days[d] ?? {}
        if (old.s && !(old.auto && old.s === 'WFH' && want === 'P')) return a // someone marked it meanwhile
        a.days[d] = { ...old, s: want, auto: true, at: new Date().toISOString() }
        return a
      },
      `Attendance ${d}: ${want} (automatic)`,
      want === 'P' ? 'Attendance marked: Present' : 'Attendance marked: Work from home',
    ).catch(() => {
      doneFor.current = ''
    })
  }, [me, loading, attendance, onLabWifi, labConfigured, waited, saveAttendance])

  return null
}
