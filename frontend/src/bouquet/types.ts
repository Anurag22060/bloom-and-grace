export type StemOption = { kind: string; colour: string; name: string; pricePaise: number; inStock: boolean }
export type WrappingOption = { code: string; name: string; hex: string; pricePaise: number }

export type BouquetOptions = {
  stems: StemOption[]
  wrappings: WrappingOption[]
  minStems: number
  maxStems: number
  maxPerStem: number
  maxKinds: number
}

/** The shopper's choices. Stem counts are keyed by "kind-colour". No prices: the server sets them. */
export type Design = { wrapping: string; counts: Record<string, number> }

export const stemKey = (stem: { kind: string; colour: string }) => `${stem.kind}-${stem.colour}`

export const stemTotal = (design: Design) => Object.values(design.counts).reduce((sum, n) => sum + n, 0)

export const PETAL_COLOURS: Record<string, string> = {
  red: '#a8203c',
  pink: '#e27d9d',
  white: '#f4eee0',
  yellow: '#f0bd23',
  orange: '#e8721f',
  purple: '#7b4699',
}
