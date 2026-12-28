import { heroCredit } from '../catalog/heroCredit'
import type { PhotoCredit, Snapshot } from '../catalog/types'
import { useEffect, useState } from 'react'

/** Read from the saved catalog, which the tests keep identical to the seeded photographs. */
export function Credits() {
  const [credits, setCredits] = useState<[string, PhotoCredit][]>([])

  useEffect(() => {
    fetch('/catalog-snapshot.json')
      .then((response) => response.json() as Promise<Snapshot>)
      .then((saved) => setCredits(saved.products.flatMap((p) => (p.photo ? [[p.name, p.photo]] : []))))
      .catch(() => {})
  }, [])

  return (
    <section className="max-w-3xl py-10 md:py-14">
      <p className="eyebrow">Credits</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">Photographs</h1>
      <p className="mt-4">
        All photographs come from Wikimedia Commons and were cropped, resized and converted. Fonts are
        Fraunces and Manrope, under the SIL Open Font License.
      </p>
      <ul className="border-forest/20 mt-8 divide-y divide-current/20 border-y">
        {[['Front page', heroCredit] as [string, PhotoCredit], ...credits].map(([name, credit]) => (
          <li key={name} className="py-3 break-words">
            <span className="font-semibold">{name}</span>: {credit.author},{' '}
            <a href={credit.licenceUrl || credit.sourceUrl} className="underline" rel="noreferrer">
              {credit.licence}
            </a>
            ,{' '}
            <a href={credit.sourceUrl} className="text-link" rel="noreferrer">
              original<span className="sr-only"> of {name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
