// ---------- Members ----------
export type MemberRole =
  | 'Lab Incharge'
  | 'Graduate Research Assistant'
  | 'Graduate Research Associate'
  | 'Undergraduate Research Intern'
  | 'Summer Intern'
  | 'Volunteer Researcher'
  | string

export interface Member {
  id: string
  name: string
  role: MemberRole
  title?: string
  photo?: string
  email?: string
  linkedin?: string
  github?: string
  /** GitHub login used to sign in to the portal. Links an account to this profile. */
  githubUsername?: string
  isIncharge?: boolean
  active: boolean
}

export interface MembersFile {
  lab: { name: string; short: string; established: string; incharge: string; institute: string }
  members: Member[]
}

// ---------- Progress (one file per member) ----------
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
  nextSteps?: string
  blockers?: string
  hours?: number
  tags: string[]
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

// ---------- Incharge's workspace ----------
export interface Announcement {
  id: string
  title: string
  body: string
  date: string
  pinned?: boolean
}

export type TaskStatus = 'open' | 'in-progress' | 'done'
export interface LabTask {
  id: string
  title: string
  details?: string
  assignees: string[] // member ids
  due?: string
  priority: 'low' | 'normal' | 'high'
  status: TaskStatus
  createdAt: string
}

export interface LabProject {
  id: string
  title: string
  description?: string
  status: 'planning' | 'active' | 'completed' | 'on-hold'
  team: string[]
  funding?: string
  link?: string
}

export interface Publication {
  id: string
  citation: string
  year?: string
  status: 'idea' | 'drafting' | 'submitted' | 'under-review' | 'accepted' | 'published'
  link?: string
  authors?: string[] // member ids
}

export interface InchargeFile {
  announcements: Announcement[]
  tasks: LabTask[]
  projects: LabProject[]
  publications: Publication[]
  notes?: string
}

// ---------- Datasets ----------
export interface DatasetFileRef {
  path: string // path in data repo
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
  isAdmin: boolean
  mode: 'github' | 'demo'
}
