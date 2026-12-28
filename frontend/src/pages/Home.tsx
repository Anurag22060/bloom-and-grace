import { Link } from 'react-router-dom'
import { HeroBouquet } from '../bouquet/HeroBouquet'
import { useCatalog } from '../catalog/useCatalog'
import type { Product, ProductPage } from '../catalog/types'
import { ProductGrid } from '../components/ProductGrid'
import { Reveal } from '../components/Reveal'
import { SavedNotice } from '../components/SavedNotice'
import { Tilt } from '../components/Tilt'

const STEPS = [
  ['01', 'Choose your stems', 'Roses, tulips, gerberas and lilies, in the colours you like.'],
  ['02', 'Turn it in 3D', 'Watch each flower open as you add it, and spin the bouquet around.'],
  ['03', 'Pick a day', 'Choose a delivery date and time slot. Orders and payment are simulated.'],
]

/** One photograph and a count for each category. */
function byCategory(products: Product[]) {
  const groups = new Map<string, { slug: string; name: string; image: string; count: number }>()
  for (const product of products) {
    const group = groups.get(product.category)
    if (group) group.count++
    else if (product.image) {
      groups.set(product.category, { slug: product.category, name: product.categoryName, image: product.image, count: 1 })
    }
  }
  return [...groups.values()]
}

export function Home() {
  const catalog = useCatalog<ProductPage>('/products?sort=featured&size=48', (saved) => {
    const items = [...saved.products].sort((a, b) => Number(b.featured) - Number(a.featured) || a.slug.localeCompare(b.slug))
    return { items, page: 0, size: 48, totalItems: items.length, totalPages: 1 }
  })
  const products = catalog.data?.items

  return (
    <>
      <section className="grid items-center gap-10 py-10 md:grid-cols-12 md:py-14">
        <div className="md:col-span-6">
          <p className="eyebrow">A florist&rsquo;s journal</p>
          <h1 className="mt-5 text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
            Build a bouquet that feels like <em className="text-berry">you.</em>
          </h1>
          <p className="mt-7 max-w-md text-lg leading-relaxed">
            Browse roses, tulips, peonies and more. This is a demo shop: orders are simulated.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/studio" className="button-primary rounded-full">
              Build a bouquet
            </Link>
            <Link to="/shop" className="text-link py-3">
              Shop flowers
            </Link>
          </div>
        </div>
        <HeroBouquet />
      </section>

      {products && (
        <section aria-labelledby="categories" className="border-forest/20 border-t py-12">
          <h2 id="categories" className="mb-8 text-3xl sm:text-4xl">
            Shop by flower
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-5">
            {byCategory(products).map((category, index) => (
              <li key={category.slug}>
                <Reveal delay={(index % 5) * 0.08}>
                  <Link to={`/shop?category=${category.slug}`} className="block">
                    <Tilt max={14} className="overflow-hidden rounded-2xl">
                      <img
                        src={`${category.image}-400.webp`}
                        alt=""
                        width={400}
                        height={500}
                        loading="lazy"
                        className="aspect-4/5 h-auto w-full object-cover"
                      />
                      <span className="from-forest text-ivory absolute inset-x-0 bottom-0 bg-linear-to-t from-40% to-transparent px-4 pt-12 pb-4">
                        <span className="font-display block text-xl leading-tight">{category.name}</span>
                        <span className="text-sm">{category.count} to choose from</span>
                      </span>
                    </Tilt>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="featured" className="border-forest/20 border-t py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured" className="text-3xl sm:text-4xl">
            Featured flowers
          </h2>
          <Link to="/shop" className="text-link py-2">
            See all
          </Link>
        </div>
        <SavedNotice shown={catalog.saved} />
        {products ? <ProductGrid products={products.slice(0, 4)} /> : <p role="status">Loading flowers…</p>}
      </section>

      <section aria-labelledby="how" className="border-forest/20 border-t py-12">
        <h2 id="how" className="mb-8 text-3xl sm:text-4xl">
          How the studio works
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([number, title, text], index) => (
            <li key={number}>
              <Reveal delay={index * 0.12} className="h-full">
                <Tilt className="border-forest/15 h-full rounded-2xl border bg-white/60 p-6">
                  <span aria-hidden="true" className="font-display text-berry text-5xl italic">
                    {number}
                  </span>
                  <h3 className="mt-3 text-2xl">{title}</h3>
                  <p className="mt-2 leading-relaxed">{text}</p>
                </Tilt>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <Link to="/studio" className="button-primary rounded-full">
            Open the Bouquet Studio
          </Link>
        </p>
      </section>
    </>
  )
}
