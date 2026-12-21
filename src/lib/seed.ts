import type { DatasetsFile, InchargeFile, Member, MemberGroup, MembersFile, ProgressFile } from './types'
import { LAB } from './config'

const photo = (f: string) => `${LAB.website}/images/team/${f}`

/** Lab roster, from the GSAL website repo (src/data/team.js), grouped like its People page. */
export const MEMBERS: MembersFile = {
  lab: { name: LAB.name, short: LAB.short, established: LAB.established, incharge: LAB.incharge, institute: LAB.institute },
  members: [
    { id: 'adeel-ahmad', name: 'Dr. Adeel Ahmad', role: 'Lab Incharge', group: 'leadership', title: 'Assistant Professor, Institute of Geography, University of the Punjab', photo: photo('adeel-ahmad.jpg'), email: 'adeel.geog@pu.edu.pk', linkedin: 'https://www.linkedin.com/in/adeel-ahmad-gis/', github: 'https://github.com/adeelpu', githubUsername: 'adeelpu', isIncharge: true, active: true },
    { id: 'syeda-sadia-bano-bukhari', name: 'Syeda Sadia Bano Bukhari', role: 'Graduate Research Assistant', group: 'team', title: 'Doctoral Candidate', photo: photo('Sadia_bano.jpeg'), email: 'syedasadiabanobukhari@gmail.com', linkedin: 'https://www.linkedin.com/in/syeda-sadia-bano/', github: 'https://github.com/SyedaSadiaBano', githubUsername: 'SyedaSadiaBano', active: true },
    { id: 'iqra-komal', name: 'Iqra Komal', role: 'Graduate Research Assistant', group: 'team', title: 'Doctoral Candidate', photo: photo('iqra-komal.jpg'), email: 'iqrakomal576@gmail.com', linkedin: 'https://www.linkedin.com/in/iqra-komal-0783ab301/', github: 'https://github.com/iqrakomal576', githubUsername: 'iqrakomal576', active: true },
    { id: 'nimra-sarwar', name: 'Nimra Sarwar', role: 'Research Associate', group: 'team', photo: photo('nimra-sarwar.jpg'), email: 'nimra.sarwar@gsal.edu.pk', linkedin: 'https://www.linkedin.com/in/nimra-sarwar-806824403/', github: 'https://github.com/Nimra-Sarwar', githubUsername: 'Nimra-Sarwar', active: true },
    { id: 'muhammad-mehdi', name: 'Muhammad Mehdi', role: 'Undergraduate Research Intern', group: 'team', photo: photo('muhammad-mehdi.jpg'), email: 'geomehdi12@gmail.com', linkedin: 'https://www.linkedin.com/in/muhammad-mehdi-2726872a7/', github: 'https://github.com/MUHAMMAD-MEHDI12', githubUsername: 'MUHAMMAD-MEHDI12', active: true },
    { id: 'hafiz-muhammad-bilal-tipu', name: 'Hafiz Muhammad Bilal Tipu', role: 'Undergraduate Research Intern', group: 'team', photo: photo('Bilal_gsal.jpeg'), email: 'mbilal05.pk@gmail.com', linkedin: 'https://www.linkedin.com/in/hafiz-bilal-8381422ba/', github: 'https://github.com/HafizBilal05', githubUsername: 'HafizBilal05', active: true },
    { id: 'hamna-habib', name: 'Hamna Habib', role: 'Summer Intern', group: 'summer-intern', photo: photo('Hamna.jpeg'), email: 'hamnarajput24@gmail.com', linkedin: 'https://www.linkedin.com/in/hamna-habib-4813b2341/', githubUsername: '', active: true },
    { id: 'shahzaib-ali', name: 'Shahzaib Ali', role: 'Summer Intern', group: 'summer-intern', photo: photo('shahzaib.jpeg'), email: 'shahzaib.geo.spatial@gmail.com', linkedin: 'https://www.linkedin.com/in/shah-zaib-ali-656a70393/', github: 'https://github.com/shahzaibgeospatial-cmd', githubUsername: 'shahzaibgeospatial-cmd', active: true },
    { id: 'awais', name: 'Awais', role: 'Intern', group: 'summer-intern', githubUsername: '', active: true },
    { id: 'hannan', name: 'Hannan', role: 'Intern', group: 'summer-intern', githubUsername: '', active: true },
    { id: 'somia-asim', name: 'Somia Asim', role: 'Volunteer Researcher', group: 'volunteer', photo: photo('somia_asim.jpg'), email: 'somiaasim26@gmail.com', githubUsername: 'somiaasim26', active: true },
    { id: 'muddasir-shah', name: 'Muddasir Shah', role: 'Volunteer Researcher', group: 'volunteer', photo: photo('Muddasir_Shah.jpeg'), email: 'muddasirshah@outlook.com', linkedin: 'https://linkedin.com/in/muddasir-shah', github: 'https://github.com/parallax-geo', githubUsername: 'parallax-geo', active: true },
  ],
}

export const EMPTY_INCHARGE: InchargeFile = { announcements: [], tasks: [], projects: [], events: [], publications: [], achievements: [], visualizations: [], notes: '' }
export const EMPTY_DATASETS: DatasetsFile = { datasets: [] }
export const emptyProgress = (memberId: string): ProgressFile => ({ memberId, profile: {}, milestones: [], updates: [] })

/** Fill fields that older saved data may not have, so the app never breaks on old files. */
export function groupFromRole(role: string, isIncharge?: boolean): MemberGroup {
  if (isIncharge || /incharge/i.test(role)) return 'leadership'
  if (/summer/i.test(role)) return 'summer-intern'
  if (/volunteer/i.test(role)) return 'volunteer'
  return 'team'
}
export function normalizeMembers(f: MembersFile): MembersFile {
  return { ...f, members: f.members.map((m: Member) => ({ ...m, group: m.group ?? groupFromRole(m.role, m.isIncharge) })) }
}
export function normalizeIncharge(f: Partial<InchargeFile>): InchargeFile {
  return {
    announcements: f.announcements ?? [],
    tasks: (f.tasks ?? []).map((t) => ({ ...t, priority: (t.priority as string) === 'low' ? 'normal' : t.priority ?? 'normal' })),
    projects: (f.projects ?? []).map((p) => ({ ...p, scope: p.scope ?? 'University', status: (p.status as string) === 'planning' ? 'proposed' : p.status ?? 'active', team: p.team ?? [] })),
    events: f.events ?? [],
    publications: f.publications ?? [],
    achievements: f.achievements ?? [],
    visualizations: f.visualizations ?? [],
    settings: f.settings ?? {},
    notes: f.notes ?? '',
  }
}

// ---------------- Demo content (demo mode only) ----------------
const d = (offset: number) => {
  const x = new Date()
  x.setDate(x.getDate() - offset)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

const demoTopics: Record<string, [string, string, string[], string?]> = {
  'syeda-sadia-bano-bukhari': ['Urban heat island dynamics of Lahore using Landsat LST', 'Urban Climate', ['LST', 'Landsat'], 'p4'],
  'iqra-komal': ['Groundwater storage change over the Indus Basin from GRACE', 'Hydrology', ['GRACE'], 'p5'],
  'nimra-sarwar': ['Flood extent mapping from Sentinel-1 SAR', 'Floods', ['SAR'], 'p1'],
  'muhammad-mehdi': ['Cotton crop mapping with Sentinel-2', 'Agriculture', ['Sentinel-2'], 'p2'],
  'hafiz-muhammad-bilal-tipu': ['GRIPS: Geospatial Research Index of Pakistan Studies', 'Platforms', ['React'], 'p3'],
  'hamna-habib': ['Land-cover change in peri-urban Lahore', 'LULC', ['Random Forest'], 'p1'],
  'shahzaib-ali': ['Drought indices for Punjab from CHIRPS & MODIS', 'Climate', ['SPI'], 'p5'],
  'somia-asim': ['Economic wealth from night-time lights', 'Socio-economic', ['VIIRS'], 'p4'],
  'muddasir-shah': ['High-performance geoprocessing pipelines', 'Geo-computing', ['Python'], 'p2'],
}

function demoProgress(id: string, i: number): ProgressFile {
  const [title, area, tags, projectId] = demoTopics[id] ?? ['Research topic', 'GIS', [], undefined]
  const done = (i % 4) + 1
  const ms = ['Literature review', 'Data acquisition', 'Method development', 'Validation', 'Writing']
  return {
    memberId: id,
    profile: { program: i < 2 ? 'PhD Geography' : 'BS / MS Geography', researchTitle: title, researchArea: area, startDate: '2026-04-01', expectedCompletion: '2027-06-30', summary: `Working on ${title.toLowerCase()}.` },
    milestones: ms.map((t, k) => ({ id: `${id}-m${k}`, title: t, due: d(-30 * (k - done)), status: k < done ? 'done' : k === done ? 'in-progress' : 'not-started' })),
    updates: [0, 1].map((k) => ({
      id: `${id}-u${k}`,
      date: d(k * 7 + (i % 5)),
      title: ['Processed new scenes and ran first model', 'Refined training samples'][k],
      body: 'Completed preprocessing for the study area and shared preliminary maps with Sir for feedback.',
      projectId,
      nextSteps: 'Run accuracy assessment and prepare figures.',
      blockers: k === 0 && i % 3 === 0 ? 'Need a higher-resolution boundary layer.' : '',
      hours: 8 + ((i + k) % 8),
      tags,
      createdAt: new Date().toISOString(),
    })),
  }
}

/** Sample attendance for the last ~6 weeks (demo only). */
function demoAttendance(memberId: string, i: number) {
  const days: Record<string, { s?: string; note?: string; at?: string }> = {}
  const now = new Date()
  for (let k = 42; k >= 1; k--) {
    const dt = new Date(now)
    dt.setDate(dt.getDate() - k)
    const g = dt.getDay()
    if (g === 0 || g === 6) continue
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    const r = (k * 7 + i * 13) % 23
    const s = g === 5 ? 'WFH' : r === 0 ? 'L' : r === 5 && i % 3 === 0 ? 'A' : r === 9 ? undefined : 'P'
    if (s) days[key] = { s, at: key + 'T09:12:00', note: s === 'P' || s === 'WFH' ? ['Worked on literature review', 'Cleaned field data in QGIS', 'Ran classification in GEE', 'Prepared maps for the report', 'Wrote methodology section'][(k + i) % 5] : undefined }
  }
  return { memberId, days }
}

export function demoSeed(): Record<string, unknown> {
  const demoMembers = { ...MEMBERS, members: MEMBERS.members.map((m) => (m.id === 'hafiz-muhammad-bilal-tipu' ? { ...m, githubUsername: 'bilal-demo' } : m)) }
  const seed: Record<string, unknown> = { 'members.json': demoMembers }
  MEMBERS.members.filter((m) => !m.isIncharge).forEach((m, i) => {
    seed[`progress/${m.id}.json`] = demoProgress(m.id, i)
    seed[`attendance/${m.id}.json`] = demoAttendance(m.id, i)
  })
  seed['incharge.json'] = {
    announcements: [
      { id: 'a1', title: 'Weekly lab meeting every Monday at 10:00 AM', body: 'Everyone presents a 5-minute update. Post your progress on the dashboard by Sunday night.', date: d(1), important: true, pinned: true },
      { id: 'a2', title: 'Upload your cleaned datasets', body: 'Keep final datasets in the Datasets section with source and license filled in.', date: d(6) },
      { id: 'a3', title: 'Chapter 2 is late', body: 'Please send the literature review chapter by Friday. This is the second reminder.', date: d(0), kind: 'warning', to: ['hafiz-muhammad-bilal-tipu'], important: true },
      { id: 'a4', title: 'Great job on the GRIPS release', body: 'Well done, the platform looks professional.', date: d(2), kind: 'appreciation', to: ['hafiz-muhammad-bilal-tipu', 'muhammad-mehdi'] },
    ],
    tasks: [
      { id: 't1', title: 'Submit draft methodology chapter', details: 'Max 10 pages, include study area map.', assignees: ['syeda-sadia-bano-bukhari', 'iqra-komal'], due: d(-4), priority: 'urgent', status: 'in-progress', createdAt: d(5) },
      { id: 't2', title: 'Prepare GRIPS v2 feature list', assignees: ['hafiz-muhammad-bilal-tipu', 'muhammad-mehdi'], due: d(-9), priority: 'high', status: 'open', projectId: 'p3', createdAt: d(3) },
      { id: 't3', title: 'Field data collection, Ravi floodplain', assignees: ['nimra-sarwar', 'hamna-habib', 'shahzaib-ali'], due: d(-20), priority: 'normal', status: 'open', projectId: 'p1', createdAt: d(2) },
    ],
    projects: [
      { id: 'p1', title: 'Lahore Flood Portal', description: 'Web portal for urban flood risk in Lahore.', scope: 'National', status: 'active', funder: 'HEC (sample)', team: ['nimra-sarwar', 'hafiz-muhammad-bilal-tipu', 'hamna-habib'], link: 'https://github.com/geoscapeanalyticslab/Lahore_Flood_Portal' },
      { id: 'p2', title: 'Cotton-AI', description: 'AI-based cotton crop mapping across Punjab.', scope: 'National', status: 'active', team: ['muhammad-mehdi', 'muddasir-shah'], link: 'https://github.com/geoscapeanalyticslab/Cotton-AI' },
      { id: 'p3', title: 'GRIPS', description: 'Geospatial Research Index of Pakistan Studies.', scope: 'University', status: 'completed', team: ['hafiz-muhammad-bilal-tipu'], link: 'https://github.com/geoscapeanalyticslab/GRIPS' },
      { id: 'p4', title: 'Urban heat & wealth in South Asian cities', description: 'Joint study with a partner university (sample).', scope: 'International', status: 'proposed', partners: 'Partner university (sample)', team: ['syeda-sadia-bano-bukhari', 'somia-asim'] },
      { id: 'p5', title: 'Water & drought monitoring, Punjab', scope: 'Internal', status: 'active', team: ['iqra-komal', 'shahzaib-ali'] },
    ],
    events: [
      { id: 'e1', title: 'Weekly lab meeting', type: 'Meeting', date: d(-3), time: '10:00', location: 'GSAL, Institute of Geography', important: true, attendees: [] },
      { id: 'e2', title: 'Abstract deadline: national GIS conference (sample)', type: 'Deadline', date: d(-12), important: true, attendees: [] },
      { id: 'e3', title: 'GEE training workshop', type: 'Workshop', date: d(-18), time: '14:00', location: 'Computer Lab', attendees: ['hamna-habib', 'shahzaib-ali'] },
    ],
    achievements: [
      { id: 'ac1', title: '2nd Degree Diploma at an International Competition in Turkmenistan', members: ['nimra-sarwar', 'iqra-komal'] },
      { id: 'ac2', title: '3rd Degree Diploma at an International Competition in Turkmenistan', members: ['hafiz-muhammad-bilal-tipu', 'muhammad-mehdi'] },
    ],
    visualizations: [
      { id: 'v1', title: 'Daily Temperature Anomaly over South Asia, June 2026', members: ['adeel-ahmad'] },
      { id: 'v2', title: 'Bivariate Maps', members: ['somia-asim'] },
    ],
    publications: [
      { id: 'pb1', citation: 'GSAL team. Urban heat island trends in Lahore (working title).', status: 'drafting', authors: ['syeda-sadia-bano-bukhari'] },
    ],
    settings: { driveFolderUrl: 'https://drive.google.com/drive/folders/sample-folder-id', emailEnabled: true, emailFrom: 'gsal.lab@gmail.com' },
    notes: '',
  } satisfies InchargeFile
  seed['datasets/index.json'] = {
    datasets: [
      { id: 'ds1', name: 'Punjab district boundaries (2023)', description: 'Administrative boundaries, cleaned topology.', category: 'Vector / Boundaries', format: 'GeoPackage', region: 'Punjab', source: 'PBS / OCHA', license: 'CC BY', tags: ['admin'], ownerId: 'muhammad-mehdi', createdAt: d(20), files: [{ path: 'datasets/files/ds1/punjab_districts.gpkg', name: 'punjab_districts.gpkg', size: 4_820_000 }], links: [] },
      { id: 'ds2', name: 'Lahore Sentinel-1 flood stack 2025', category: 'Hydrology & Floods', format: 'GeoTIFF', region: 'Lahore', temporalCoverage: 'Jun–Sep 2025', source: 'Copernicus', tags: ['SAR'], ownerId: 'nimra-sarwar', createdAt: d(9), files: [], links: ['https://drive.google.com/'] },
    ],
  } satisfies DatasetsFile
  return seed
}
