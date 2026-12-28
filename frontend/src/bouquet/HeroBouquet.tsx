import { useReducedMotion } from 'framer-motion'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SceneGuard } from './BouquetView'
import { encode } from './code'
import { PETAL_COLOURS, type Design } from './types'
import { hasWebGL } from './webgl'

const BouquetScene = lazy(() => import('./BouquetScene'))

const MOODS: { name: string; swatch: string; wrapHex: string; design: Design }[] = [
  {
    name: 'Blush',
    swatch: PETAL_COLOURS.pink,
    wrapHex: '#EFE6D2',
    design: { wrapping: 'ivory', counts: { 'rose-pink': 5, 'rose-red': 4, 'tulip-pink': 4, 'gerbera-orange': 2, 'lily-white': 2, 'rose-white': 3 } },
  },
  {
    name: 'Crimson',
    swatch: PETAL_COLOURS.red,
    wrapHex: '#EFE6D2',
    design: { wrapping: 'ivory', counts: { 'rose-red': 9, 'tulip-red': 6, 'rose-pink': 3, 'lily-white': 2 } },
  },
  {
    name: 'Sunshine',
    swatch: PETAL_COLOURS.yellow,
    wrapHex: '#EFE6D2',
    design: { wrapping: 'ivory', counts: { 'gerbera-yellow': 5, 'rose-yellow': 5, 'tulip-yellow': 5, 'lily-orange': 3 } },
  },
  {
    name: 'Twilight',
    swatch: PETAL_COLOURS.purple,
    wrapHex: '#EFE6D2',
    design: { wrapping: 'ivory', counts: { 'tulip-purple': 8, 'rose-white': 6, 'lily-pink': 4 } },
  },
]

/**
 * The photograph loads first and stays if 3D is unavailable. The bouquet is fetched once the
 * page has settled, then fades in over it.
 */
export function HeroBouquet() {
  const still = useReducedMotion() ?? false
  const [load, setLoad] = useState(false)
  const [ready, setReady] = useState(false)
  const [mood, setMood] = useState(MOODS[0])

  useEffect(() => {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData || !hasWebGL()) return
    const timer = setTimeout(() => setLoad(true), 1200)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="md:col-span-6">
      <div className="bg-rose/30 relative aspect-4/5 w-full overflow-hidden rounded-t-[10rem] rounded-b-2xl shadow-[0_40px_70px_-40px_rgb(31_61_47/0.6)]">
        <img
          src="/photos/hero-tulips-960.webp"
          srcSet="/photos/hero-tulips-480.webp 480w, /photos/hero-tulips-960.webp 960w"
          sizes="(min-width: 768px) 50vw, 100vw"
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
                aria-label={`A ${mood.name.toLowerCase()} bouquet that can be spun by dragging`}
                className={`bg-ivory absolute inset-0 bg-radial from-white/80 to-[#eed5cd] transition-opacity duration-700 ${ready ? '' : 'opacity-0'}`}
              >
                <BouquetScene design={mood.design} wrapHex={mood.wrapHex} still={still} petals onReady={() => setReady(true)} />
              </div>
            </Suspense>
          </SceneGuard>
        )}
      </div>

      {/* The space is held from the start, so nothing moves when the choices appear. */}
      <div className="mt-4 min-h-36 sm:min-h-24">
        {ready && (
          <>
            <div role="group" aria-label="Bouquet mood" className="mx-auto grid max-w-xs grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
              {MOODS.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  aria-pressed={option === mood}
                  onClick={() => setMood(option)}
                  className="border-forest/30 aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-ivory flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border bg-white/60 px-4 text-sm font-semibold"
                >
                  <span aria-hidden="true" className="size-3 rounded-full" style={{ background: option.swatch }} />
                  {option.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-sm">
              {!still && 'Drag to spin it. '}
              <Link to={`/studio?b=${encodeURIComponent(encode(mood.design))}`} className="text-link py-2">
                Make this one yours
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}
