// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'
import type { Snapshot } from '../catalog/types'

const snapshot: Snapshot = JSON.parse(readFileSync('public/catalog-snapshot.json', 'utf8'))
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(cleanup)

test('retrying a failed order sends the same idempotency key', async () => {
  const keys: string[] = []
  const line = { product: snapshot.products[0], quantity: 1, maxQuantity: 10, lineTotalPaise: 89900 }
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.endsWith('/auth/refresh'))
      return json({ accessToken: 't', expiresIn: 900, user: { id: 7, email: 'a@example.test', fullName: 'Asha', role: 'CUSTOMER' } })
    if (url.endsWith('/delivery-options'))
      return json({ dates: ['2030-01-02'], slots: [{ id: 'MORNING', label: '9 am to 12 noon' }] })
    if (url.endsWith('/orders')) {
      keys.push((init!.headers as Record<string, string>)['Idempotency-Key'])
      throw new TypeError('connection lost')
    }
    if (url.endsWith('/wishlist')) return json([])
    return json({ lines: [line], itemCount: 1, subtotalPaise: 89900 })
  })
  const person = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <App />
    </MemoryRouter>,
  )

  await person.type(await screen.findByLabelText('Recipient name'), 'Sam')
  await person.type(screen.getByLabelText('Mobile number'), '9876543210')
  await person.type(screen.getByLabelText('Address'), '1 Garden Road')
  await person.type(screen.getByLabelText('City'), 'Pune')
  await person.type(screen.getByLabelText('State'), 'Maharashtra')
  await person.type(screen.getByLabelText('PIN code'), '411001')
  const place = screen.getByRole('button', { name: 'Place order' })
  await person.click(place)
  await screen.findByRole('alert')
  await person.click(place)
  await screen.findByRole('alert')

  expect(keys).toHaveLength(2)
  expect(keys[1]).toBe(keys[0])

  await person.type(screen.getByLabelText('City'), ' East')
  await person.click(place)
  await screen.findByRole('alert')
  expect(keys[2]).not.toBe(keys[0])
})
