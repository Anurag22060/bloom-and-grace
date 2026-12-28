import { useReducedMotion } from 'framer-motion'
import type { PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice } from '../catalog/format'
import type { Product } from '../catalog/types'
import { ProductImage } from './ProductImage'

const MAX_TILT_DEGREES = 4

export function ProductCard({ product }: { product: Product }) {
  const still = useReducedMotion()

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (still || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    event.currentTarget.style.transform = `perspective(900px) rotateX(${-y * MAX_TILT_DEGREES}deg) rotateY(${x * MAX_TILT_DEGREES}deg)`
  }

  return (
    <Link to={`/shop/${product.slug}`} className="group block">
      <div
        onPointerMove={tilt}
        onPointerLeave={(event) => (event.currentTarget.style.transform = '')}
        className="transition-transform duration-200"
      >
        <ProductImage product={product} sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw" />
      </div>
      <h3 className="group-hover:text-berry mt-4 text-lg leading-snug sm:text-xl">{product.name}</h3>
      <p className="mt-1 font-semibold">
        {formatPrice(product.pricePaise)}
        {!product.inStock && <span className="text-berry ml-2 text-sm">Out of stock</span>}
      </p>
    </Link>
  )
}
