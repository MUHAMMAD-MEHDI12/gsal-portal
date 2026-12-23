import type { EventType, MemberGroup, ProjectScope } from './types'

export const DATA_OWNER = import.meta.env.VITE_DATA_OWNER || 'MUHAMMAD-MEHDI12'
export const DATA_REPO = import.meta.env.VITE_DATA_REPO || 'gsal-portal-data'
export const DATA_BRANCH = import.meta.env.VITE_DATA_BRANCH || 'main'
export const IS_DEMO_BUILD = import.meta.env.MODE === 'demo'

/** In-app uploads go straight into the private data repo. Bigger files: add a link instead. */
export const MAX_UPLOAD_MB = 25

export const PORTAL_NAME = 'GSAL Progress Dashboard'

export const LAB = {
  name: 'GeoScape Analytics Lab',
  short: 'GSAL',
  established: 'April 2026',
  incharge: 'Dr. Adeel Ahmad',
  institute: 'Institute of Geography, University of the Punjab, Lahore',
  website: 'https://geoscapeanalyticslab.github.io',
}

export const PATHS = {
  members: 'members.json',
  incharge: 'incharge.json',
  datasets: 'datasets/index.json',
  progress: (id: string) => `progress/${id}.json`,
  attendance: (id: string) => `attendance/${id}.json`,
  datasetFile: (datasetId: string, name: string) => `datasets/files/${datasetId}/${name}`,
}

/** Same sections as the People page on the lab website */
export const GROUPS: { key: MemberGroup; label: string }[] = [
  { key: 'leadership', label: 'Leadership' },
  { key: 'team', label: 'Current Team' },
  { key: 'summer-intern', label: 'Interns' },
  { key: 'volunteer', label: 'Volunteer Researchers' },
]

export const ROLES = [
  'Lab Incharge',
  'Graduate Research Assistant',
  'Graduate Research Associate',
  'Research Associate',
  'Undergraduate Researcher',
  'Intern',
  'Volunteer Researcher',
]

export const PROJECT_SCOPES: ProjectScope[] = ['National', 'International', 'University', 'Collaboration', 'Internal', 'Other']

export const EVENT_TYPES: EventType[] = ['Meeting', 'Conference', 'Workshop', 'Seminar', 'Visit', 'Deadline', 'Field work', 'Other']

export const PROJECT_CATEGORIES = [
  { key: 'research', label: 'Research project' },
  { key: 'platform', label: 'Digital platform / tool' },
  { key: 'competition', label: 'Competition / proposal' },
] as const

export const PUBLICATION_TYPES = ['Journal article', 'Review article', 'Book chapter', 'Chapter abstract', 'Conference abstract', 'Conference paper', 'Thesis', 'Report']

export const DATASET_CATEGORIES = [
  'Satellite Imagery',
  'Vector / Boundaries',
  'Climate & Weather',
  'Hydrology & Floods',
  'Land Use / Land Cover',
  'Agriculture',
  'Urban',
  'Socio-economic',
  'Field / Survey',
  'Model Outputs',
  'Other',
]
