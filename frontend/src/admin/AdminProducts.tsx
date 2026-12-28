import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { formatPrice } from '../catalog/format'
import { useLoad } from '../orders/useLoad'
import type { AdminProduct } from './types'
import { Loading, StockAdjust } from './ui'

export function AdminProducts() {
  const { data, error, set, reload } = useLoad<AdminProduct[]>('/admin/products')
  const [search, setSearch] = useState('')
  if (!data) return <Loading error={error} retry={reload} what="products" />

  const term = search.trim().toLowerCase()
  const shown = data.filter((p) => p.name.toLowerCase().includes(term))

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 text-sm font-semibold">
          Find
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-forest/50 min-h-11 w-48 border bg-white/60 px-3 font-normal"
          />
        </label>
        <Link to="/admin/products/new" className="button-primary">
          Add a product
        </Link>
      </div>
      {shown.length === 0 && <p>No products match.</p>}
      <ul className="border-forest/20 divide-y divide-current/20 border-y">
        {shown.map((product) => (
          <li key={product.slug} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
            <span className="min-w-0 break-words">
              <Link to={`/admin/products/${product.slug}`} className="text-link">
                {product.name}
              </Link>
              <span className="block text-sm">
                {product.categoryName} · {formatPrice(product.pricePaise)}
                {!product.active && <strong className="text-berry"> · Hidden from the shop</strong>}
              </span>
            </span>
            <StockAdjust
              name={product.name}
              stock={product.stock}
              apply={async (change) => {
                const updated = await api<AdminProduct>(`/admin/products/${product.slug}/stock`, 'POST', { change })
                set(data.map((p) => (p.slug === updated.slug ? updated : p)))
              }}
            />
          </li>
        ))}
      </ul>
    </>
  )
}
