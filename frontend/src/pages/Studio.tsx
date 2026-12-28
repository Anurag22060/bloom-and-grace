import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { BouquetView } from '../bouquet/BouquetView'
import { decode, encode } from '../bouquet/code'
import { PETAL_COLOURS, stemKey, stemTotal, type BouquetOptions, type Design } from '../bouquet/types'
import { useCart } from '../cart/CartContext'
import { capitalise, formatPrice } from '../catalog/format'
import { useCatalog } from '../catalog/useCatalog'
import { SavedNotice } from '../components/SavedNotice'

const STARTER: Design = { wrapping: 'kraft', counts: { 'rose-pink': 3, 'rose-red': 4, 'tulip-pink': 3 } }
const RETRY_MS = 5000

type Quote = { code: string; summary: string; pricePaise: number; available: boolean }

export function Studio() {
  const options = useCatalog<BouquetOptions>('/bouquet/options', (saved) => saved.bouquet)

  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow">Bouquet Studio</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Build your own</h1>
      <p className="mt-3 max-w-xl">Choose your stems and paper, and watch the bouquet take shape.</p>
      <div className="mt-6">
        <SavedNotice shown={options.saved} />
      </div>
      {options.data ? (
        <Builder options={options.data} />
      ) : (
        <p role="status">{options.error ? options.error.message : 'Opening the studio…'}</p>
      )}
    </section>
  )
}

/** The price always comes from the server, asked again shortly after the choices settle. */
function useQuote(design: Design, complete: boolean) {
  const code = encode(design)
  const [quote, setQuote] = useState<Quote>()
  const [waiting, setWaiting] = useState(false)

  useEffect(() => {
    setWaiting(false)
    if (!complete) return
    let finished = false
    let timer: ReturnType<typeof setTimeout>
    const [, wrapping, ...stems] = code.split('~')
    const body = {
      wrapping,
      stems: stems.map((stem) => {
        const [kind, colour, count] = stem.split('-')
        return { kind, colour, count: Number(count) }
      }),
    }
    const ask = () =>
      api<Quote>('/bouquet/quote', 'POST', body)
        .then((result) => {
          if (finished) return
          setQuote(result)
          setWaiting(false)
        })
        .catch((failure: unknown) => {
          if (finished) return
          setWaiting(true)
          if (!(failure instanceof ApiError) || failure.status === 0 || failure.status >= 500) {
            timer = setTimeout(ask, RETRY_MS)
          }
        })
    timer = setTimeout(ask, 250)
    return () => {
      finished = true
      clearTimeout(timer)
    }
  }, [code, complete])

  return { code, quote: quote?.code === code ? quote : undefined, waiting }
}

function Builder({ options }: { options: BouquetOptions }) {
  const [params, setParams] = useSearchParams()
  const [design, setDesign] = useState<Design>(() => decode(params.get('b') ?? '', options) ?? STARTER)
  const { user, ready } = useAuth()
  const cart = useCart()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  const total = stemTotal(design)
  const kinds = Object.values(design.counts).filter((n) => n > 0).length
  const complete = total >= options.minStems
  const { code, quote, waiting } = useQuote(design, complete)
  const wrapping = options.wrappings.find((w) => w.code === design.wrapping) ?? options.wrappings[0]
  const flowers = [...new Set(options.stems.map((s) => s.kind))]
  const description = options.stems
    .filter((s) => design.counts[stemKey(s)])
    .map((s) => `${design.counts[stemKey(s)]} × ${s.name.toLowerCase()}`)
    .join(', ')

  // Keep the address in step, so a design can be reloaded or shared.
  useEffect(() => {
    if (complete) setParams({ b: code }, { replace: true })
  }, [code, complete, setParams])

  function change(next: Design) {
    setDesign(next)
    setMessage('')
    setError('')
  }

  function step(key: string, by: number) {
    const count = (design.counts[key] ?? 0) + by
    const counts = { ...design.counts, [key]: count }
    if (count <= 0) delete counts[key]
    change({ ...design, counts })
  }

  async function add() {
    setAdding(true)
    setMessage('')
    setError('')
    try {
      await cart.add(code)
      setMessage('Your bouquet is in the cart.')
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Something went wrong. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Pinned on phones too, so each change is seen, unless the screen is very short. */}
      <div className="bg-ivory z-10 max-lg:[@media(min-height:640px)]:sticky max-lg:[@media(min-height:640px)]:top-0 lg:col-span-6">
        <div className="lg:sticky lg:top-6">
          <div role="img" aria-label={`Preview: ${description || 'no flowers yet'}, in ${wrapping.name.toLowerCase()}`}
            className="bg-rose/25 h-[34vh] w-full lg:aspect-4/5 lg:h-auto">
            <BouquetView design={design} wrapHex={wrapping.hex} />
          </div>
        </div>
      </div>

      <div className="lg:col-span-6">
        {flowers.map((kind) => (
          <fieldset key={kind} className="mb-6">
            <legend className="font-display mb-2 text-2xl">{kind === 'lily' ? 'Lilies' : `${capitalise(kind)}s`}</legend>
            <ul className="border-forest/20 divide-y divide-current/20 border-y">
              {options.stems
                .filter((s) => s.kind === kind)
                .map((stem) => {
                  const key = stemKey(stem)
                  const count = design.counts[key] ?? 0
                  const full =
                    total >= options.maxStems || count >= options.maxPerStem || (!count && kinds >= options.maxKinds)
                  return (
                    <li key={key} className="flex items-center gap-3 py-1.5">
                      <span aria-hidden="true" className="border-forest/40 size-5 shrink-0 rounded-full border"
                        style={{ background: PETAL_COLOURS[stem.colour] }} />
                      <span className="flex-1">
                        {stem.name}
                        <span className="block text-sm">
                          {stem.inStock ? `${formatPrice(stem.pricePaise)} a stem` : 'Out of stock'}
                        </span>
                      </span>
                      <Stepper label={`Remove one ${stem.name}`} symbol="−" disabled={!count} onClick={() => step(key, -1)} />
                      <span className="w-6 text-center font-semibold" aria-label={`${count} ${stem.name}`}>
                        {count}
                      </span>
                      <Stepper label={`Add one ${stem.name}`} symbol="+" disabled={full || !stem.inStock} onClick={() => step(key, 1)} />
                    </li>
                  )
                })}
            </ul>
          </fieldset>
        ))}

        <fieldset>
          <legend className="font-display mb-2 text-2xl">Paper</legend>
          <div className="grid grid-cols-2 gap-2">
            {options.wrappings.map((w) => (
              <label key={w.code} className="border-forest/50 has-checked:border-forest has-checked:bg-rose/30 flex min-h-12 cursor-pointer items-center gap-3 border px-3 text-sm">
                <input type="radio" name="wrapping" value={w.code} checked={design.wrapping === w.code}
                  onChange={() => change({ ...design, wrapping: w.code })} className="accent-forest size-4" />
                <span aria-hidden="true" className="border-forest/40 size-5 rounded-full border" style={{ background: w.hex }} />
                <span>
                  {w.name}
                  <span className="block">{formatPrice(w.pricePaise)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="bg-ivory border-forest sticky bottom-0 mt-8 border-t-2 py-4">
          <div aria-live="polite" className="flex items-baseline justify-between gap-4">
            <p>
              {total} {total === 1 ? 'stem' : 'stems'}
              <span className="text-sm"> ({options.minStems} to {options.maxStems})</span>
            </p>
            <p className="text-2xl font-semibold">
              {!complete ? '' : quote ? formatPrice(quote.pricePaise) : waiting ? '' : 'Pricing…'}
            </p>
          </div>
          {!complete && <p className="text-sm font-semibold">Add at least {options.minStems} stems.</p>}
          {complete && waiting && <p className="text-sm">The price will appear when the shop wakes up.</p>}
          {quote && !quote.available && <p className="text-berry text-sm font-semibold">Not enough of one flower is left.</p>}
          <button type="button" onClick={add}
            disabled={!complete || !quote?.available || adding || !ready || (!!user && !cart.cart)}
            className="button-primary mt-3 w-full">
            Add bouquet to cart
          </button>
          <p role="status" className="mt-2 text-sm font-semibold">
            {message && (
              <>
                {message}{' '}
                <Link to="/cart" className="text-link">
                  View cart
                </Link>
              </>
            )}
          </p>
          {error && (
            <p role="alert" className="text-berry text-sm font-semibold">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Stepper(props: { label: string; symbol: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={props.label} disabled={props.disabled} onClick={props.onClick}
      className="border-forest/60 hover:bg-rose/40 max-lg:scroll-mt-[38vh] scroll-mb-40 size-11 shrink-0 cursor-pointer border text-xl disabled:cursor-default disabled:opacity-35">
      {props.symbol}
    </button>
  )
}
