import { useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import { SceneGuard } from './BouquetView'
import { hasWebGL } from './webgl'

const BouquetScene = lazy(() => import('./BouquetScene'))

const HERO = {
  wrapping: 'ivory',
  counts: { 'rose-pink': 5, 'rose-red': 4, 'tulip-pink': 4, 'gerbera-orange': 2, 'lily-white': 2, 'rose-white': 3 },
}

/**
 * The photograph loads first and stays if 3D is unavailable. The bouquet is fetched once the
 * page has settled, then fades in over it.
 */
export function HeroBouquet() {
  const still = useReducedMotion() ?? false
  const [load, setLoad] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData || !hasWebGL()) return
    const timer = setTimeout(() => setLoad(true), 1200)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="bg-rose/30 relative aspect-4/5 w-full overflow-hidden md:col-span-5">
      <img
        src="/photos/hero-tulips-960.webp"
        srcSet="/photos/hero-tulips-480.webp 480w, /photos/hero-tulips-960.webp 960w"
        sizes="(min-width: 768px) 42vw, 100vw"
        width={960}
        height={1200}
        alt={ready ? '' : 'Pink tulips in bloom'}
        fetchPriority="high"
        className={`h-full w-full object-cover transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`}
      />
      {load && (
        <SceneGuard fallback={null}>
          <Suspense fallback={null}>
            <div
              role="img"
              aria-label="A bouquet of roses, tulips, gerberas and lilies"
              className={`bg-ivory absolute inset-0 bg-radial from-white/70 to-[#f0ddd6] transition-opacity duration-700 ${ready ? '' : 'opacity-0'}`}
            >
              <BouquetScene design={HERO} wrapHex="#EFE6D2" still={still} onReady={() => setReady(true)} />
            </div>
          </Suspense>
        </SceneGuard>
      )}
    </div>
  )
}
