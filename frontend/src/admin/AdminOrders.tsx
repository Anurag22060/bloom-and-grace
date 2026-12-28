import { Link, useSearchParams } from 'react-router-dom'
import { formatPrice } from '../catalog/format'
import { formatDay, STATUS_LABELS, type OrderStatus } from '../orders/types'
import { useLoad } from '../orders/useLoad'
import type { OrderPage } from './types'
import { Loading, SelectField } from './ui'

export function AdminOrders() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const known = status in STATUS_LABELS ? (status as OrderStatus) : ''
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)
  const query = new URLSearchParams({ page: String(page - 1) })
  if (known) query.set('status', known)
  const { data, error, reload } = useLoad<OrderPage>(`/admin/orders?${query}`)

  const show = (nextStatus: string, nextPage: number) => {
    const next = new URLSearchParams()
    if (nextStatus) next.set('status', nextStatus)
    if (nextPage > 1) next.set('page', String(nextPage))
    setParams(next)
  }

  return (
    <>
      <div className="mb-6 max-w-xs">
        <SelectField label="Status" value={known} onChange={(event) => show(event.target.value, 1)}>
          <option value="">All orders</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      {!data ? (
        <Loading error={error} retry={reload} what="orders" />
      ) : data.items.length === 0 ? (
        <p>No orders to show.</p>
      ) : (
        <>
          <p className="mb-3 text-sm">
            {data.totalItems} {data.totalItems === 1 ? 'order' : 'orders'}
          </p>
          <ul className="border-forest/20 divide-y divide-current/20 border-y">
            {data.items.map((order) => (
              <li key={order.number}>
                <Link to={`/admin/orders/${order.number}`} className="group flex flex-wrap justify-between gap-2 py-4">
                  <span className="min-w-0">
                    <span className="group-hover:text-berry font-semibold">{order.number}</span>
                    <span className="block text-sm break-words">
                      {STATUS_LABELS[order.status]} · delivery {formatDay(order.deliveryDate)} · {order.recipientName}
                    </span>
                  </span>
                  <span className="font-semibold">{formatPrice(order.totalPaise)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {data && data.totalPages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-6">
          <button type="button" disabled={page <= 1} onClick={() => show(known, page - 1)} className="text-link min-h-11 cursor-pointer disabled:opacity-40">
            Newer
          </button>
          <span className="text-sm">
            Page {page} of {data.totalPages}
          </span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => show(known, page + 1)} className="text-link min-h-11 cursor-pointer disabled:opacity-40">
            Older
          </button>
        </nav>
      )}
    </>
  )
}
