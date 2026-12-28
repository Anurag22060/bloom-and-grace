import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import type { Product } from '../catalog/types'
import { useWishlist } from '../wishlist/WishlistContext'

/** Add to cart and save for later, with the outcome announced. */
export function BuyActions({ product }: { product: Product }) {
  const { user, ready } = useAuth()
  const cart = useCart()
  const wishlist = useWishlist()
  const { pathname } = useLocation()
  const [added, setAdded] = useState(false)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const saved = wishlist.products?.some((p) => p.slug === product.slug) ?? false

  async function run(action: () => Promise<void>) {
    setWorking(true)
    setAdded(false)
    setError('')
    try {
      await action()
      return true
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Something went wrong. Please try again.')
      return false
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          className="button-primary"
          disabled={!product.inStock || working || !ready || (!!user && !cart.cart)}
          onClick={async () => {
            if (await run(() => cart.add(product.slug))) setAdded(true)
          }}
        >
          {product.inStock ? 'Add to cart' : 'Out of stock'}
        </button>
        {ready &&
          (user ? (
            <button
              type="button"
              aria-pressed={saved}
              disabled={working || !wishlist.products}
              onClick={() => run(() => (saved ? wishlist.unsave(product.slug) : wishlist.save(product.slug)))}
              className="text-link min-h-12 cursor-pointer disabled:cursor-wait"
            >
              {saved ? 'Saved to wishlist' : 'Save to wishlist'}
            </button>
          ) : (
            <Link to="/sign-in" state={{ from: pathname }} className="text-link py-3">
              Sign in to save
            </Link>
          ))}
      </div>
      <p role="status" className="mt-3 text-sm font-semibold">
        {added && (
          <>
            Added to your cart.{' '}
            <Link to="/cart" className="text-link">
              View cart
            </Link>
          </>
        )}
      </p>
      {error && (
        <p role="alert" className="text-berry mt-2 font-semibold">
          {error}
        </p>
      )}
    </div>
  )
}
