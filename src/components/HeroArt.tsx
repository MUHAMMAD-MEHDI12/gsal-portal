/** Banner illustration: research books, an open atlas and a globe over map contour lines. */
export function ContourBg() {
  return (
    <svg className="absolute inset-0 h-full w-full opacity-[0.13]" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 400" aria-hidden>
      <g fill="none" stroke="#9cc3ff" strokeWidth="1.2">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M ${-50} ${330 - i * 34} C 200 ${260 - i * 30}, 360 ${380 - i * 36}, 600 ${300 - i * 32} S 980 ${220 - i * 30}, 1260 ${290 - i * 34}`} />
        ))}
        {[40, 75, 110, 145].map((r) => (
          <ellipse key={r} cx="980" cy="90" rx={r * 1.5} ry={r} />
        ))}
      </g>
    </svg>
  )
}

export default function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 300" className={className} aria-hidden>
      <defs>
        <linearGradient id="g-globe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5996fd" />
          <stop offset="1" stopColor="#1a40d6" />
        </linearGradient>
        <linearGradient id="g-page" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e8eef8" />
        </linearGradient>
      </defs>

      {/* globe behind */}
      <g transform="translate(300 92)">
        <circle r="70" fill="url(#g-globe)" opacity="0.9" />
        <g fill="none" stroke="#bcd7ff" strokeWidth="1.3" opacity="0.8">
          <ellipse rx="70" ry="24" />
          <ellipse rx="70" ry="50" />
          <ellipse rx="26" ry="70" />
          <ellipse rx="52" ry="70" />
          <line x1="0" y1="-70" x2="0" y2="70" />
        </g>
        <path d="M-40 -20 q12 -16 30 -8 q10 6 22 -2 q14 10 6 24 q-14 4 -18 16 q-14 6 -22 -6 q-16 -6 -18 -24z" fill="#34d399" opacity="0.85" />
        <path d="M18 18 q14 -4 24 6 q4 14 -10 20 q-12 -2 -14 -14z" fill="#34d399" opacity="0.85" />
      </g>

      {/* stack of books */}
      <g transform="translate(40 196)">
        <rect x="0" y="62" width="250" height="30" rx="4" fill="#1d3389" />
        <rect x="8" y="66" width="234" height="4" fill="#5996fd" opacity="0.6" />
        <rect x="236" y="62" width="14" height="30" fill="#14245f" />
        <rect x="14" y="32" width="228" height="30" rx="4" fill="#0ea5a4" />
        <rect x="22" y="36" width="212" height="4" fill="#ffffff" opacity="0.35" />
        <rect x="228" y="32" width="14" height="30" fill="#0b7f7e" />
        <rect x="-6" y="2" width="236" height="30" rx="4" fill="#f59e0b" />
        <rect x="2" y="6" width="220" height="4" fill="#ffffff" opacity="0.4" />
        <rect x="216" y="2" width="14" height="30" fill="#c27c07" />
        <text x="24" y="85" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="700" fill="#bcd7ff" letterSpacing="2">GIS &amp; REMOTE SENSING</text>
      </g>

      {/* open atlas on top */}
      <g transform="translate(58 96)">
        <path d="M0 18 Q55 0 110 14 L110 104 Q55 92 0 108 Z" fill="url(#g-page)" stroke="#cbd5e1" />
        <path d="M110 14 Q165 0 220 18 L220 108 Q165 92 110 104 Z" fill="url(#g-page)" stroke="#cbd5e1" />
        <path d="M110 14 L110 104" stroke="#94a3b8" strokeWidth="1.5" />
        {/* left page: contour map */}
        <g fill="none" stroke="#1f53ed" strokeWidth="1" opacity="0.7">
          <ellipse cx="55" cy="58" rx="36" ry="24" />
          <ellipse cx="55" cy="58" rx="24" ry="15" />
          <ellipse cx="55" cy="58" rx="12" ry="7" />
        </g>
        <path d="M14 86 C34 72 60 96 96 78" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        {/* right page: chart + lines of text */}
        <g transform="translate(124 28)">
          {[18, 30, 22, 40, 34].map((h, i) => (
            <rect key={i} x={i * 16} y={46 - h} width="10" height={h} rx="2" fill={i === 3 ? '#f59e0b' : '#5996fd'} />
          ))}
          {[56, 64, 72].map((y) => (
            <rect key={y} x="0" y={y} width={y === 72 ? 50 : 76} height="3" rx="1.5" fill="#cbd5e1" />
          ))}
        </g>
      </g>

      {/* map pin */}
      <g transform="translate(108 120)">
        <path d="M0 0 c-9 0 -15 7 -15 15 c0 11 15 24 15 24 s15 -13 15 -24 c0 -8 -6 -15 -15 -15z" fill="#ef4444" />
        <circle cx="0" cy="15" r="5" fill="#fff" />
      </g>
      {/* pencil */}
      <g transform="translate(300 214) rotate(-28)">
        <rect x="0" y="0" width="96" height="12" rx="2" fill="#fbbf24" />
        <rect x="80" y="0" width="16" height="12" fill="#f472b6" />
        <path d="M0 0 L-16 6 L0 12 Z" fill="#fde68a" />
        <path d="M-10 4 L-16 6 L-10 8 Z" fill="#334155" />
      </g>
    </svg>
  )
}
