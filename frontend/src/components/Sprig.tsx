const PETALS = [0, 60, 120, 180, 240, 300]

function Bloom({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {PETALS.map((angle) => (
        <ellipse key={angle} rx={r * 0.55} ry={r} cy={-r * 0.8} transform={`rotate(${angle})`} />
      ))}
      <circle r={r * 0.35} className="fill-berry stroke-none" />
    </g>
  )
}

/** Original line drawing, used until the hero bouquet arrives. */
export function Sprig({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 320" aria-hidden="true" className={`stroke-forest fill-ivory ${className ?? ''}`} strokeWidth="1.5">
      <path d="M120 310C118 250 100 190 72 112M120 310C122 230 128 150 134 70M120 310C130 260 160 210 180 150" fill="none" />
      <path d="M116 250c-30-4-48-22-54-46 26 2 46 18 54 46ZM126 222c26-8 40-28 42-52-24 8-40 26-42 52Z" />
      <Bloom x={70} y={104} r={24} />
      <Bloom x={136} y={62} r={30} />
      <Bloom x={182} y={146} r={20} />
    </svg>
  )
}
