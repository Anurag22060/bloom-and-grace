import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../catalog/format'
import { Field } from '../components/Field'
import { formatDay, type DeliveryOptions, type Order } from '../orders/types'
import { useLoad } from '../orders/useLoad'

const control = 'border-forest/50 min-h-12 w-full border bg-white/60 px-4'

export function Checkout() {
  const { cart, error: cartError, reload } = useCart()
  const options = useLoad<DeliveryOptions>('/delivery-options')
  const navigate = useNavigate()
  const [error, setError] = useState<ApiError>()
  const [placing, setPlacing] = useState(false)
  const [done, setDone] = useState(false)
  // Sending the same details again reuses the key, so a lost reply cannot make a second order.
  const attempt = useRef<{ payload: string; key: string }>(undefined)

  async function place(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cart) return
    const form = Object.fromEntries(new FormData(event.currentTarget))
    const body = { ...form, expectedTotalPaise: cart.subtotalPaise }
    const payload = JSON.stringify(body)
    if (attempt.current?.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() }
    setPlacing(true)
    setError(undefined)
    try {
      const order = await api<Order>('/orders', 'POST', body, { 'Idempotency-Key': attempt.current.key })
      setDone(true)
      reload()
      navigate(`/orders/${order.number}`, { replace: true })
    } catch (failure) {
      const problem = failure instanceof ApiError ? failure : new ApiError(0, 'Something went wrong. Please try again.')
      setError(problem)
      // Stock or prices may have moved, so show what the cart says now.
      if (problem.status === 409) reload()
      setPlacing(false)
    }
  }

  if (done) return <p role="status" className="py-20">Opening your order…</p>
  if (cartError || options.error) {
    return (
      <p role="alert" className="text-berry py-20 font-semibold">
        {cartError ?? options.error?.message}{' '}
        <button
          type="button"
          onClick={() => {
            reload()
            options.reload()
          }}
          className="text-link cursor-pointer"
        >
          Try again
        </button>
      </p>
    )
  }
  if (!cart || !options.data) return <p role="status" className="py-20">Loading checkout…</p>

  const blocked = cart.lines.length === 0 || cart.lines.some((line) => line.quantity > line.maxQuantity)
  const fields = error?.fields ?? {}

  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow">Nearly there</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Checkout</h1>
      <p className="border-rose bg-rose/25 mt-6 border-l-4 px-4 py-3 text-sm">
        This is a demo shop. Please use made-up names and addresses. Nothing will be delivered.
      </p>

      {error && (
        <p role="alert" className="border-berry text-berry mt-6 border-l-4 py-1 pl-4 font-semibold">
          {error.message}
        </p>
      )}

      {blocked ? (
        <p className="mt-8">
          {cart.lines.length === 0 ? 'Your cart is empty.' : 'Some flowers in your cart are no longer available.'}{' '}
          <Link to="/cart" className="text-link">
            Go to your cart
          </Link>
        </p>
      ) : (
        <form onSubmit={place} className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-7">
            <fieldset className="space-y-5">
              <legend className="font-display mb-4 text-2xl">Who is it for?</legend>
              <Field label="Recipient name" name="recipientName" required maxLength={100} error={fields.recipientName} />
              <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} hint="10 digits." error={fields.phone} />
              <Field label="Address" name="addressLine1" required maxLength={150} error={fields.addressLine1} />
              <Field label="Area or landmark (optional)" name="addressLine2" maxLength={150} error={fields.addressLine2} />
              <div className="grid gap-5 sm:grid-cols-3">
                <Field label="City" name="city" required maxLength={80} error={fields.city} />
                <Field label="State" name="state" required maxLength={80} error={fields.state} />
                <Field label="PIN code" name="pincode" inputMode="numeric" required pattern="[1-9][0-9]{5}" maxLength={6} error={fields.pincode} />
              </div>
              <label className="block text-sm font-semibold">
                Card message (optional)
                <textarea name="giftMessage" maxLength={250} rows={3} className={`${control} mt-2 py-3 text-base font-normal`} />
              </label>
            </fieldset>

            <fieldset>
              <legend className="font-display mb-4 text-2xl">When should it arrive?</legend>
              <label className="block text-sm font-semibold">
                Delivery date
                <select name="deliveryDate" required className={`${control} mt-2 text-base font-normal`}>
                  {options.data.dates.map((day) => (
                    <option key={day} value={day}>
                      {formatDay(day)}
                    </option>
                  ))}
                </select>
              </label>
              <div role="radiogroup" aria-label="Time slot" className="mt-4 grid gap-2 sm:grid-cols-3">
                {options.data.slots.map((slot, index) => (
                  <label key={slot.id} className="border-forest/50 has-checked:border-forest has-checked:bg-rose/30 flex min-h-12 cursor-pointer items-center gap-3 border px-4 text-sm">
                    <input type="radio" name="deliverySlot" value={slot.id} defaultChecked={index === 0} className="accent-forest size-4" />
                    {slot.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <aside className="lg:col-span-5">
            <h2 className="text-2xl">Your order</h2>
            <ul className="border-forest/20 mt-4 divide-y divide-current/20 border-y">
              {cart.lines.map((line) => (
                <li key={line.product.slug} className="flex justify-between gap-4 py-3">
                  <span>
                    {line.product.name} × {line.quantity}
                  </span>
                  <span className="font-semibold">{formatPrice(line.lineTotalPaise)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex justify-between gap-4 text-xl">
              <dt>Total</dt>
              <dd className="font-semibold">{formatPrice(cart.subtotalPaise)}</dd>
            </dl>
            <button type="submit" disabled={placing} className="button-primary mt-6 w-full">
              {placing ? 'Placing your order…' : 'Place order'}
            </button>
            <p className="mt-3 text-sm">Next step is a test payment. No card details are asked for.</p>
          </aside>
        </form>
      )}
    </section>
  )
}
