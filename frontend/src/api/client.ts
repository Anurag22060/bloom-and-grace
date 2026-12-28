export type User = {
  id: number
  email: string
  fullName: string
  role: 'CUSTOMER' | 'ADMIN'
}

type Session = { accessToken: string; expiresIn: number; user: User }

export class ApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

// Kept in memory only, so scripts cannot read it back from storage.
let accessToken: string | null = null
let refreshing: Promise<User> | null = null

let pending = 0
const listeners = new Set<() => void>()

export const activity = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  busy: () => pending > 0,
}

function track(delta: number) {
  pending += delta
  listeners.forEach((listener) => listener())
}

async function send<T>(path: string, method: string, body?: unknown, extra?: Record<string, string>): Promise<T> {
  const headers: Record<string, string> = { ...extra }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  // Auth endpoints work from the cookie and the catalog is public. Both reject an expired token.
  if (accessToken && !/^\/(auth|products|categories|cart\/quote)/.test(path)) headers.Authorization = `Bearer ${accessToken}`

  track(1)
  try {
    let response: Response
    try {
      response = await fetch(`/api/v1${path}`, {
        method,
        headers,
        credentials: 'same-origin',
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new ApiError(0, 'We could not reach the shop. Check your connection and try again.')
    }
    if (!response.ok) {
      const problem = await response.json().catch(() => null)
      throw new ApiError(
        response.status,
        problem?.detail ?? 'The shop is not responding. Please try again in a moment.',
        problem?.errors,
      )
    }
    return (response.status === 204 ? undefined : await response.json()) as T
  } finally {
    track(-1)
  }
}

/**
 * A refresh token works once, and a second use signs the account out everywhere.
 * Callers in this tab share one request, and the lock makes other tabs wait their turn.
 */
export function refreshSession(): Promise<User> {
  refreshing ??= withSessionLock(async () => {
    const session = await send<Session>('/auth/refresh', 'POST')
    accessToken = session.accessToken
    return session.user
  }).finally(() => {
    refreshing = null
  })
  return refreshing
}

function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks ? (navigator.locks.request('bloom-session', task) as Promise<T>) : task()
}

export async function api<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  try {
    return await send<T>(path, method, body, headers)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || path.startsWith('/auth/')) throw error
    await refreshSession()
    return send<T>(path, method, body, headers)
  }
}

async function startSession(path: string, body: unknown): Promise<User> {
  return withSessionLock(async () => {
    const session = await send<Session>(path, 'POST', body)
    accessToken = session.accessToken
    return session.user
  })
}

export const signIn = (email: string, password: string) =>
  startSession('/auth/login', { email, password })

export const signInWithGoogle = (credential: string) => startSession('/auth/google', { credential })

export const register = (fullName: string, email: string, password: string) =>
  startSession('/auth/register', { fullName, email, password })

export async function signOut() {
  await withSessionLock(() => send<void>('/auth/logout', 'POST'))
  accessToken = null
}
