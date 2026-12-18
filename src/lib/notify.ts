import { ApiError, type Backend } from './backend'
import { PORTAL_NAME } from './config'
import type { Announcement, LabEvent, LabTask, Member } from './types'
import { emailBlock, type EmailReq } from './email'

/**
 * GitHub notifications.
 * The portal opens an issue in the private data repo, assigned to (and @mentioning) the members concerned.
 * GitHub then shows it in their notifications and emails them, depending on their own GitHub
 * notification settings. Members must be collaborators on the data repo.
 */

const portalLink = () => `${location.origin}${location.pathname}`

export function loginsFor(ids: string[], members: Member[]) {
  return members.filter((m) => ids.includes(m.id) && m.githubUsername).map((m) => m.githubUsername!) as string[]
}
const mentions = (logins: string[]) => logins.map((l) => `@${l}`).join(' ')

async function create(b: Backend, title: string, body: string, assignees: string[], labels: string[]) {
  try {
    return await b.createIssue({ title, body, assignees, labels })
  } catch (e) {
    // An assignee who hasn't accepted the collaborator invite yet makes GitHub refuse the whole issue.
    // Retry without assignees: the @mentions in the text still notify them.
    if (e instanceof ApiError && e.status === 422 && assignees.length) return b.createIssue({ title, body, assignees: [], labels })
    throw e
  }
}

export async function notifyTask(b: Backend, t: LabTask, members: Member[], fromName: string, email?: EmailReq) {
  const logins = loginsFor(t.assignees, members)
  const pr = t.priority === 'urgent' ? '🔥 MOST IMPORTANT · ' : t.priority === 'high' ? 'High priority · ' : ''
  const body = [
    `**${pr}New task from ${fromName}**`,
    '',
    t.details || '',
    '',
    `**Deadline:** ${t.due || 'not set'}`,
    `**Assigned to:** ${mentions(logins) || '—'}`,
    '',
    `Update its status in the [${PORTAL_NAME}](${portalLink()}#/tasks).`,
  ].join('\n')
  const labels = ['task', ...(t.priority === 'urgent' ? ['most important'] : t.priority === 'high' ? ['high priority'] : []), ...(email?.to.length ? ['email'] : [])]
  if (t.issueNumber) {
    await b.updateIssue(t.issueNumber, { title: `${pr}${t.title}`, body, assignees: logins, labels, state: t.status === 'done' ? 'closed' : 'open' })
    return t.issueNumber
  }
  return create(b, `${pr}${t.title}`, body + emailBlock(email), logins, labels)
}

export async function closeIssue(b: Backend, n?: number, open = false) {
  if (n) await b.updateIssue(n, { state: open ? 'open' : 'closed' })
}

const kindLabel = { info: 'Notice', reminder: '⏰ Reminder', warning: '⚠️ Warning', appreciation: '👏 Appreciation' } as const

export async function notifyAnnouncement(b: Backend, a: Announcement, members: Member[], fromName: string, email?: EmailReq) {
  const tagged = a.to?.length ? a.to : null
  const logins = loginsFor(tagged ?? members.filter((m) => m.active && !m.isIncharge).map((m) => m.id), members)
  const kind = kindLabel[a.kind ?? 'info']
  const body = [
    `**${a.important ? 'IMPORTANT · ' : ''}${kind} from ${fromName}**`,
    '',
    a.body,
    '',
    `${tagged ? 'For' : 'cc'} ${mentions(logins)}`,
    '',
    `[Open the ${PORTAL_NAME}](${portalLink()})`,
  ].join('\n')
  const title = `${tagged && a.kind && a.kind !== 'info' ? kind + ': ' : a.important ? '📢 ' : ''}${a.title}`
  return create(b, title, body + emailBlock(email), tagged ? logins : [], [tagged ? 'message' : 'announcement', ...(a.kind && a.kind !== 'info' ? [a.kind] : []), ...(email?.to.length ? ['email'] : [])])
}

export async function notifyEvent(b: Backend, e: LabEvent, members: Member[], fromName: string) {
  const ids = e.attendees.length ? e.attendees : members.filter((m) => m.active && !m.isIncharge).map((m) => m.id)
  const logins = loginsFor(ids, members)
  const when = `${e.date}${e.time ? ' at ' + e.time : ''}${e.endDate && e.endDate !== e.date ? ' to ' + e.endDate : ''}`
  const body = [
    `**${e.important ? '⭐ IMPORTANT · ' : ''}${e.type} added by ${fromName}**`,
    '',
    `**When:** ${when}`,
    e.location ? `**Where:** ${e.location}` : '',
    e.link ? `**Link:** ${e.link}` : '',
    '',
    e.details || '',
    '',
    `cc ${mentions(logins)}`,
    '',
    `[Open the calendar](${portalLink()}#/calendar)`,
  ].join('\n')
  return create(b, `${e.important ? '⭐ ' : ''}${e.type}: ${e.title} (${e.date})`, body, [], ['calendar'])
}

/** Email only (no GitHub notification): a closed issue that only triggers the email job */
export async function sendEmailOnly(b: Backend, email: EmailReq) {
  const n = await b.createIssue({ title: `Email: ${email.subject}`, body: `Email sent from the ${PORTAL_NAME}.` + emailBlock(email), assignees: [], labels: ['email'] })
  await b.updateIssue(n, { state: 'closed' }).catch(() => {})
  return n
}
