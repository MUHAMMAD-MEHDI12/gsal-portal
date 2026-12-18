/** Ready-to-send email drafts: open Gmail or the mail app with recipients, subject and text filled in. */
export interface Draft {
  to: string[]
  subject: string
  body: string
}

export const gmailUrl = (d: Draft) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(d.to.join(','))}&su=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`

export const mailtoUrl = (d: Draft) => `mailto:${d.to.map(encodeURIComponent).join(',')}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`
