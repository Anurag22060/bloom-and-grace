// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import { readFilters, searchSaved, toApiPath } from '../catalog/query'
import type { Snapshot } from '../catalog/types'

afterEach(cleanup)

const snapshot: Snapshot = JSON.parse(readFileSync('public/catalog-snapshot.json', 'utf8'))
const search = (query: string) => searchSaved(snapshot.products, readFilters(new URLSearchParams(query)))
const slugs = (query: string) => search(query).items.map((p) => p.slug)

// The same cases the server is tested with.
test('the saved copy filters like the server', () => {
  expect(slugs('category=roses&colour=pink&max=900')).toEqual(['coral-blush-roses'])
  expect(slugs('q=striped')).toEqual(['candy-stripe-tulips'])
  expect(slugs('q=striped&inStock=true')).toEqual([])
  for (const term of ['%', '_', '\\']) expect(search(new URLSearchParams({ q: term }).toString()).totalItems).toBe(0)
})

test('the saved copy sorts and pages like the server', () => {
  const prices = search('sort=price-desc').items.map((p) => p.pricePaise)
  expect(prices).toEqual([...prices].sort((a, b) => b - a))
  expect(search('page=2').items).toHaveLength(6)
  expect(new Set([...slugs(''), ...slugs('page=2')]).size).toBe(18)
})

test('odd values in the address bar fall back to defaults', () => {
  expect(toApiPath(readFilters(new URLSearchParams('sort=toString&page=-4&max=abc')))).toBe(
    '/products?sort=featured&page=0&size=12',
  )
})

test('the shop stays browsable when the server cannot be reached', async () => {
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('fetch', async (url: string) => {
    if (url === '/catalog-snapshot.json') return new Response(JSON.stringify(snapshot))
    throw new TypeError('offline')
  })
  render(
    <MemoryRouter initialEntries={['/shop?category=orchids']}>
      <App />
    </MemoryRouter>,
  )

  expect(await screen.findByRole('heading', { name: 'White Moth Orchid' })).toBeTruthy()
  expect(screen.getByText(/saved copy of the catalog/)).toBeTruthy()
  expect(screen.getByText('2 results')).toBeTruthy()
})
