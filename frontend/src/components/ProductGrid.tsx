import type { Product } from '../catalog/types'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.slug}>
          <Reveal delay={(index % 4) * 0.08}>
            <ProductCard product={product} />
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
