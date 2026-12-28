import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { formatPrice } from '../catalog/format'
import { formatDay, formatTime, STATUS_LABELS, type OrderStatus } from '../orders/types'
import { useLoad } from '../orders/useLoad'
import type { AdminOrderView } from './types'
import { Loading, Problem, useAction } from './ui'

export function AdminOrderDetail() {
  const { number = '' } = useParams()
  const path = `/admin/orders/${encodeURIComponent(number)}`
  const { data, error, set, reload } = useLoad<AdminOrderView>(path)
  const action = useAction()
  const [confirming, setConfirming] = useState(false)

  if (!data) return <Loading error={error} retry={reload} what="the order" />
  const { order, nextStatuses } = data

  const move = (status: OrderStatus) =>
    action.run(async () => {
      try {
        set(await api<AdminOrderView>(`${path}/status`, 'POST', { status }))
        setConfirming(false)
      } catch (failure) {
        // It may have changed since it was loaded.
        reload()
        throw failure
      }
    })

  return (
    <div className="max-w-3xl">
      <Link to="/admin/orders" className="text-link py-2">
        All orders
      </Link>
      <h2 className="mt-5 text-3xl break-words">{order.number}</h2>
      <p role="status" className="mt-2 font-semibold">
        {STATUS_LABELS[order.status]}
      </p>
      <Problem error={action.error} />

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        {nextStatuses
          .filter((status) => status !== 'CANCELLED')
          .map((status) => (
            <button key={status} type="button" disabled={action.working} onClick={() => move(status)} className="button-primary">
              Mark as: {STATUS_LABELS[status]}
            </button>
          ))}
        {nextStatuses.includes('CANCELLED') &&
          (confirming ? (
            <>
              <span className="font-semibold">Cancel and return the stock?</span>
              <button type="button" disabled={action.working} onClick={() => move('CANCELLED')} className="button-primary">
                Yes, cancel it
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-link min-h-12 cursor-pointer">
                Keep it
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-link min-h-12 cursor-pointer">
              Cancel order
            </button>
          ))}
      </div>

      <h3 className="mt-10 text-2xl">Flowers</h3>
      <ul className="border-forest/20 mt-3 divide-y divide-current/20 border-y">
        {order.items.map((item) => (
          <li key={item.slug} className="flex justify-between gap-4 py-3">
            <span>
              {item.quantity} × {item.name}
            </span>
            <span className="font-semibold">{formatPrice(item.lineTotalPaise)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between gap-4 text-xl">
        <span>Total</span>
        <span className="font-semibold">{formatPrice(order.totalPaise)}</span>
      </p>

      <h3 className="mt-10 text-2xl">Delivery</h3>
      <p className="mt-3">
        {formatDay(order.deliveryDate)}, {order.deliverySlot}
      </p>
      <address className="mt-3 break-words not-italic">
        {order.recipientName}
        <br />
        {order.addressLine1}
        {order.addressLine2 && (
          <>
            <br />
            {order.addressLine2}
          </>
        )}
        <br />
        {order.city}, {order.state} {order.pincode}
        <br />
        {order.phone}
      </address>
      {order.giftMessage && <p className="mt-3 break-words italic">“{order.giftMessage}”</p>}

      <h3 className="mt-10 text-2xl">History</h3>
      <ol className="mt-3 space-y-2">
        {order.history.map((event) => (
          <li key={`${event.status}-${event.at}`}>
            <span className="font-semibold">{STATUS_LABELS[event.status]}</span>
            <span className="block text-sm">{formatTime(event.at)} IST</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
