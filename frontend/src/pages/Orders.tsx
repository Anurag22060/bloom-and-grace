import { Link } from 'react-router-dom'
import { formatPrice } from '../catalog/format'
import { formatDay, STATUS_LABELS, type Order } from '../orders/types'
import { useLoad } from '../orders/useLoad'

export function Orders() {
  const { data, error, reload } = useLoad<Order[]>('/orders')

  return (
    <section className="max-w-3xl py-10 md:py-14">
      <p className="eyebrow">History</p>
      <h1 className="mt-3 mb-8 text-4xl sm:text-5xl">My orders</h1>
      {error && (
        <p role="alert" className="text-berry font-semibold">
          {error.message}{' '}
          <button type="button" onClick={reload} className="text-link cursor-pointer">
            Try again
          </button>
        </p>
      )}
      {!data ? (
        !error && <p role="status">Loading your orders…</p>
      ) : data.length === 0 ? (
        <p>
          No orders yet.{' '}
          <Link to="/shop" className="text-link">
            Browse the flowers
          </Link>
        </p>
      ) : (
        <ul className="border-forest/20 divide-y divide-current/20 border-y">
          {data.map((order) => (
            <li key={order.number}>
              <Link to={`/orders/${order.number}`} className="group flex flex-wrap justify-between gap-2 py-4">
                <span>
                  <span className="group-hover:text-berry font-semibold">{order.number}</span>
                  <span className="block text-sm">
                    {STATUS_LABELS[order.status]} · delivery {formatDay(order.deliveryDate)}
                  </span>
                </span>
                <span className="font-semibold">{formatPrice(order.totalPaise)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
