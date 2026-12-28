import type { Design } from './types'

export type Placed = { kind: string; colour: string; x: number; y: number; z: number }

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Spreads the flower heads over a dome, taking each choice in turn so colours mix. */
export function arrange(counts: Design['counts']): Placed[] {
  const queues = Object.entries(counts).filter(([, n]) => n > 0)
  const order: string[] = []
  for (let round = 0; queues.some(([, n]) => n > round); round++) {
    for (const [key, n] of queues) if (n > round) order.push(key)
  }
  const spread = 0.45 + 0.6 * Math.min(1, order.length / 18)
  return order.map((key, i) => {
    const [kind, colour] = key.split('-')
    const distance = Math.sqrt((i + 0.4) / order.length)
    const angle = i * GOLDEN_ANGLE
    return {
      kind,
      colour,
      x: Math.cos(angle) * distance * spread,
      y: 0.85 - 0.5 * distance * distance,
      z: Math.sin(angle) * distance * spread,
    }
  })
}
