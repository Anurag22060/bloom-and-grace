import type { Order, OrderStatus } from '../orders/types'

export type AdminProduct = {
  slug: string
  name: string
  category: string
  categoryName: string
  summary: string
  description: string
  colour: string
  pricePaise: number
  stock: number
  featured: boolean
  active: boolean
  image: string | null
}

export type AdminCategory = { slug: string; name: string; description: string; position: number }

export type AdminStem = { key: string; name: string; pricePaise: number; stock: number }

export type AdminOrderView = { order: Order; nextStatuses: OrderStatus[] }

export type OrderPage = { items: Order[]; page: number; totalItems: number; totalPages: number }
