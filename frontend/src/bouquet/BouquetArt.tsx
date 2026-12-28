import { arrange } from './layout'
import { PETAL_COLOURS, type Design } from './types'

const SCALE = 100
const PETALS: Record<string, { count: number; rx: number; ry: number }> = {
  rose: { count: 5, rx: 11, ry: 11 },
  tulip: { count: 3, rx: 8, ry: 16 },
  gerbera: { count: 14, rx: 3, ry: 12 },
  lily: { count: 6, rx: 5, ry: 17 },
}

/** A flat drawing of the same arrangement, for devices without WebGL and while 3D loads. */
export function BouquetArt({ design, wrapHex }: { design: Design; wrapHex: string }) {
  const flowers = arrange(design.counts).sort((a, b) => a.z - b.z)
  const point = (x: number, y: number, z: number) => [200 + x * SCALE, 200 - y * SCALE + z * 28] as const

  return (
    <svg viewBox="0 0 400 500" className="h-full w-full" aria-hidden="true">
      {flowers.map((flower, i) => {
        const [x, y] = point(flower.x, flower.y, flower.z)
        return <path key={i} d={`M200 390 Q200 ${y + 60} ${x} ${y}`} fill="none" stroke="#4a6b45" strokeWidth="4" />
      })}
      {flowers.map((flower, i) => {
        const [x, y] = point(flower.x, flower.y, flower.z)
        const petal = PETALS[flower.kind] ?? PETALS.rose
        return (
          <g key={i} transform={`translate(${x} ${y})`} fill={PETAL_COLOURS[flower.colour]} stroke="#1f3d2f" strokeOpacity="0.35">
            {Array.from({ length: petal.count }, (_, p) => (
              <ellipse key={p} rx={petal.rx} ry={petal.ry} cy={flower.kind === 'tulip' ? 0 : -petal.ry * 0.7}
                transform={`rotate(${flower.kind === 'tulip' ? (p - 1) * 28 : (p * 360) / petal.count})`} />
            ))}
            {flower.kind !== 'tulip' && <circle r="6" fill={flower.kind === 'rose' ? PETAL_COLOURS[flower.colour] : '#5b3a1e'} />}
          </g>
        )
      })}
      <path d="M112 262 L200 290 L288 262 L222 440 L178 440 Z" fill={wrapHex} stroke="#1f3d2f" strokeOpacity="0.3" />
      <path d="M172 405 H228" stroke="#9c4a5a" strokeWidth="12" />
    </svg>
  )
}
