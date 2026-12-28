import type { Product } from '../catalog/types'

type Props = { product: Product; sizes: string; eager?: boolean }

export function ProductImage({ product, sizes, eager }: Props) {
  if (!product.image) return <div className="bg-rose/40 aspect-4/5 w-full" />
  return (
    <img
      src={`${product.image}-400.webp`}
      srcSet={`${product.image}-400.webp 400w, ${product.image}-800.webp 800w`}
      sizes={sizes}
      width={800}
      height={1000}
      alt={product.name}
      loading={eager ? 'eager' : 'lazy'}
      className="bg-rose/30 aspect-4/5 h-auto w-full object-cover"
    />
  )
}
