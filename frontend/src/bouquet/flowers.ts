import { BufferGeometry, Color, Float32BufferAttribute, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Every model is built here from curved planes, so there are no downloaded 3D assets.

type Ring = {
  petals: number
  length: number
  width: number
  /** Degrees above flat where the petal starts and ends. */
  from: number
  to: number
  offset?: number
  lift?: number
}

const radians = (degrees: number) => (degrees * Math.PI) / 180

function petal({ length, width, from, to, lift = 0 }: Ring, turn: number) {
  const geometry = new PlaneGeometry(width, length, 4, 6)
  const position = geometry.attributes.position
  const shade: number[] = []
  const colour = new Color()
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) / length + 0.5
    const across = position.getX(i) / (width / 2)
    // Walk along the petal's curve to find how far out and how high this row sits.
    let out = 0.02
    let up = lift
    const steps = 8
    for (let s = 0; s < steps; s++) {
      const angle = radians(from + (to - from) * ((s + 0.5) / steps) * t)
      out += (Math.cos(angle) * length * t) / steps
      up += (Math.sin(angle) * length * t) / steps
    }
    const half = (width / 2) * Math.sin(Math.PI * Math.min(0.12 + t * 0.82, 1))
    position.setXYZ(i, across * half, up + across * across * half * 0.45, out)
    colour.setScalar(0.76 + 0.24 * t)
    shade.push(colour.r, colour.g, colour.b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(shade, 3))
  geometry.rotateY(turn)
  return geometry
}

function head(rings: Ring[]): BufferGeometry {
  const parts = rings.flatMap((ring) =>
    Array.from({ length: ring.petals }, (_, i) => petal(ring, ((i + (ring.offset ?? 0)) / ring.petals) * Math.PI * 2)),
  )
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  merged.computeVertexNormals()
  return merged
}

const SHAPES: Record<string, Ring[]> = {
  rose: [
    { petals: 3, length: 0.17, width: 0.15, from: 75, to: 110, lift: 0.05 },
    { petals: 5, length: 0.2, width: 0.19, from: 55, to: 95, offset: 0.5 },
    { petals: 6, length: 0.23, width: 0.22, from: 30, to: 65 },
    { petals: 7, length: 0.26, width: 0.23, from: 12, to: 25, offset: 0.5 },
  ],
  tulip: [
    { petals: 3, length: 0.36, width: 0.25, from: 45, to: 105 },
    { petals: 3, length: 0.38, width: 0.27, from: 32, to: 98, offset: 0.5 },
  ],
  gerbera: [
    { petals: 20, length: 0.28, width: 0.065, from: 14, to: -4 },
    { petals: 18, length: 0.2, width: 0.055, from: 28, to: 18, offset: 0.5, lift: 0.01 },
  ],
  lily: [
    { petals: 3, length: 0.42, width: 0.16, from: 68, to: -15 },
    { petals: 3, length: 0.4, width: 0.11, from: 62, to: -22, offset: 0.5 },
  ],
}

/** Built once and shared by every flower of the kind. */
export const HEADS = Object.fromEntries(Object.entries(SHAPES).map(([kind, rings]) => [kind, head(rings)]))

export const LEAF = head([{ petals: 1, length: 0.6, width: 0.22, from: 20, to: -25 }])
