import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { useLoad } from '../orders/useLoad'
import type { AdminStem } from './types'
import { Loading, Problem, StockAdjust, useAction } from './ui'

export function AdminStems() {
  const { data, error, set, reload } = useLoad<AdminStem[]>('/admin/stems')
  if (!data) return <Loading error={error} retry={reload} what="stems" />
  const replace = (updated: AdminStem) => set(data.map((s) => (s.key === updated.key ? updated : s)))

  return (
    <>
      <p className="mb-6 text-sm">The single flowers customers choose from in the Bouquet Studio.</p>
      <ul className="border-forest/20 divide-y divide-current/20 border-y">
        {data.map((stem) => (
          <li key={stem.key} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
            <span className="min-w-40 font-semibold">{stem.name}</span>
            <StemPrice stem={stem} saved={replace} />
            <StockAdjust
              name={stem.name}
              stock={stem.stock}
              apply={async (change) => replace(await api<AdminStem>(`/admin/stems/${stem.key}/stock`, 'POST', { change }))}
            />
          </li>
        ))}
      </ul>
    </>
  )
}

function StemPrice({ stem, saved }: { stem: AdminStem; saved: (stem: AdminStem) => void }) {
  const { working, error, run } = useAction()
  const [done, setDone] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const pricePaise = Math.round(Number(new FormData(event.currentTarget).get('price')) * 100)
    setDone(false)
    void run(async () => {
      saved(await api<AdminStem>(`/admin/stems/${stem.key}`, 'PUT', { pricePaise }))
      setDone(true)
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <label className="flex items-center gap-2 text-sm">
        Price ₹
        <input
          name="price"
          type="number"
          min={1}
          max={100000}
          step="0.01"
          required
          defaultValue={stem.pricePaise / 100}
          aria-label={`Price of ${stem.name} in rupees`}
          className="border-forest/50 min-h-11 w-24 border bg-white/60 px-3"
        />
      </label>
      <button type="submit" disabled={working} aria-label={`Save price of ${stem.name}`} className="text-link min-h-11 cursor-pointer">
        Save price
      </button>
      <span role="status" className="text-sm font-semibold">
        {done && 'Saved.'}
      </span>
      <Problem error={error} />
    </form>
  )
}
