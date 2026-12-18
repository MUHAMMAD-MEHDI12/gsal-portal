export const DATA_OWNER = import.meta.env.VITE_DATA_OWNER || 'MUHAMMAD-MEHDI12'
export const DATA_REPO = import.meta.env.VITE_DATA_REPO || 'gsal-portal-data'
export const DATA_BRANCH = import.meta.env.VITE_DATA_BRANCH || 'main'
export const IS_DEMO_BUILD = import.meta.env.MODE === 'demo'

/** In-app uploads go straight into the private data repo. Bigger files: add a link instead. */
export const MAX_UPLOAD_MB = 25

export const LAB = {
  name: 'GeoScape Analytics Lab',
  short: 'GSAL',
  established: '1st April 2026',
  incharge: 'Dr. Adeel Ahmad',
  institute: 'Institute of Geography, University of the Punjab, Lahore',
  website: 'https://geoscapeanalyticslab.github.io',
}

export const PATHS = {
  members: 'members.json',
  incharge: 'incharge.json',
  datasets: 'datasets/index.json',
  progress: (id: string) => `progress/${id}.json`,
  datasetFile: (datasetId: string, name: string) => `datasets/files/${datasetId}/${name}`,
}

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
