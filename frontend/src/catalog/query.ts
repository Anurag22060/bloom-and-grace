import type { Product, ProductPage } from './types'

export const PAGE_SIZE = 12

export const SORTS = {
  featured: 'Featured',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  name: 'Name',
} as const

export const COLOURS = ['red', 'pink', 'white', 'yellow', 'orange', 'purple']

export const PRICE_LIMITS = [800, 1000, 1500]

export type Filters = {
  q: string
  category: string
  colour: string
  /** Rupees. */
  max: number | null
  inStock: boolean
  sort: keyof typeof SORTS
  /** Counted from 1, as shown in the address bar. */
  page: number
}

/** The address bar is user input, so anything unexpected falls back to the default. */
export function readFilters(params: URLSearchParams): Filters {
  const sort = params.get('sort') ?? ''
  const max = Number(params.get('max'))
  const page = Number(params.get('page'))
  return {
    q: (params.get('q') ?? '').trim().slice(0, 100),
    category: params.get('category') ?? '',
    colour: params.get('colour') ?? '',
    max: Number.isInteger(max) && max > 0 ? max : null,
    inStock: params.get('inStock') === 'true',
    sort: Object.hasOwn(SORTS, sort) ? (sort as Filters['sort']) : 'featured',
    page: Number.isInteger(page) && page > 1 && page <= 1000 ? page : 1,
  }
}

export function toApiPath(filters: Filters): string {
  const params = new URLSearchParams({ sort: filters.sort, page: String(filters.page - 1), size: String(PAGE_SIZE) })
  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)
  if (filters.colour) params.set('colour', filters.colour)
  if (filters.max) params.set('maxPrice', String(filters.max * 100))
  if (filters.inStock) params.set('inStock', 'true')
  return `/products?${params}`
}

const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0)

const ORDERS: Record<Filters['sort'], (a: Product, b: Product) => number> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured),
  'price-asc': (a, b) => compare(a.pricePaise, b.pricePaise),
  'price-desc': (a, b) => compare(b.pricePaise, a.pricePaise),
  name: (a, b) => compare(a.name, b.name),
}

/** The server's filtering and ordering rules, applied to the saved copy. */
export function searchSaved(products: Product[], filters: Filters): ProductPage {
  const term = filters.q.toLowerCase()
  const matches = products
    .filter(
      (p) =>
        (!term || [p.name, p.summary, p.description, p.categoryName, p.colour].some((t) => t.toLowerCase().includes(term))) &&
        (!filters.category || p.category === filters.category) &&
        (!filters.colour || p.colour === filters.colour) &&
        (!filters.max || p.pricePaise <= filters.max * 100) &&
        (!filters.inStock || p.inStock),
    )
    .sort((a, b) => ORDERS[filters.sort](a, b) || compare(a.slug, b.slug))
  const start = (filters.page - 1) * PAGE_SIZE
  return {
    items: matches.slice(start, start + PAGE_SIZE),
    page: filters.page - 1,
    size: PAGE_SIZE,
    totalItems: matches.length,
    totalPages: Math.ceil(matches.length / PAGE_SIZE),
  }
}
