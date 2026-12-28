import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { formatPrice } from '../catalog/format'
import { formatDay, formatTime, STATUS_LABELS, type Order } from '../orders/types'
import { useLoad } from '../orders/useLoad'
import { NotFound } from './NotFound'

export function OrderDetail() {
  const { number = '' } = useParams()
  const path = `/orders/${encodeURIComponent(number)}`
  const { data: order, error, set, reload } = useLoad<Order>(path)
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState('')
  const [confirming, setConfirming] = useState(false)

  if (error?.status === 404) return <NotFound />

  async function act(action: () => Promise<void>) {
    setWorking(true)
    setNotice('')
    try {
      await action()
    } catch (failure) {
      setNotice(failure instanceof ApiError ? failure.message : 'Something went wrong. Please try again.')
      reload()
    } finally {
      setWorking(false)
    }
  }

  const pay = (outcome: 'SUCCESS' | 'FAILURE') =>
    act(async () => {
      const result = await api<{ outcome: string; order: Order }>(`${path}/test-payment`, 'POST', { outcome })
      set(result.order)
      setNotice(
        result.outcome === 'SUCCESS'
          ? 'Test payment succeeded. Your order is placed.'
          : 'Test payment failed, as you chose. You can try again.',
      )
    })

  const cancel = () =>
    act(async () => {
      set(await api<Order>(`${path}/cancel`, 'POST'))
      setConfirming(false)
      setNotice('Your order is cancelled.')
    })

  if (!order) {
    return (
      <p role={error ? 'alert' : 'status'} className="py-20">
        {error ? error.message : 'Loading your order…'}
      </p>
    )
  }

  return (
    <section className="max-w-3xl py-10 md:py-14">
      <p className="mb-6">
        <Link to="/orders" className="text-link py-2">
          My orders
        </Link>
      </p>
      <p className="eyebrow">Order {order.number}</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">{STATUS_LABELS[order.status]}</h1>
      <p role="status" className="mt-4 font-semibold">
        {notice}
      </p>

      {order.status === 'PENDING_PAYMENT' && (
        <div className="border-berry mt-6 border-2 border-dashed p-5">
          <h2 className="text-2xl">Test payment</h2>
          <p className="mt-2 text-sm">
            <strong>TEST MODE.</strong> No money moves and no card details are asked for. Choose how the payment
            should turn out.
            {order.expiresAt && ` Your flowers are held until ${formatTime(order.expiresAt)} IST.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
            <button type="button" disabled={working} onClick={() => pay('SUCCESS')} className="button-primary">
              Simulate successful payment
            </button>
            <button type="button" disabled={working} onClick={() => pay('FAILURE')} className="text-link min-h-12 cursor-pointer">
              Simulate failed payment
            </button>
          </div>
        </div>
      )}

      <h2 className="mt-10 text-2xl">Tracking</h2>
      <ol className="border-forest/30 mt-4 border-l-2">
        {order.history.map((event) => (
          <li key={`${event.status}-${event.at}`} className="relative pb-4 pl-6 last:pb-0">
            <span aria-hidden="true" className="bg-forest absolute top-1.5 -left-[7px] size-3 rounded-full" />
            <span className="font-semibold">{STATUS_LABELS[event.status]}</span>
            <span className="block text-sm">{formatTime(event.at)} IST</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-2xl">Flowers</h2>
      <ul className="border-forest/20 mt-4 divide-y divide-current/20 border-y">
        {order.items.map((item) => (
          <li key={item.slug} className="flex items-center gap-4 py-3">
            {item.image && <img src={`${item.image}-400.webp`} alt="" width={64} height={80} className="h-20 w-16 object-cover" />}
            <span className="flex-1">
              {item.name}
              <span className="block text-sm">
                {item.quantity} × {formatPrice(item.unitPricePaise)}
              </span>
            </span>
            <span className="font-semibold">{formatPrice(item.lineTotalPaise)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 flex justify-between gap-4 text-xl">
        <dt>Total</dt>
        <dd className="font-semibold">{formatPrice(order.totalPaise)}</dd>
      </dl>

      <h2 className="mt-10 text-2xl">Delivery</h2>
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

      {order.canCancel && (
        <div className="mt-10">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="font-semibold">Cancel this order?</span>
              <button type="button" disabled={working} onClick={cancel} className="button-primary">
                Yes, cancel it
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-link min-h-12 cursor-pointer">
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="text-link min-h-12 cursor-pointer">
              Cancel order
            </button>
          )}
        </div>
      )}
    </section>
  )
}
