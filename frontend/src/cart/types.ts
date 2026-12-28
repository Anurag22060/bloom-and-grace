import type { Product } from '../catalog/types'

export type CartLine = {
  product: Product
  quantity: number
  /** The most that can be bought now; 0 when out of stock. */
  maxQuantity: number
  lineTotalPaise: number
}

export type Cart = { lines: CartLine[]; itemCount: number; subtotalPaise: number }

export type CartItem = { slug: string; quantity: number }

export const MAX_QUANTITY = 10
export const MAX_LINES = 30
