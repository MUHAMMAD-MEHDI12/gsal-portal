// Standing information about the lab for the progress report (background, research themes,
// infrastructure, partnerships, support requested, contact). The real text lives in the lab's
// PRIVATE data repository (incharge.json → settings.report), never in this public code.
export interface ReportInfo {
  background?: string[]
  researchThemes?: [string, string][]
  infrastructure?: [string, string][]
  donations?: string
  foundingSupporter?: string
  collaborations?: [string, string, string, string][]
  dataSources?: [string, string, string][]
  framework?: [string, string, string, string][]
  priorityAreas?: [string, string, string][]
  modes?: [string, string][]
  supportRequests?: string[]
  contact?: { email?: string; website?: string; address?: string }
  /** photos for the fixed sections of the report */
  photos?: { laboratory?: import('./types').Photo[]; infrastructure?: import('./types').Photo[] }
}

const TBC = '[To be added]'
export function withDefaults(r: ReportInfo = {}) {
  return {
    BACKGROUND: r.background?.length ? r.background : [TBC],
    RESEARCH_THEMES: r.researchThemes?.length ? r.researchThemes : ([[TBC, TBC]] as [string, string][]),
    INFRASTRUCTURE: r.infrastructure?.length ? r.infrastructure : ([[TBC, TBC]] as [string, string][]),
    DONATIONS: r.donations || TBC,
    FOUNDING_SUPPORTER: r.foundingSupporter || TBC,
    COLLABORATIONS: r.collaborations?.length ? r.collaborations : ([[TBC, TBC, TBC, TBC]] as [string, string, string, string][]),
    DATA_SOURCES: r.dataSources?.length ? r.dataSources : ([[TBC, TBC, TBC]] as [string, string, string][]),
    FRAMEWORK: r.framework?.length ? r.framework : ([[TBC, TBC, TBC, TBC]] as [string, string, string, string][]),
    PRIORITY_AREAS: r.priorityAreas?.length ? r.priorityAreas : ([[TBC, TBC, TBC]] as [string, string, string][]),
    MODES: r.modes?.length ? r.modes : ([[TBC, '']] as [string, string][]),
    SUPPORT_REQUESTS: r.supportRequests?.length ? r.supportRequests : [TBC],
    PHOTOS: { laboratory: r.photos?.laboratory ?? [], infrastructure: r.photos?.infrastructure ?? [] },
    CONTACT: { email: r.contact?.email || TBC, website: r.contact?.website || TBC, address: r.contact?.address || TBC },
  }
}
