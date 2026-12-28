// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

const product = {
  slug: 'ivory-roses',
  name: 'Ivory Roses',
  category: 'roses',
  categoryName: 'Roses',
  summary: 'White roses.',
  description: 'A bunch of white roses.',
  colour: 'white',
  pricePaise: 89900,
  stock: 4,
  featured: false,
  active: true,
  image: null,
}

const sent: { url: string; method: string; body: unknown }[] = []

function open(path: string, role: 'CUSTOMER' | 'ADMIN') {
  sent.length = 0
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body && JSON.parse(init.body as string) })
    if (url.endsWith('/auth/refresh'))
      return json({ accessToken: 't', expiresIn: 900, user: { id: 1, email: 'a@example.test', fullName: 'Asha', role } })
    if (url.endsWith('/admin/products/ivory-roses/stock')) return json({ ...product, stock: 9 })
    if (url.endsWith('/admin/products')) return json([product])
    if (url.endsWith('/wishlist')) return json([])
    return json({ lines: [], itemCount: 0, subtotalPaise: 0 })
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

test('a customer is not shown the admin pages and no admin data is asked for', async () => {
  open('/admin/products', 'CUSTOMER')

  await screen.findByRole('link', { name: 'My account' })
  await screen.findByRole('heading', { name: 'Nothing is growing here.' })
  expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull()
  expect(sent.filter((r) => r.url.includes('/admin/'))).toHaveLength(0)
})

test('stock is changed by an amount, not overwritten', async () => {
  const person = userEvent.setup()
  open('/admin/products', 'ADMIN')

  await person.type(await screen.findByLabelText(/Add to stock of Ivory Roses/), '5')
  await person.click(screen.getByRole('button', { name: 'Update stock of Ivory Roses' }))

  await screen.findByText('9')
  expect(sent.find((r) => r.method === 'POST' && r.url.endsWith('/stock'))?.body).toEqual({ change: 5 })
})
