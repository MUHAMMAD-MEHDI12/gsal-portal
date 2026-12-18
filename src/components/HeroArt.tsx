/** Faint map contour lines behind the banner */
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

