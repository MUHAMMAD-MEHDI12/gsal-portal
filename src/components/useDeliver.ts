import { buildEmail } from '../lib/email'
import { notifyAnnouncement, notifyTask, sendEmailOnly } from '../lib/notify'
import { useStore } from '../lib/store'
import type { Announcement, LabTask } from '../lib/types'

const LABEL = { task: 'Task', info: 'Notice', reminder: 'Reminder', warning: 'Warning', appreciation: 'Appreciation' } as const

/**
 * Sends a new task / notice to the people concerned:
 * always on the dashboard (the caller saves it), optionally as a GitHub notification,
 * optionally as an automatic email. Returns the GitHub issue number, if one was made.
 */
export function useDeliver() {
  const { backend, members, session, incharge, notify } = useStore()
  const emailReady = !!incharge.settings?.emailEnabled
  const from = session?.member?.name ?? session?.login ?? 'Admin'

  return {
    emailReady,
    async deliver(item: { task: LabTask } | { notice: Announcement }, opts: { github: boolean; email: boolean }) {
      const isTask = 'task' in item
      const ids = isTask ? item.task.assignees : item.notice.to?.length ? item.notice.to : members.filter((m) => m.active && !m.isIncharge).map((m) => m.id)
      const kind = isTask ? 'task' : (item.notice.kind ?? 'info')
      const built =
        opts.email && emailReady
          ? buildEmail({
              ids,
              members,
              label: isTask ? LABEL.task : item.notice.to?.length ? LABEL[kind] : 'Announcement',
              title: isTask ? item.task.title : item.notice.title,
              text: isTask ? item.task.details : item.notice.body,
              due: isTask ? item.task.due : undefined,
              priority: isTask ? item.task.priority : undefined,
              from,
            })
          : undefined
      const email = built?.req
      if (built?.missing.length) notify(`No email address saved for ${built.missing.map((m) => m.name).join(', ')}. Add it in Manage members.`, 'err')

      if (session?.mode === 'demo') {
        if (email?.to.length) notify(`Demo: an email would go to ${email.to.join(', ')}`)
        return opts.github || email ? 100 + Math.floor(Math.random() * 900) : undefined
      }
      if (!backend || (!opts.github && !email?.to.length)) return undefined
      try {
        let n: number | undefined
        if (opts.github) n = isTask ? await notifyTask(backend, item.task, members, from, email) : await notifyAnnouncement(backend, item.notice, members, from, email)
        else if (email?.to.length) await sendEmailOnly(backend, email)
        if (email?.to.length) notify(`Email is on its way to ${email.to.length} ${email.to.length === 1 ? 'person' : 'people'}.`)
        return n
      } catch {
        notify("Saved on the dashboard, but GitHub/email couldn't be sent. Your token needs 'Issues: Read and write' permission.", 'err')
        return undefined
      }
    },
  }
}
