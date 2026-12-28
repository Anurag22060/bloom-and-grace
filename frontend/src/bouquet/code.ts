import { stemTotal, type BouquetOptions, type Design } from './types'

export const isBouquet = (slug: string) => slug.startsWith('byo~')

/** Where a cart or wishlist entry is shown. */
export const itemPath = (slug: string) => (isBouquet(slug) ? `/studio?b=${slug}` : `/shop/${slug}`)

/** The same canonical spelling the server uses: stems in name order. */
export function encode({ wrapping, counts }: Design) {
  const stems = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, count]) => `${key}-${count}`)
  return ['byo', wrapping, ...stems].join('~')
}

/** Undefined unless every part of the code is on offer and within the limits. */
export function decode(code: string, options: BouquetOptions): Design | undefined {
  const [prefix, wrapping, ...stems] = code.split('~')
  if (prefix !== 'byo' || !options.wrappings.some((w) => w.code === wrapping)) return
  const counts: Record<string, number> = {}
  for (const stem of stems) {
    const match = /^([a-z]+-[a-z]+)-([1-9]\d?)$/.exec(stem)
    if (!match || !options.stems.some((s) => `${s.kind}-${s.colour}` === match[1])) return
    counts[match[1]] = Number(match[2])
  }
  const design = { wrapping, counts }
  const withinLimits =
    stems.length <= options.maxKinds &&
    Object.values(counts).every((n) => n <= options.maxPerStem) &&
    stemTotal(design) >= options.minStems &&
    stemTotal(design) <= options.maxStems
  return withinLimits && encode(design) === code ? design : undefined
}
