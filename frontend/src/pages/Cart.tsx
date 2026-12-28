import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { itemPath } from '../bouquet/code'
import { useCart } from '../cart/CartContext'
import type { CartLine } from '../cart/types'
import { capitalise, formatPrice } from '../catalog/format'
import { ProductImage } from '../components/ProductImage'

export function CartPage() {
  const { user } = useAuth()
  const { cart, count, estimated, error, busy, setQuantity, remove, reload } = useCart()
  const [failure, setFailure] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  // An estimate cannot price a custom bouquet, so some entries may not be listed.
  const missing = count - (cart?.itemCount ?? 0)

  async function run(action: () => Promise<void>) {
    setFailure('')
    try {
      await action()
      return true
    } catch (problem) {
      setFailure(problem instanceof ApiError ? problem.message : 'Something went wrong. Please try again.')
      return false
    }
  }

  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow">Your choices</p>
      <h1 ref={heading} tabIndex={-1} className="mt-3 text-4xl sm:text-5xl">
        Cart
      </h1>

      {estimated && (
        <p role="status" className="border-rose bg-rose/25 mt-6 border-l-4 px-4 py-3 text-sm">
          These are estimates from a saved copy of the catalog. Current prices and stock will show when the shop
          wakes up.
        </p>
      )}
      {estimated && missing > 0 && (
        <p className="mt-3 text-sm font-semibold">Custom bouquets in your cart will show when the shop wakes up.</p>
      )}
      {(error || failure) && (
        <p role="alert" className="text-berry mt-6 font-semibold">
          {error ?? failure}{' '}
          {error && (
            <button type="button" onClick={reload} className="text-link cursor-pointer">
              Try again
            </button>
          )}
        </p>
      )}

      {!cart ? (
        !error && (
          <p role="status" className="mt-8">
            Loading your cart…
          </p>
        )
      ) : cart.lines.length === 0 && !(estimated && missing > 0) ? (
        <p className="mt-8">
          Your cart is empty.{' '}
          <Link to="/shop" className="text-link">
            Browse the flowers
          </Link>
        </p>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <ul aria-busy={busy} className="border-forest/20 divide-y divide-current/20 border-y lg:col-span-8">
            {cart.lines.map((line) => (
              <Line
                key={line.product.slug}
                line={line}
                busy={busy}
                onQuantity={(quantity) => run(() => setQuantity(line.product.slug, quantity))}
                onRemove={async () => {
                  // The row disappears, so move focus somewhere that still exists.
                  if (await run(() => remove(line.product.slug))) heading.current?.focus()
                }}
              />
            ))}
          </ul>
          <aside className="lg:col-span-4">
            <dl className="flex justify-between gap-4 text-xl">
              <dt>{estimated ? 'Estimated subtotal' : 'Subtotal'}</dt>
              <dd className="font-semibold">{formatPrice(cart.subtotalPaise)}</dd>
            </dl>
            {cart.lines.some((line) => line.quantity > line.maxQuantity) ? (
              <p className="mt-6 text-sm font-semibold">Adjust the flagged flowers to check out.</p>
            ) : (
              <Link to="/checkout" className="button-primary mt-6 w-full">
                Check out
              </Link>
            )}
            {!user && (
              <p className="mt-6 text-sm">
                You will be asked to sign in first. Your cart comes with you.
              </p>
            )}
          </aside>
        </div>
      )}
    </section>
  )
}

type LineProps = {
  line: CartLine
  busy: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

function Line({ line, busy, onQuantity, onRemove }: LineProps) {
  const { product, quantity, maxQuantity } = line
  const options = Array.from({ length: maxQuantity }, (_, i) => i + 1)
  if (quantity > maxQuantity) options.push(quantity)

  return (
    <li className="flex gap-4 py-5 sm:gap-6">
      <div className="w-24 shrink-0 sm:w-32">
        <ProductImage product={product} sizes="128px" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-xl">
          <Link to={itemPath(product.slug)} className="hover:text-berry">
            {product.name}
          </Link>
        </h2>
        {product.category === 'bouquet-studio' && <p className="mt-1 text-sm">{capitalise(product.summary)}</p>}
        <p className="mt-1 text-sm">{formatPrice(product.pricePaise)} each</p>
        {quantity > maxQuantity && (
          <p className="text-berry mt-1 text-sm font-semibold">
            {maxQuantity === 0
              ? 'Out of stock. Not included in the subtotal.'
              : `Only ${maxQuantity} available. Choose a lower quantity.`}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="text-sm font-semibold">
            Quantity<span className="sr-only"> of {product.name}</span>
            <select
              value={quantity}
              disabled={busy || maxQuantity === 0}
              onChange={(event) => onQuantity(Number(event.target.value))}
              className="border-forest/50 ml-2 min-h-11 border bg-white/60 px-3 text-base font-normal"
            >
              {options.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={onRemove} disabled={busy} className="text-link min-h-11 cursor-pointer text-sm">
            Remove<span className="sr-only"> {product.name}</span>
          </button>
        </div>
      </div>
      <p className="font-semibold">{formatPrice(line.lineTotalPaise)}</p>
    </li>
  )
}
