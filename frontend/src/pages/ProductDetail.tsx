import { Link, useParams } from 'react-router-dom'
import { capitalise, formatPrice } from '../catalog/format'
import type { Product } from '../catalog/types'
import { useCatalog } from '../catalog/useCatalog'
import { BuyActions } from '../components/BuyActions'
import { ProductImage } from '../components/ProductImage'
import { SavedNotice } from '../components/SavedNotice'
import { Tilt } from '../components/Tilt'
import { NotFound } from './NotFound'

export function ProductDetail() {
  const { slug = '' } = useParams()
  const { data: product, saved, error } = useCatalog<Product>(`/products/${encodeURIComponent(slug)}`, (copy) =>
    copy.products.find((p) => p.slug === slug),
  )

  if (error?.status === 404) return <NotFound />

  return (
    <section className="py-8 md:py-14">
      <SavedNotice shown={saved} />
      <p className="mb-6">
        <Link to="/shop" className="text-link py-2">
          All flowers
        </Link>
      </p>
      {!product ? (
        <p role="status">{error ? error.message : 'Loading…'}</p>
      ) : (
        <article className="grid gap-8 md:grid-cols-12 md:gap-12">
          <title>{`${product.name} · Bloom & Grace`}</title>
          <figure className="md:col-span-6">
            <Tilt max={8}>
              <ProductImage product={product} sizes="(min-width: 768px) 50vw, 100vw" eager />
            </Tilt>
            {product.photo && (
              <figcaption className="mt-2 text-xs">
                Photo by {product.photo.author},{' '}
                <a href={product.photo.licenceUrl || product.photo.sourceUrl} className="underline" rel="noreferrer">
                  {product.photo.licence}
                </a>
                , via{' '}
                <a href={product.photo.sourceUrl} className="underline" rel="noreferrer">
                  Wikimedia Commons
                </a>
                . Cropped and resized.
              </figcaption>
            )}
          </figure>
          <div className="md:col-span-6">
            <p className="eyebrow">{product.categoryName}</p>
            <h1 className="mt-3 text-4xl sm:text-5xl">{product.name}</h1>
            <p className="mt-4 text-2xl font-semibold">{formatPrice(product.pricePaise)}</p>
            <p className="mt-6 max-w-md text-lg leading-relaxed">{product.description}</p>
            <dl className="border-forest/20 mt-8 max-w-md divide-y divide-current/20 border-y">
              <div className="flex justify-between gap-4 py-3">
                <dt className="font-semibold">Colour</dt>
                <dd>{capitalise(product.colour)}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="font-semibold">Availability</dt>
                <dd>{product.inStock ? 'In stock' : 'Out of stock'}</dd>
              </div>
            </dl>
            <BuyActions key={product.slug} product={product} />
            <p className="mt-4 text-sm">Orders are simulated. Nothing is charged or delivered.</p>
          </div>
        </article>
      )}
    </section>
  )
}
