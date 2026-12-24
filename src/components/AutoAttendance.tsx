import { useEffect, useRef } from 'react'
import { today, useStore } from '../lib/store'
import { usePresence } from '../lib/presence'
import { isWeekend } from '../lib/attendance'
import type { AttendanceStatus } from '../lib/types'

/**
 * Marks Present by itself when a member opens the dashboard on the lab Wi-Fi on a weekday.
 * Away from the lab nothing is marked: the member chooses Work from home themselves.
 * A working day left unmarked counts as Absent once it is over (see tally).
 * Never changes a mark the member or Sir made.
 */
export function AutoAttendance() {
  const { session, attendance, saveAttendance, loading, incharge } = useStore()
  const { onLabWifi } = usePresence()
  // lab Wi-Fi addresses set by Sir in Manage → Lab Wi-Fi; without them everyone opening the dashboard counts as present
  const labConfigured = (incharge.settings?.labIps ?? []).length > 0
  const me = session?.member && !session.member.isIncharge ? session.member : undefined
  const doneFor = useRef('')

  useEffect(() => {
    if (!me || loading || !attendance[me.id]) return
    const d = today()
    if (isWeekend(d)) return
    // an automatic "Work from home" left by an older version of the dashboard is removed: WFH is only ever chosen by the member
    const stale = attendance[me.id].days[d]
    if (stale?.auto && stale.s === 'WFH' && doneFor.current !== `${d}:clean`) {
      doneFor.current = `${d}:clean`
      saveAttendance(
        me.id,
        (a) => {
          const o = a.days[d]
          if (!(o?.auto && o.s === 'WFH')) return a
          const { s: _s, auto: _a, at: _t, ...rest } = o
          if (Object.keys(rest).length) a.days[d] = rest
          else delete a.days[d]
          return a
        },
        `Attendance ${d}: remove automatic Work from home`,
      ).catch(() => (doneFor.current = ''))
      return
    }
    if (!labConfigured || !onLabWifi) return // only on the lab Wi-Fi
    const want: AttendanceStatus = 'P'
    const rec = attendance[me.id].days[d]
    const key = `${d}:${want}`
    if (doneFor.current === key) return
    if (rec?.s) return
    doneFor.current = key
    saveAttendance(
      me.id,
      (a) => {
        const old = a.days[d] ?? {}
        if (old.s) return a // someone marked it meanwhile
        a.days[d] = { ...old, s: want, auto: true, at: new Date().toISOString() }
        return a
      },
      `Attendance ${d}: ${want} (automatic)`,
      'Attendance marked: Present (lab Wi-Fi)',
    ).catch(() => {
      doneFor.current = ''
    })
  }, [me, loading, attendance, onLabWifi, labConfigured, saveAttendance])

  return null
}
