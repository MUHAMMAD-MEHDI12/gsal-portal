// A light topographic-map background: graticule, contour lines around hills,
// a river with tributaries, a lake, spot heights, a compass rose and a scale bar.
// Pure SVG (no image to download), drawn once, so it costs nothing on phones.

function blob(cx: number, cy: number, r: number, seed: number, n = 48) {
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    const k = 1 + 0.16 * Math.sin(3 * t + seed) + 0.09 * Math.sin(5 * t + seed * 2.3) + 0.05 * Math.cos(7 * t + seed * 0.7)
    pts.push([cx + Math.cos(t) * r * k * 1.25, cy + Math.sin(t) * r * k])
  }
  // closed Catmull-Rom spline -> smooth cubic Bézier path
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d + 'Z'
}

const HILLS = [
  { x: 230, y: 210, levels: 9, step: 20, seed: 1.2, h: 1840 },
  { x: 850, y: 260, levels: 7, step: 22, seed: 4.1, h: 1420 },
  { x: 700, y: 640, levels: 8, step: 19, seed: 2.7, h: 1610 },
  { x: 170, y: 590, levels: 5, step: 21, seed: 5.5, h: 980 },
]

const CONTOURS = HILLS.map((h) =>
  Array.from({ length: h.levels }, (_, i) => ({ d: blob(h.x, h.y, 18 + i * h.step, h.seed + i * 0.22), index: i % 4 === 3 })),
)

export function MapBg({ className = '' }: { className?: string }) {
  return (
    <svg className={'pointer-events-none absolute inset-0 h-full w-full ' + className} viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="mapFade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#eef5ff" />
          <stop offset="1" stopColor="#f3f8f1" />
        </linearGradient>
      </defs>
      <rect width="1000" height="800" fill="url(#mapFade)" />

      {/* graticule (latitude / longitude grid) */}
      <g stroke="#9db7d9" strokeWidth="0.8" strokeDasharray="2 6" opacity="0.7">
        {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => <line key={'v' + x} x1={x} y1="0" x2={x - 30} y2="800" />)}
        {[100, 200, 300, 400, 500, 600, 700].map((y) => <path key={'h' + y} d={`M0,${y} Q500,${y - 25} 1000,${y}`} fill="none" />)}
      </g>
      <g fill="#7f9cc4" fontSize="11" fontFamily="ui-monospace, monospace" opacity="0.8">
        <text x="8" y="196">32°N</text>
        <text x="8" y="396">31°N</text>
        <text x="8" y="596">30°N</text>
        <text x="300" y="792">73°E</text>
        <text x="600" y="792">74°E</text>
      </g>

      {/* contour lines; every 4th is a thicker "index" contour */}
      <g fill="none" stroke="#b9875a">
        {CONTOURS.flat().map((c, i) => (
          <path key={i} d={c.d} strokeWidth={c.index ? 1.4 : 0.7} opacity={c.index ? 0.55 : 0.4} />
        ))}
      </g>
      {/* spot heights */}
      <g fill="#8a5a33" fontSize="12" fontFamily="ui-sans-serif, system-ui" opacity="0.75">
        {HILLS.map((h) => (
          <g key={h.x}>
            <path d={`M${h.x},${h.y - 6} l5,9 h-10 Z`} />
            <text x={h.x + 9} y={h.y + 4}>{h.h}</text>
          </g>
        ))}
      </g>

      {/* lake */}
      <path d={blob(470, 360, 34, 3.3)} fill="#bcd9f5" stroke="#6fa3d8" strokeWidth="1" opacity="0.8" />
      {/* main river and tributaries */}
      <g fill="none" stroke="#5f9ad6" strokeLinecap="round" opacity="0.75">
        <path d="M-20,470 C120,430 230,520 340,450 S430,380 470,395 S560,470 640,430 S820,330 1020,380" strokeWidth="3.2" />
        <path d="M230,300 C250,360 300,400 340,450" strokeWidth="1.6" />
        <path d="M860,250 C850,300 800,340 760,370" strokeWidth="1.6" />
        <path d="M700,540 C680,500 660,470 640,430" strokeWidth="1.6" />
      </g>
      {/* a road */}
      <path d="M-20,120 C200,140 380,90 560,180 S820,300 1020,260" fill="none" stroke="#c96f6f" strokeWidth="1.6" strokeDasharray="10 5" opacity="0.45" />

      {/* compass rose */}
      <g transform="translate(945 655)" opacity="0.7">
        <circle r="30" fill="none" stroke="#7f9cc4" strokeWidth="1" />
        <path d="M0,-34 L6,0 L0,34 L-6,0 Z" fill="#7f9cc4" />
        <path d="M-34,0 L0,5 L34,0 L0,-5 Z" fill="#b8c9e2" />
        <text y="-40" textAnchor="middle" fontSize="13" fontWeight="700" fill="#5b7bab">N</text>
      </g>
      {/* scale bar */}
      <g transform="translate(790 735)" fontSize="11" fill="#5b7bab" opacity="0.8">
        <rect width="50" height="6" fill="#5b7bab" />
        <rect x="50" width="50" height="6" fill="none" stroke="#5b7bab" />
        <rect x="100" width="50" height="6" fill="#5b7bab" />
        <text y="22">0</text>
        <text x="140" y="22">15 km</text>
      </g>
    </svg>
  )
}
