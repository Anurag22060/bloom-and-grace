import { beforeEach, expect, test, vi } from 'vitest'

const user = { id: 1, email: 'a@example.test', fullName: 'A', role: 'CUSTOMER' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => vi.resetModules())

test('concurrent refreshes send one request', async () => {
  const fetch = vi.fn(async () => json({ accessToken: 't', expiresIn: 900, user }))
  vi.stubGlobal('fetch', fetch)
  const { refreshSession } = await import('../api/client')

  await Promise.all([refreshSession(), refreshSession()])

  expect(fetch).toHaveBeenCalledTimes(1)
})

test('an expired access token is refreshed and the request retried', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push(`${url} ${(init.headers as Record<string, string>).Authorization ?? '-'}`)
    if (url.endsWith('/auth/refresh')) return json({ accessToken: 'fresh', expiresIn: 900, user })
    return calls.length === 1 ? json({ detail: 'Sign in to continue.' }, 401) : json(user)
  })
  const { api } = await import('../api/client')

  await expect(api('/me')).resolves.toEqual(user)
  expect(calls).toEqual(['/api/v1/me -', '/api/v1/auth/refresh -', '/api/v1/me Bearer fresh'])
})

test('field errors come through from the problem detail', async () => {
  vi.stubGlobal('fetch', async () => json({ detail: 'Some fields need attention.', errors: { email: 'Enter a valid email.' } }, 400))
  const { register } = await import('../api/client')

  await expect(register('A', 'x', 'password1')).rejects.toMatchObject({
    status: 400,
    fields: { email: 'Enter a valid email.' },
  })
})
