import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import type { Product } from '../catalog/types'

type Saved = { owner: number; products?: Product[]; error?: string }

type WishlistApi = {
  /** Undefined while loading or signed out. */
  products?: Product[]
  error?: string
  save: (slug: string) => Promise<void>
  unsave: (slug: string) => Promise<void>
  reload: () => void
}

const WishlistContext = createContext<WishlistApi | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const owner = useAuth().user?.id
  const [state, setState] = useState<Saved>()
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(async (forOwner: number) => {
    const products = await api<Product[]>('/wishlist')
    setState({ owner: forOwner, products })
  }, [])

  useEffect(() => {
    setState(undefined)
    if (!owner) return
    load(owner).catch((failure: unknown) =>
      setState({ owner, error: failure instanceof ApiError ? failure.message : 'Something went wrong.' }),
    )
  }, [owner, attempt, load])

  const change = useCallback(
    async (slug: string, method: 'PUT' | 'DELETE') => {
      if (!owner) return
      await api<void>(`/wishlist/${encodeURIComponent(slug)}`, method)
      await load(owner)
    },
    [owner, load],
  )

  const value = useMemo<WishlistApi>(() => {
    // Never show one account's list to the next one signed in.
    const own = state?.owner === owner ? state : undefined
    return {
      products: own?.products,
      error: own?.error,
      save: (slug) => change(slug, 'PUT'),
      unsave: (slug) => change(slug, 'DELETE'),
      reload: () => setAttempt((n) => n + 1),
    }
  }, [state, owner, change])

  return <WishlistContext value={value}>{children}</WishlistContext>
}

export function useWishlist() {
  const wishlist = useContext(WishlistContext)
  if (!wishlist) throw new Error('useWishlist needs a WishlistProvider')
  return wishlist
}
