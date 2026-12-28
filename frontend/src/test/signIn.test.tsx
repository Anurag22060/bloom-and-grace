// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../App'

afterEach(cleanup)

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

test('a failed sign-in is announced, then a good one opens the account', async () => {
  let attempts = 0
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('/auth/refresh')) return json({ detail: 'You are not signed in.' }, 401)
    if (url.endsWith('/auth/google')) return json({ clientId: null })
    if (++attempts === 1) return json({ detail: 'Email or password is incorrect.' }, 401)
    return json({ accessToken: 't', expiresIn: 900, user: { id: 1, email: 'a@example.test', fullName: 'Asha', role: 'CUSTOMER' } })
  })
  const person = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/sign-in']}>
      <App />
    </MemoryRouter>,
  )

  await person.type(screen.getByLabelText('Email'), 'a@example.test')
  await person.type(screen.getByLabelText('Password'), 'wrong-password')
  await person.click(screen.getByRole('button', { name: 'Sign in' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Email or password is incorrect.')

  await person.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { name: 'Hello, Asha' })).toBeTruthy()
})
