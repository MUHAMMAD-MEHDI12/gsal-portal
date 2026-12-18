import type { LabEvent } from './types'

/** Links that put an event into the person's own calendar app, so their phone gives reminders. */

const compact = (date: string, time?: string) => date.replace(/-/g, '') + (time ? 'T' + time.replace(':', '') + '00' : '')

function addDays(date: string, n: number) {
  const d = new Date(date + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function range(e: LabEvent) {
  if (e.time) {
    const [h, m] = e.time.split(':').map(Number)
    const end = `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    return [compact(e.date, e.time), compact(e.endDate || e.date, end)]
  }
  return [compact(e.date), compact(addDays(e.endDate || e.date, 1))]
}

export function googleCalendarUrl(e: LabEvent) {
  const [s, en] = range(e)
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${e.type}: ${e.title}`,
    dates: `${s}/${en}`,
    details: [e.details, e.link].filter(Boolean).join('\n'),
    location: e.location ?? '',
    ctz: 'Asia/Karachi',
  })
  return `https://calendar.google.com/calendar/render?${p}`
}

/** .ics file for Outlook / Apple Calendar, with a reminder 1 day and 1 hour before */
export function icsFile(e: LabEvent) {
  const [s, en] = range(e)
  const esc = (t = '') => t.replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n')
  const dt = (v: string) => (v.includes('T') ? `;TZID=Asia/Karachi:${v}` : `;VALUE=DATE:${v}`)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GSAL//Progress Dashboard//EN',
    'BEGIN:VEVENT',
    `UID:${e.id}@gsal`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART${dt(s)}`,
    `DTEND${dt(en)}`,
    `SUMMARY:${esc(`${e.type}: ${e.title}`)}`,
    `DESCRIPTION:${esc([e.details, e.link].filter(Boolean).join('\n'))}`,
    `LOCATION:${esc(e.location)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder',
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return new Blob([lines.join('\r\n')], { type: 'text/calendar' })
}

export function downloadIcs(e: LabEvent) {
  const url = URL.createObjectURL(icsFile(e))
  const a = document.createElement('a')
  a.href = url
  a.download = `${e.title.replace(/[^\w]+/g, '_')}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
