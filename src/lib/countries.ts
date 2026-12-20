// Country outlines (Natural Earth 1:110m, via world-atlas) for the globe's hover names.
// Loaded only when the globe is shown.
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'

type Ring = [number, number][]
export interface Country {
  name: string
  polygons: Ring[][] // each polygon: outer ring, then holes
  box: [number, number, number, number] // minLon, minLat, maxLon, maxLat
}

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const fc = feature(topo, topo.objects.countries)

export const COUNTRIES: Country[] = fc.features
  .filter((f) => f.geometry)
  .map((f) => {
    const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon
    const polygons = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as Ring[][]
    let a = 180, b = 90, c = -180, d = -90
    for (const p of polygons) for (const [x, y] of p[0]) (a = Math.min(a, x)), (b = Math.min(b, y)), (c = Math.max(c, x)), (d = Math.max(d, y))
    return { name: f.properties?.name ?? '', polygons, box: [a, b, c, d] as Country['box'] }
  })

function inRing(lon: number, lat: number, ring: Ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function countryAt(lon: number, lat: number): Country | undefined {
  for (const c of COUNTRIES) {
    const [a, b, cc, d] = c.box
    if (lon < a || lon > cc || lat < b || lat > d) continue
    for (const p of c.polygons) if (inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h))) return c
  }
  return undefined
}
