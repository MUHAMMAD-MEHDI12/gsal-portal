// ---------- Members ----------
/** Same groups as the lab website's People page */
export type MemberGroup = 'leadership' | 'team' | 'summer-intern' | 'volunteer'

export interface Member {
  id: string
  name: string
  role: string
  group: MemberGroup
  title?: string
  photo?: string
  email?: string
  linkedin?: string
  github?: string
  /** GitHub login used to sign in. Links an account to this profile. */
  githubUsername?: string
  isIncharge?: boolean
  active: boolean
}

export interface MembersFile {
  lab: { name: string; short: string; established: string; incharge: string; institute: string }
  members: Member[]
}

// ---------- Each member's own work (one file per member) ----------
export type MilestoneStatus = 'not-started' | 'in-progress' | 'done'

export interface Milestone {
  id: string
  title: string
  due?: string
  status: MilestoneStatus
}

export interface ProgressUpdate {
  id: string
  date: string // YYYY-MM-DD
  title: string
  body: string
  /** Lab project this work belongs to (optional) */
  projectId?: string
  /** Lab task this work belongs to (optional) */
  taskId?: string
  nextSteps?: string
  blockers?: string
  hours?: number
  tags: string[]
  /** Where this piece of work stands */
  status?: 'in-progress' | 'completed'
  /** e.g. 90 for "90% done" */
  percent?: number
  /** Original wording, e.g. "Presentation Delivered" */
  statusLabel?: string
  createdAt: string
}

export interface ResearchProfile {
  program?: string
  researchTitle?: string
  researchArea?: string
  startDate?: string
  expectedCompletion?: string
  summary?: string
}

export interface ProgressFile {
  memberId: string
  profile: ResearchProfile
  milestones: Milestone[]
  updates: ProgressUpdate[]
}

// ---------- Shared lab workspace ----------
export type NoticeKind = 'info' | 'reminder' | 'warning' | 'appreciation'

export interface Announcement {
  id: string
  title: string
  body: string
  date: string
  /** info (default), reminder, warning, appreciation */
  kind?: NoticeKind
  /** tagged members; empty or missing = everyone */
  to?: string[]
  important?: boolean
  pinned?: boolean
  createdBy?: string
  issueNumber?: number
  /** replies from the tagged members and Sir */
  replies?: Reply[]
}

export interface Reply {
  id: string
  /** member id, or GitHub login when the writer has no member profile */
  by: string
  text: string
  at: string // ISO time
}

export type TaskStatus = 'open' | 'in-progress' | 'done'
export type Priority = 'normal' | 'high' | 'urgent'

export interface LabTask {
  id: string
  title: string
  details?: string
  assignees: string[] // member ids
  due?: string
  priority: Priority
  status: TaskStatus
  projectId?: string
  createdAt: string
  createdBy?: string
  issueNumber?: number
  replies?: Reply[]
}

export type ProjectScope = 'National' | 'International' | 'University' | 'Collaboration' | 'Internal' | 'Other'
export type ProjectStatus = 'proposed' | 'active' | 'completed' | 'on-hold'

export interface LabProject {
  id: string
  title: string
  description?: string
  scope: ProjectScope
  status: ProjectStatus
  funder?: string
  partners?: string
  pi?: string
  startDate?: string
  endDate?: string
  team: string[]
  link?: string
  priority?: 'normal' | 'highest'
  /** Google Drive folder for this project */
  driveUrl?: string
  createdBy?: string
  /** what kind of work this is, for the progress report */
  category?: ProjectCategory
  /** 0–100 */
  progress?: number
  photos?: Photo[]
}

export type ProjectCategory = 'research' | 'platform' | 'competition'

/** A photo kept in the private data repository (media/…), with its figure caption */
export interface Photo {
  path: string
  caption?: string
}

export type EventType = 'Meeting' | 'Conference' | 'Workshop' | 'Seminar' | 'Visit' | 'Deadline' | 'Field work' | 'Other'

export interface LabEvent {
  id: string
  title: string
  type: EventType
  date: string // YYYY-MM-DD
  time?: string // HH:MM
  endDate?: string
  location?: string
  link?: string
  details?: string
  important?: boolean
  /** empty = whole lab */
  attendees: string[]
  createdBy?: string
  issueNumber?: number
  photos?: Photo[]
}

export interface Publication {
  id: string
  citation: string
  year?: string
  status: 'idea' | 'drafting' | 'submitted' | 'under-review' | 'accepted' | 'published'
  link?: string
  authors?: string[]
  /** e.g. Journal article, Book chapter, Abstract */
  type?: string
  createdBy?: string
}

export interface InchargeFile {
  announcements: Announcement[]
  tasks: LabTask[]
  projects: LabProject[]
  events: LabEvent[]
  publications: Publication[]
  achievements: Achievement[]
  visualizations: Visualization[]
  settings?: LabSettings
  notes?: string
}

export interface Achievement {
  id: string
  title: string
  members: string[]
  date?: string
  /** what it was for, who gave it */
  details?: string
  photos?: Photo[]
  createdBy?: string
}

export interface Visualization {
  id: string
  title: string
  members: string[]
  link?: string
  /** when it was made (date or month) */
  date?: string
  details?: string
  photos?: Photo[]
  createdBy?: string
}

export interface LabSettings {
  /** Shared Google Drive folder of the lab */
  driveFolderUrl?: string
  /** Automatic email is set up (Gmail app password added to the data repo's secrets) */
  emailEnabled?: boolean
  /** Gmail address the emails are sent from (shown only) */
  emailFrom?: string
  /** Public internet address(es) of the lab's own Wi-Fi, used for "In the lab" status */
  labIps?: string[]
  /** The lab's video meeting room (a Jitsi room, or Sir's own Google Meet / Zoom link) */
  meetingLink?: string
  /** A meeting that is happening now; everyone sees a "Join" banner */
  liveMeeting?: { title: string; link: string; startedAt: string; by?: string }
  /** standing lab information for the progress report (kept only in this private data) */
  report?: import('./reportDefaults').ReportInfo
}

/** Who is in the lab right now. Only the latest time is kept, never a history. */
export interface PresenceFile {
  members: Record<string, { lastSeen: string; since: string }>
}

// ---------- Datasets ----------
export interface DatasetFileRef {
  path: string
  name: string
  size: number
}

export interface Dataset {
  id: string
  name: string
  description?: string
  category: string
  format?: string
  region?: string
  temporalCoverage?: string
  source?: string
  license?: string
  tags: string[]
  ownerId: string
  createdAt: string
  files: DatasetFileRef[]
  links: string[]
}

export interface DatasetsFile {
  datasets: Dataset[]
}

// ---------- Session ----------
export interface Session {
  login: string
  avatarUrl?: string
  member?: Member
  /** Lab admin (the Lab Incharge): assigns tasks, tags members, sees everyone's tasks and messages */
  isAdmin: boolean
  /** May open Manage members (setup): the Lab Incharge or the owner of the data repo */
  canSetup: boolean
  mode: 'github' | 'demo'
}

/** Daily attendance and daily progress log, one file per member (attendance/<id>.json) */
export type AttendanceStatus = 'P' | 'WFH' | 'F' | 'L' | 'A'
export interface AttendanceDay {
  s?: AttendanceStatus
  /** what the member did that day */
  note?: string
  /** when it was last saved (ISO time) */
  at?: string
  /** GitHub login of whoever saved it, when not the member */
  by?: string
  /** marked automatically when the member opened the dashboard */
  auto?: boolean
}
export interface AttendanceFile {
  memberId: string
  days: Record<string, AttendanceDay>
}
