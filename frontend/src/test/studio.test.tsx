// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import { decode, encode } from '../bouquet/code'
import { arrange } from '../bouquet/layout'
import { readGuestCart } from '../cart/guestCart'
import type { Snapshot } from '../catalog/types'

const snapshot: Snapshot = JSON.parse(readFileSync('public/catalog-snapshot.json', 'utf8'))
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(cleanup)

// The same spelling the server produces and accepts.
test('bouquet codes are canonical', () => {
  const code = 'byo~kraft~rose-red-5~tulip-pink-3'
  expect(encode({ wrapping: 'kraft', counts: { 'tulip-pink': 3, 'rose-red': 5 } })).toBe(code)
  expect(encode(decode(code, snapshot.bouquet)!)).toBe(code)
  for (const bad of ['byo~kraft~tulip-pink-3~rose-red-5', 'byo~gold~rose-red-3', 'byo~kraft~rose-blue-3', 'byo~kraft~rose-red-13', 'byo~kraft~rose-red-2']) {
    expect(decode(bad, snapshot.bouquet)).toBeUndefined()
  }
})

test('every stem gets a place in the arrangement', () => {
  const placed = arrange({ 'rose-red': 4, 'lily-white': 2 })
  expect(placed).toHaveLength(6)
  expect(placed.filter((f) => f.kind === 'lily')).toHaveLength(2)
})

test('a design is priced by the server and added to the cart', async () => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.endsWith('/auth/refresh')) return json({ detail: 'You are not signed in.' }, 401)
    if (url.endsWith('/bouquet/options')) return json(snapshot.bouquet)
    if (url.endsWith('/bouquet/quote')) {
      const body = JSON.parse(init!.body as string) as { wrapping: string; stems: { kind: string; colour: string; count: number }[] }
      const counts = Object.fromEntries(body.stems.map((s) => [`${s.kind}-${s.colour}`, s.count]))
      return json({ code: encode({ wrapping: body.wrapping, counts }), summary: '', pricePaise: 123400, available: true })
    }
    return json({ lines: [], itemCount: 0, subtotalPaise: 0 })
  })
  const person = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/studio?b=byo~kraft~rose-red-3']}>
      <App />
    </MemoryRouter>,
  )

  await person.click(await screen.findByRole('button', { name: 'Add one Red rose' }))
  await screen.findByText('₹1,234')
  await person.click(screen.getByRole('button', { name: 'Add bouquet to cart' }))

  expect(await screen.findByText('Your bouquet is in the cart.')).toBeTruthy()
  expect(readGuestCart()).toEqual([{ slug: 'byo~kraft~rose-red-4', quantity: 1 }])
})
