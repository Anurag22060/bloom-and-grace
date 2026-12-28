import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { loadSnapshot } from '../catalog/useCatalog'
import { estimate, GUEST_CART_KEY, readGuestCart, writeGuestCart } from './guestCart'
import { MAX_LINES, MAX_QUANTITY, type Cart, type CartItem } from './types'

/** How long a guest waits for real prices before seeing an estimate. */
const PATIENCE_MS = 1500
const EMPTY: Cart = { lines: [], itemCount: 0, subtotalPaise: 0 }

type CartApi = {
  /** Undefined while loading. */
  cart?: Cart
  count: number
  /** True when the figures come from the saved catalog. */
  estimated: boolean
  error?: string
  busy: boolean
  add: (slug: string) => Promise<void>
  setQuantity: (slug: string, quantity: number) => Promise<void>
  remove: (slug: string) => Promise<void>
  reload: () => void
}

const CartContext = createContext<CartApi | null>(null)

const count = (items: CartItem[]) => items.reduce((sum, item) => sum + item.quantity, 0)

type ServerState = { owner: number; cart?: Cart; error?: string }

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth()
  const owner = user?.id
  const [guest, setGuest] = useState(readGuestCart)
  const [quote, setQuote] = useState<{ items: CartItem[]; cart: Cart; estimated: boolean }>()
  const [server, setServer] = useState<ServerState>()
  const [pending, setPending] = useState(0)
  const [attempt, setAttempt] = useState(0)

  // Signed-in changes run one at a time, so replies cannot arrive out of order.
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const latest = useRef<Cart>(EMPTY)
  const currentOwner = useRef(owner)
  currentOwner.current = owner

  const enqueue = useCallback((forOwner: number, request: () => Promise<Cart>) => {
    setPending((n) => n + 1)
    const result = queue.current.then(async () => {
      // The account changed while this waited. It must not act on the new one.
      if (currentOwner.current !== forOwner) return
      const cart = await request()
      if (currentOwner.current !== forOwner) return
      latest.current = cart
      setServer({ owner: forOwner, cart })
    })
    queue.current = result.catch(() => {})
    return result.finally(() => setPending((n) => n - 1))
  }, [])

  // Load the account's cart, first bringing in anything chosen before signing in.
  useEffect(() => {
    latest.current = EMPTY
    if (!owner) {
      setServer(undefined)
      setGuest(readGuestCart())
      return
    }
    enqueue(owner, async () => {
      const items = readGuestCart()
      if (!items.length) return api<Cart>('/cart')
      const merged = await api<Cart>('/cart/merge', 'POST', { items })
      // Cleared only once the server has them; merging again is harmless.
      writeGuestCart([])
      setGuest([])
      return merged
    }).catch((failure: unknown) => {
      if (currentOwner.current === owner) setServer({ owner, error: message(failure) })
    })
  }, [owner, attempt, enqueue])

  // Another tab changed the guest cart.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === GUEST_CART_KEY) setGuest(readGuestCart())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Price the guest cart.
  useEffect(() => {
    if (!ready || owner || !guest.length) return
    let finished = false
    const showEstimate = () =>
      loadSnapshot()
        .then((saved) => {
          if (!finished) setQuote({ items: guest, cart: estimate(guest, saved.products), estimated: true })
        })
        .catch(() => {})
    const patience = setTimeout(showEstimate, PATIENCE_MS)
    api<Cart>('/cart/quote', 'POST', { items: guest })
      .then((cart) => {
        finished = true
        setQuote({ items: guest, cart, estimated: false })
      })
      .catch(() => void showEstimate())
      .finally(() => clearTimeout(patience))
    return () => {
      finished = true
      clearTimeout(patience)
    }
  }, [ready, owner, guest, attempt])

  const saveGuest = useCallback((change: (items: CartItem[]) => CartItem[]) => {
    const next = change(readGuestCart())
    writeGuestCart(next)
    setGuest(next)
  }, [])

  const setQuantity = useCallback(
    async (slug: string, quantity: number) => {
      if (owner) {
        await enqueue(owner, () => api<Cart>(`/cart/items/${encodeURIComponent(slug)}`, 'PUT', { quantity }))
        return
      }
      saveGuest((items) => items.map((item) => (item.slug === slug ? { slug, quantity } : item)))
    },
    [owner, enqueue, saveGuest],
  )

  const add = useCallback(
    async (slug: string) => {
      if (owner) {
        await enqueue(owner, () => {
          const have = latest.current.lines.find((line) => line.product.slug === slug)?.quantity ?? 0
          return api<Cart>(`/cart/items/${encodeURIComponent(slug)}`, 'PUT', { quantity: have + 1 })
        })
        return
      }
      const items = readGuestCart()
      const existing = items.find((item) => item.slug === slug)
      if (existing && existing.quantity >= MAX_QUANTITY) {
        throw new ApiError(409, `You can order up to ${MAX_QUANTITY} of these.`)
      }
      if (!existing && items.length >= MAX_LINES) throw new ApiError(409, 'Your cart is full.')
      saveGuest(() =>
        existing
          ? items.map((item) => (item.slug === slug ? { slug, quantity: item.quantity + 1 } : item))
          : [...items, { slug, quantity: 1 }],
      )
    },
    [owner, enqueue, saveGuest],
  )

  const remove = useCallback(
    async (slug: string) => {
      if (owner) {
        await enqueue(owner, () => api<Cart>(`/cart/items/${encodeURIComponent(slug)}`, 'DELETE'))
        return
      }
      saveGuest((items) => items.filter((item) => item.slug !== slug))
    },
    [owner, enqueue, saveGuest],
  )

  const value = useMemo<CartApi>(() => {
    const own = owner && server?.owner === owner ? server : undefined
    // A quote for an earlier version of the cart stays on screen until the new one lands.
    const guestCart = guest.length ? quote?.cart : EMPTY
    const cart = !ready ? undefined : owner ? own?.cart : guestCart
    return {
      cart,
      count: owner ? (own?.cart?.itemCount ?? 0) : count(guest),
      estimated: !owner && guest.length > 0 && !!quote?.estimated,
      error: own?.error,
      busy: pending > 0 || (!owner && guest.length > 0 && quote?.items !== guest),
      add,
      setQuantity,
      remove,
      reload: () => setAttempt((n) => n + 1),
    }
  }, [ready, owner, server, guest, quote, pending, add, setQuantity, remove])

  return <CartContext value={value}>{children}</CartContext>
}

function message(failure: unknown) {
  return failure instanceof ApiError ? failure.message : 'Something went wrong. Please try again.'
}

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart needs a CartProvider')
  return cart
}
