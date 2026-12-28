import { Link } from 'react-router-dom'
import type { ProductPage } from '../catalog/types'
import { readFilters, searchSaved } from '../catalog/query'
import { useCatalog } from '../catalog/useCatalog'
import { ProductGrid } from '../components/ProductGrid'
import { SavedNotice } from '../components/SavedNotice'

export function Home() {
  const featured = useCatalog<ProductPage>('/products?sort=featured&size=4', (saved) => {
    const page = searchSaved(saved.products, readFilters(new URLSearchParams()))
    return { ...page, items: page.items.slice(0, 4) }
  })

  return (
    <>
      <section className="grid items-center gap-10 py-10 md:grid-cols-12 md:py-16">
        <div className="md:col-span-7">
          <p className="eyebrow">A florist&rsquo;s journal</p>
          <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
            Build a bouquet that feels like <em className="text-berry">you.</em>
          </h1>
          <p className="mt-7 max-w-md text-lg leading-relaxed">
            Browse roses, tulips, peonies and more. This is a demo shop: orders are simulated.
          </p>
          <div className="mt-9">
            <Link to="/shop" className="button-primary">
              Shop flowers
            </Link>
          </div>
        </div>
        <img
          src="/photos/hero-tulips-960.webp"
          srcSet="/photos/hero-tulips-480.webp 480w, /photos/hero-tulips-960.webp 960w"
          sizes="(min-width: 768px) 42vw, 100vw"
          width={960}
          height={1200}
          alt="Pink tulips in bloom"
          fetchPriority="high"
          className="bg-rose/30 aspect-4/5 h-auto w-full object-cover md:col-span-5"
        />
      </section>

      <section aria-labelledby="featured" className="border-forest/20 border-t py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="featured" className="text-3xl sm:text-4xl">
            Featured flowers
          </h2>
          <Link to="/shop" className="text-link py-2">
            See all
          </Link>
        </div>
        <SavedNotice shown={featured.saved} />
        {featured.data ? <ProductGrid products={featured.data.items} /> : <p role="status">Loading flowers…</p>}
      </section>
    </>
  )
}
