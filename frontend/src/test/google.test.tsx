// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(cleanup)

test('a Google credential is exchanged for a shop session', async () => {
  let pick: (response: { credential: string }) => void = () => {}
  const posted: unknown[] = []
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
  vi.stubGlobal('google', {
    accounts: {
      id: {
        initialize: (options: { callback: typeof pick }) => (pick = options.callback),
        renderButton: (parent: HTMLElement) => parent.append('Continue with Google'),
      },
    },
  })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.endsWith('/auth/refresh')) return json({}, 401)
    if (url.endsWith('/auth/google')) {
      if (init?.method !== 'POST') return json({ clientId: 'shop-client-id' })
      posted.push(JSON.parse(init.body as string))
      return json({ accessToken: 't', expiresIn: 900, user: { id: 3, email: 'g@example.test', fullName: 'Gita', role: 'CUSTOMER' } })
    }
    if (url.endsWith('/wishlist')) return json([])
    return json({ lines: [], itemCount: 0, subtotalPaise: 0 })
  })
  render(
    <MemoryRouter initialEntries={['/sign-in']}>
      <App />
    </MemoryRouter>,
  )

  await screen.findByText('Continue with Google')
  pick({ credential: 'from-google' })

  await waitFor(() => expect(posted).toEqual([{ credential: 'from-google' }]))
  await screen.findByRole('link', { name: 'My account' })
})
