export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PLACED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXPIRED'

export type Order = {
  number: string
  status: OrderStatus
  createdAt: string
  expiresAt: string | null
  deliveryDate: string
  deliverySlot: string
  recipientName: string
  phone: string
  addressLine1: string
  addressLine2: string | null
  city: string
  state: string
  pincode: string
  giftMessage: string | null
  items: {
    slug: string
    name: string
    image: string | null
    unitPricePaise: number
    quantity: number
    lineTotalPaise: number
  }[]
  totalPaise: number
  history: { status: OrderStatus; at: string }[]
  canCancel: boolean
}

export type DeliveryOptions = { dates: string[]; slots: { id: string; label: string }[] }

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Awaiting payment',
  PLACED: 'Order placed',
  PREPARING: 'Being prepared',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired unpaid',
}

/** A delivery date is a calendar day, so it is formatted without shifting it between time zones. */
export const formatDay = (day: string) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  )

export const formatTime = (instant: string) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(
    new Date(instant),
  )
