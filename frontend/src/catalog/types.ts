import type { BouquetOptions } from '../bouquet/types'

export type Category = { slug: string; name: string; description: string }

export type PhotoCredit = { author: string; licence: string; licenceUrl: string; sourceUrl: string }

export type Product = {
  slug: string
  name: string
  summary: string
  description: string
  category: string
  categoryName: string
  colour: string
  pricePaise: number
  inStock: boolean
  featured: boolean
  image: string | null
  photo: PhotoCredit | null
}

export type ProductPage = {
  items: Product[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type Snapshot = { categories: Category[]; products: Product[]; bouquet: BouquetOptions }
