import type { Product } from '../catalog/types'
import { MAX_LINES, MAX_QUANTITY, type Cart, type CartItem } from './types'

// Only what was chosen is stored. Prices always come from the server.
export const GUEST_CART_KEY = 'bloom-guest-cart'

const isItem = (value: unknown): value is CartItem => {
  const item = value as CartItem | null
  return (
    typeof item?.slug === 'string' &&
    item.slug.length > 0 &&
    item.slug.length <= 160 &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= MAX_QUANTITY
  )
}

/** Storage can be blocked, full or edited by hand, so nothing read from it is trusted. */
export function readGuestCart(): CartItem[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(GUEST_CART_KEY) ?? '[]')
    return Array.isArray(stored) ? stored.filter(isItem).slice(0, MAX_LINES) : []
  } catch {
    return []
  }
}

export function writeGuestCart(items: CartItem[]) {
  try {
    if (items.length) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items))
    else localStorage.removeItem(GUEST_CART_KEY)
  } catch {
    // The cart still works for this visit.
  }
}

/** A stand-in for the server's quote, from the saved catalog. Stock there may be out of date. */
export function estimate(items: CartItem[], products: Product[]): Cart {
  const lines = items.flatMap(({ slug, quantity }) => {
    const product = products.find((p) => p.slug === slug)
    if (!product) return []
    const maxQuantity = product.inStock ? MAX_QUANTITY : 0
    return [{ product, quantity, maxQuantity, lineTotalPaise: product.pricePaise * Math.min(quantity, maxQuantity) }]
  })
  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalPaise: lines.reduce((sum, line) => sum + line.lineTotalPaise, 0),
  }
}
