import { Link } from 'react-router-dom'
import { formatPrice } from '../catalog/format'
import type { Product } from '../catalog/types'
import { ProductImage } from './ProductImage'
import { Tilt } from './Tilt'

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link to={`/shop/${product.slug}`} className="group block">
      <Tilt>
        <ProductImage product={product} sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw" />
      </Tilt>
      <h3 className="group-hover:text-berry mt-4 text-lg leading-snug sm:text-xl">{product.name}</h3>
      <p className="mt-1 font-semibold">
        {formatPrice(product.pricePaise)}
        {!product.inStock && <span className="text-berry ml-2 text-sm">Out of stock</span>}
      </p>
    </Link>
  )
}
