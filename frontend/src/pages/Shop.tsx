import { useEffect, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { capitalise, formatPrice } from '../catalog/format'
import { COLOURS, PRICE_LIMITS, readFilters, searchSaved, SORTS, toApiPath } from '../catalog/query'
import type { Category, ProductPage } from '../catalog/types'
import { useCatalog } from '../catalog/useCatalog'
import { ProductGrid } from '../components/ProductGrid'
import { SavedNotice } from '../components/SavedNotice'

const control = 'border-forest/50 min-h-12 w-full border bg-white/60 px-3'

export function Shop() {
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const categories = useCatalog<Category[]>('/categories', (saved) => saved.categories)
  const products = useCatalog<ProductPage>(toApiPath(filters), (saved) => searchSaved(saved.products, filters))
  const category = categories.data?.find((c) => c.slug === filters.category)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [filters.page])

  /** Any change to the filters starts again from the first page. */
  function set(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    next.delete('page')
    setParams(next, { replace: true })
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    set('q', String(new FormData(event.currentTarget).get('q') ?? '').trim())
  }

  function pageLink(page: number) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    return `?${next}`
  }

  const data = products.data

  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow">The shop</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">{category?.name ?? 'All flowers'}</h1>
      <p className="mt-3 max-w-xl">{category?.description ?? 'Every stem we offer, in one place.'}</p>

      <div className="border-forest/20 mt-8 mb-10 border-y py-5">
        <form role="search" onSubmit={search} className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            Search flowers
          </label>
          <input key={filters.q} id="q" name="q" type="search" defaultValue={filters.q} maxLength={100} placeholder="Search flowers" className={control} />
          <button type="submit" className="button-primary">
            Search
          </button>
        </form>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Select label="Category" value={filters.category} onChange={(v) => set('category', v)}>
            <option value="">All</option>
            {categories.data?.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select label="Colour" value={filters.colour} onChange={(v) => set('colour', v)}>
            <option value="">Any</option>
            {COLOURS.map((c) => (
              <option key={c} value={c}>
                {capitalise(c)}
              </option>
            ))}
          </Select>
          <Select label="Price" value={String(filters.max ?? '')} onChange={(v) => set('max', v)}>
            <option value="">Any</option>
            {PRICE_LIMITS.map((limit) => (
              <option key={limit} value={limit}>
                Up to {formatPrice(limit * 100)}
              </option>
            ))}
          </Select>
          <Select label="Sort by" value={filters.sort} onChange={(v) => set('sort', v === 'featured' ? '' : v)}>
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <label className="mt-3 inline-flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={filters.inStock} onChange={(e) => set('inStock', e.target.checked ? 'true' : '')} className="accent-forest size-5" />
          In stock only
        </label>
      </div>

      <SavedNotice shown={products.saved} />
      <h2 className="sr-only">Results</h2>
      <p role="status" className="mb-6 text-sm font-semibold">
        {data ? `${data.totalItems} ${data.totalItems === 1 ? 'result' : 'results'}` : products.error ? '' : 'Loading flowers…'}
      </p>

      {products.error && (
        <p role="alert" className="text-berry font-semibold">
          {products.error.message}
        </p>
      )}
      {data && data.items.length === 0 && (
        <p>
          Nothing matches those choices.{' '}
          <Link to="/shop" className="text-link">
            Clear all filters
          </Link>
        </p>
      )}
      {data && <ProductGrid products={data.items} />}

      {data && data.totalPages > 1 && (
        <nav aria-label="Pages" className="border-forest/20 mt-12 flex items-center justify-between gap-4 border-t pt-4">
          {filters.page > 1 ? (
            <Link to={pageLink(filters.page - 1)} className="text-link py-3">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm">
            Page {filters.page} of {data.totalPages}
          </span>
          {filters.page < data.totalPages ? (
            <Link to={pageLink(filters.page + 1)} className="text-link py-3">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  )
}

function Select(props: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <label className="text-sm font-semibold">
      {props.label}
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)} className={`${control} mt-1 text-base font-normal`}>
        {props.children}
      </select>
    </label>
  )
}
