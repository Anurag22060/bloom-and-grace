// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import { estimate, GUEST_CART_KEY, readGuestCart } from '../cart/guestCart'
import type { Snapshot } from '../catalog/types'

const snapshot: Snapshot = JSON.parse(readFileSync('public/catalog-snapshot.json', 'utf8'))
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => {
  // jsdom's storage is not reliably available here, so provide a plain one.
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  })
  vi.stubGlobal('scrollTo', () => {})
})
afterEach(cleanup)

test('tampered storage is ignored', () => {
  localStorage.setItem(GUEST_CART_KEY, '[{"slug":"a","quantity":99},{"slug":5},null,{"slug":"ok","quantity":2}]')
  expect(readGuestCart()).toEqual([{ slug: 'ok', quantity: 2 }])
  localStorage.setItem(GUEST_CART_KEY, 'not json')
  expect(readGuestCart()).toEqual([])
})

test('an estimate leaves out-of-stock flowers out of the total', () => {
  const cart = estimate(
    [{ slug: 'ivory-roses', quantity: 2 }, { slug: 'candy-stripe-tulips', quantity: 1 }],
    snapshot.products,
  )
  expect(cart.subtotalPaise).toBe(179800)
  expect(cart.itemCount).toBe(3)
})

test('a guest cart moves to the account on sign-in', async () => {
  const sent: { url: string; body?: string }[] = []
  const line = { product: snapshot.products[0], quantity: 1, maxQuantity: 10, lineTotalPaise: 89900 }
  const cart = { lines: [line], itemCount: 1, subtotalPaise: 89900 }
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    sent.push({ url, body: init?.body as string | undefined })
    if (url.endsWith('/auth/refresh')) return json({ detail: 'You are not signed in.' }, 401)
    if (url.endsWith('/auth/login'))
      return json({ accessToken: 't', expiresIn: 900, user: { id: 7, email: 'a@example.test', fullName: 'Asha', role: 'CUSTOMER' } })
    if (url.endsWith('/products/ivory-roses')) return json(snapshot.products[0])
    if (url.endsWith('/wishlist')) return json([])
    return json(cart)
  })
  const person = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/shop/ivory-roses']}>
      <App />
    </MemoryRouter>,
  )

  const add = await screen.findByRole('button', { name: 'Add to cart' })
  await waitFor(() => expect(add).toHaveProperty('disabled', false))
  await person.click(add)
  expect(readGuestCart()).toEqual([{ slug: 'ivory-roses', quantity: 1 }])

  await person.click(screen.getByRole('link', { name: 'Sign in to save' }))
  await person.type(screen.getByLabelText('Email'), 'a@example.test')
  await person.type(screen.getByLabelText('Password'), 'a-password')
  await person.click(screen.getByRole('button', { name: 'Sign in' }))

  await waitFor(() => expect(readGuestCart()).toEqual([]))
  const merge = sent.find((request) => request.url.endsWith('/cart/merge'))
  expect(JSON.parse(merge!.body!)).toEqual({ items: [{ slug: 'ivory-roses', quantity: 1 }] })
})
