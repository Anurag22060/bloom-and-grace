import { useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ProductCard } from '../components/ProductCard'
import { useWishlist } from '../wishlist/WishlistContext'

export function WishlistPage() {
  const { user, ready } = useAuth()
  const { products, error, unsave, reload } = useWishlist()
  const [failed, setFailed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  if (!ready) return <p role="status" className="py-20">Checking your session…</p>
  if (!user) return <Navigate to="/sign-in" replace state={{ from: '/wishlist' }} />

  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow">Saved for later</p>
      <h1 ref={heading} tabIndex={-1} className="mt-3 mb-8 text-4xl sm:text-5xl">Wishlist</h1>
      {(error || failed) && (
        <p role="alert" className="text-berry mb-6 font-semibold">
          {error ?? 'We could not remove that. Please try again.'}{' '}
          {error && (
            <button type="button" onClick={reload} className="text-link cursor-pointer">
              Try again
            </button>
          )}
        </p>
      )}
      {!products ? (
        !error && <p role="status">Loading your wishlist…</p>
      ) : products.length === 0 ? (
        <p>
          Nothing saved yet.{' '}
          <Link to="/shop" className="text-link">
            Browse the flowers
          </Link>
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} />
              <button
                type="button"
                onClick={() => {
                  setFailed(false)
                  // The card disappears, so move focus somewhere that still exists.
                  unsave(product.slug)
                    .then(() => heading.current?.focus())
                    .catch(() => setFailed(true))
                }}
                className="text-link min-h-11 cursor-pointer text-sm"
              >
                Remove<span className="sr-only"> {product.name} from wishlist</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
