import { PORTAL_NAME } from './config'
import { fmtDate, shortName } from './store'
import type { Member, Priority } from './types'

/**
 * Automatic email. The dashboard puts the email inside the GitHub issue it opens (hidden, base64),
 * and the "Send email" GitHub Action in the private data repo sends it from the lab's Gmail.
 * Recipients are checked there against members.json, and only the admin / Lab Incharge can send.
 */
export interface EmailReq {
  to: string[]
  subject: string
  body: string
  fromName: string
}

export function buildEmail(o: { ids: string[]; members: Member[]; label: string; title: string; text?: string; due?: string; priority?: Priority; from: string }): { req: EmailReq; missing: Member[] } {
  const tagged = o.members.filter((m) => o.ids.includes(m.id))
  const lines = [
    `Dear ${tagged.length > 4 ? 'all' : tagged.map((m) => shortName(m.name)).join(', ')},`,
    '',
    `${o.label}: ${o.title}`,
    o.text ? `\n${o.text}` : '',
    o.due ? `\nDeadline: ${fmtDate(o.due)}` : '',
    o.priority && o.priority !== 'normal' ? `Importance: ${o.priority === 'urgent' ? 'MOST IMPORTANT' : 'High priority'}` : '',
    '',
    `Open the ${PORTAL_NAME}: ${location.origin}${location.pathname}`,
    '',
    'Regards,',
    o.from,
  ]
  return {
    req: { to: tagged.map((m) => m.email).filter(Boolean) as string[], subject: `[GSAL] ${o.label}: ${o.title}`, body: lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n'), fromName: o.from },
    missing: tagged.filter((m) => !m.email),
  }
}

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))
export const emailBlock = (e?: EmailReq) => (e && e.to.length ? `\n\n<!-- gsal-email:${b64(JSON.stringify(e))} -->` : '')
