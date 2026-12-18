import type { DatasetsFile, InchargeFile, MembersFile, ProgressFile } from './types'
import { LAB } from './config'

const photo = (f: string) => `${LAB.website}/images/team/${f}`

/** Lab roster, taken from the GSAL website repo (src/data/team.js). */
export const MEMBERS: MembersFile = {
  lab: {
    name: LAB.name,
    short: LAB.short,
    established: LAB.established,
    incharge: LAB.incharge,
    institute: LAB.institute,
  },
  members: [
    { id: 'adeel-ahmad', name: 'Dr. Adeel Ahmad', role: 'Lab Incharge', title: 'Assistant Professor, Institute of Geography, University of the Punjab', photo: photo('adeel-ahmad.jpg'), email: 'adeel.geog@pu.edu.pk', linkedin: 'https://www.linkedin.com/in/adeel-ahmad-gis/', github: 'https://github.com/adeelpu', githubUsername: 'adeelpu', isIncharge: true, active: true },
    { id: 'syeda-sadia-bano-bukhari', name: 'Syeda Sadia Bano Bukhari', role: 'Graduate Research Assistant', title: 'Doctoral Candidate', photo: photo('Sadia_bano.jpeg'), email: 'syedasadiabanobukhari@gmail.com', linkedin: 'https://www.linkedin.com/in/syeda-sadia-bano/', githubUsername: '', active: true },
    { id: 'iqra-komal', name: 'Iqra Komal', role: 'Graduate Research Assistant', title: 'Doctoral Candidate', photo: photo('iqra-komal.jpg'), email: 'iqrakomal576@gmail.com', linkedin: 'https://www.linkedin.com/in/iqra-komal-0783ab301/', githubUsername: '', active: true },
    { id: 'nimra-sarwar', name: 'Nimra Sarwar', role: 'Graduate Research Associate', title: 'Graduate Researcher', photo: photo('nimra-sarwar.jpg'), email: 'nimra.sarwar@gsal.edu.pk', linkedin: 'https://www.linkedin.com/in/nimra-sarwar-806824403/', githubUsername: '', active: true },
    { id: 'muhammad-mehdi', name: 'Muhammad Mehdi', role: 'Undergraduate Research Intern', title: 'Graduate Researcher', photo: photo('muhammad-mehdi.jpg'), email: 'geomehdi12@gmail.com', linkedin: 'https://www.linkedin.com/in/muhammad-mehdi-2726872a7/', github: 'https://github.com/MUHAMMAD-MEHDI12', githubUsername: 'MUHAMMAD-MEHDI12', active: true },
    { id: 'hafiz-muhammad-bilal-tipu', name: 'Hafiz Muhammad Bilal Tipu', role: 'Undergraduate Research Intern', title: 'Graduate Researcher', photo: photo('Bilal_gsal.jpeg'), email: 'mbilal05.pk@gmail.com', linkedin: 'https://www.linkedin.com/in/hafiz-bilal-8381422ba/', githubUsername: '', active: true },
    { id: 'hamna-habib', name: 'Hamna Habib', role: 'Summer Intern', title: 'Graduate Researcher', photo: photo('Hamna.jpeg'), email: 'hamnarajput24@gmail.com', linkedin: 'https://www.linkedin.com/in/hamna-habib-4813b2341/', githubUsername: '', active: true },
    { id: 'shahzaib-ali', name: 'Shahzaib Ali', role: 'Summer Intern', photo: photo('shahzaib.jpeg'), email: 'shahzaib.geo.spatial@gmail.com', linkedin: 'https://www.linkedin.com/in/shah-zaib-ali-656a70393/', github: 'https://github.com/shahzaibgeospatial-cmd', githubUsername: 'shahzaibgeospatial-cmd', active: true },
    { id: 'somia-asim', name: 'Somia Asim', role: 'Volunteer Researcher', title: 'Graduate Researcher', photo: photo('somia_asim.jpg'), email: 'somiaasim26@gmail.com', githubUsername: 'somiaasim26', active: true },
    { id: 'raheel-shaukat', name: 'Raheel Shaukat', role: 'Volunteer Researcher', photo: photo('raheel-shaukat.jpg'), email: 'mr.raheelshaukat@gmail.com', linkedin: 'https://www.linkedin.com/in/raheel-shaukat-b93a79304', github: 'https://github.com/raheelsha', githubUsername: 'raheelsha', active: true },
    { id: 'muddasir-shah', name: 'Muddasir Shah', role: 'Volunteer Researcher', photo: photo('Muddasir_Shah.jpeg'), email: 'muddasirshah@outlook.com', linkedin: 'https://linkedin.com/in/muddasir-shah', github: 'https://github.com/parallax-geo', githubUsername: 'parallax-geo', active: true },
  ],
}

export const EMPTY_INCHARGE: InchargeFile = { announcements: [], tasks: [], projects: [], publications: [], notes: '' }
export const EMPTY_DATASETS: DatasetsFile = { datasets: [] }
export const emptyProgress = (memberId: string): ProgressFile => ({ memberId, profile: {}, milestones: [], updates: [] })

// ---------------- Demo content (only used in demo mode) ----------------
const d = (offset: number) => {
  const x = new Date()
  x.setDate(x.getDate() - offset)
  return x.toISOString().slice(0, 10)
}

const demoTopics: Record<string, [string, string, string[]]> = {
  'syeda-sadia-bano-bukhari': ['Urban heat island dynamics of Lahore using Landsat LST', 'Urban Climate', ['LST', 'Landsat', 'GEE']],
  'iqra-komal': ['Groundwater storage change over the Indus Basin from GRACE/GRACE-FO', 'Hydrology', ['GRACE', 'Groundwater']],
  'nimra-sarwar': ['Deep-learning flood extent mapping from Sentinel-1 SAR', 'Hydrology & Floods', ['SAR', 'U-Net', 'Floods']],
  'muhammad-mehdi': ['Cotton crop-type mapping with multi-temporal Sentinel-2', 'Agriculture', ['Cotton-AI', 'Sentinel-2']],
  'hafiz-muhammad-bilal-tipu': ['GRIPS: Geospatial Research Index of Pakistan Studies', 'Platforms', ['React', 'Web GIS']],
  'hamna-habib': ['Land-cover change in peri-urban Lahore (2000–2025)', 'LULC', ['Random Forest', 'LULC']],
  'shahzaib-ali': ['Drought indices for Punjab from CHIRPS & MODIS', 'Climate', ['SPI', 'NDVI']],
  'somia-asim': ['Economic wealth estimation from night-time lights', 'Socio-economic', ['VIIRS', 'Regression']],
  'raheel-shaukat': ['Spatial epidemiology of dengue symptoms in Lahore', 'Health GIS', ['Hotspots']],
  'muddasir-shah': ['High-performance geoprocessing pipelines', 'Geo-computing', ['Python', 'Dask']],
}

function demoProgress(id: string, i: number): ProgressFile {
  const [title, area, tags] = demoTopics[id] ?? ['Research topic to be added', 'GIS', []]
  const doneCount = (i % 4) + 1
  const ms = ['Literature review', 'Data acquisition & preprocessing', 'Method development', 'Validation & accuracy assessment', 'Paper / thesis writing']
  return {
    memberId: id,
    profile: { program: i < 2 ? 'PhD Geography' : 'BS / MS Geography', researchTitle: title, researchArea: area, startDate: '2026-04-01', expectedCompletion: '2027-06-30', summary: `Working on ${title.toLowerCase()}.` },
    milestones: ms.map((t, k) => ({ id: `${id}-m${k}`, title: t, due: d(-30 * (k - doneCount)), status: k < doneCount ? 'done' : k === doneCount ? 'in-progress' : 'not-started' })),
    updates: [0, 1, 2].map((k) => ({
      id: `${id}-u${k}`,
      date: d(k * 7 + (i % 6)),
      title: ['Processed new scenes and ran first model', 'Refined training samples', 'Finished literature matrix'][k],
      body: 'Summary of this week: completed preprocessing for the study area, exported intermediate rasters to the lab drive and shared preliminary maps with Sir for feedback.',
      nextSteps: 'Run accuracy assessment and prepare figures.',
      blockers: k === 0 && i % 3 === 0 ? 'Need higher-resolution boundary layer.' : '',
      hours: 10 + ((i + k) % 8),
      tags,
      createdAt: new Date().toISOString(),
    })),
  }
}

export function demoSeed(): Record<string, unknown> {
  const seed: Record<string, unknown> = { 'members.json': MEMBERS }
  MEMBERS.members.filter((m) => !m.isIncharge).forEach((m, i) => (seed[`progress/${m.id}.json`] = demoProgress(m.id, i)))
  seed['incharge.json'] = {
    announcements: [
      { id: 'a1', title: 'Weekly lab meeting — Monday 10:00 AM', body: 'Everyone presents a 5-minute update. Please post your progress on the portal by Sunday night.', date: d(1), pinned: true },
      { id: 'a2', title: 'Upload your cleaned datasets', body: 'Keep all final datasets in the Datasets section with source and license filled in.', date: d(6) },
    ],
    tasks: [
      { id: 't1', title: 'Submit draft methodology chapter', details: 'Max 10 pages, include study area map.', assignees: ['syeda-sadia-bano-bukhari', 'iqra-komal'], due: d(-10), priority: 'high', status: 'in-progress', createdAt: d(5) },
      { id: 't2', title: 'Prepare GRIPS v2 feature list', assignees: ['hafiz-muhammad-bilal-tipu', 'muhammad-mehdi'], due: d(-5), priority: 'normal', status: 'open', createdAt: d(3) },
      { id: 't3', title: 'Field data collection — Ravi floodplain', assignees: ['nimra-sarwar', 'hamna-habib', 'shahzaib-ali'], due: d(-20), priority: 'normal', status: 'open', createdAt: d(2) },
    ],
    projects: [
      { id: 'p1', title: 'Lahore Flood Portal', description: 'Web portal for urban flood risk in Lahore.', status: 'active', team: ['nimra-sarwar', 'hafiz-muhammad-bilal-tipu'], link: 'https://github.com/geoscapeanalyticslab/Lahore_Flood_Portal' },
      { id: 'p2', title: 'Cotton-AI', description: 'AI-based cotton crop mapping across Punjab.', status: 'active', team: ['muhammad-mehdi'], link: 'https://github.com/geoscapeanalyticslab/Cotton-AI' },
      { id: 'p3', title: 'GRIPS', description: 'Geospatial Research Index of Pakistan Studies.', status: 'completed', team: ['hafiz-muhammad-bilal-tipu'], link: 'https://github.com/geoscapeanalyticslab/GRIPS' },
    ],
    publications: [
      { id: 'pb1', citation: 'Ahmad, A., et al. Assessment of Forest Fragmentation and Ecological Dynamics in Western Himalayan Region (1990–2020). Environmental Monitoring and Assessment.', year: '2025', status: 'published' },
      { id: 'pb2', citation: 'GSAL team. Urban heat island trends in Lahore (working title).', status: 'drafting', authors: ['syeda-sadia-bano-bukhari'] },
    ],
    notes: 'Private notes for the Lab Incharge.',
  } satisfies InchargeFile
  seed['datasets/index.json'] = {
    datasets: [
      { id: 'ds1', name: 'Punjab district boundaries (2023)', description: 'Administrative boundaries, cleaned topology.', category: 'Vector / Boundaries', format: 'GeoPackage', region: 'Punjab', source: 'PBS / OCHA', license: 'CC BY', tags: ['admin', 'boundaries'], ownerId: 'muhammad-mehdi', createdAt: d(20), files: [{ path: 'datasets/files/ds1/punjab_districts.gpkg', name: 'punjab_districts.gpkg', size: 4_820_000 }], links: [] },
      { id: 'ds2', name: 'Lahore Sentinel-1 flood stack 2025', description: 'Pre/post monsoon SAR composites (VV/VH).', category: 'Hydrology & Floods', format: 'GeoTIFF', region: 'Lahore', temporalCoverage: 'Jun–Sep 2025', source: 'Copernicus', license: 'Copernicus open', tags: ['SAR', 'flood'], ownerId: 'nimra-sarwar', createdAt: d(9), files: [], links: ['https://drive.google.com/'] },
      { id: 'ds3', name: 'GRACE TWS anomalies – Indus Basin', category: 'Hydrology & Floods', format: 'NetCDF', region: 'Indus Basin', temporalCoverage: '2002–2025', source: 'NASA JPL', tags: ['GRACE'], ownerId: 'iqra-komal', createdAt: d(4), files: [{ path: 'datasets/files/ds3/tws_indus.nc', name: 'tws_indus.nc', size: 12_300_000 }], links: [] },
    ],
  } satisfies DatasetsFile
  return seed
}
