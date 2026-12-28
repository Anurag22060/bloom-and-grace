import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as client from '../api/client'
import type { User } from '../api/client'

type Auth = {
  user: User | null
  /** False until the saved session has been checked. */
  ready: boolean
  signIn: (email: string, password: string) => Promise<void>
  register: (fullName: string, email: string, password: string) => Promise<void>
  signInWithGoogle: (credential: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    client
      .refreshSession()
      .then(setUser)
      // No saved session, or the server is unreachable: carry on signed out.
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const value = useMemo<Auth>(
    () => ({
      user,
      ready,
      signIn: async (email, password) => setUser(await client.signIn(email, password)),
      register: async (fullName, email, password) =>
        setUser(await client.register(fullName, email, password)),
      signInWithGoogle: async (credential) => setUser(await client.signInWithGoogle(credential)),
      signOut: async () => {
        await client.signOut()
        setUser(null)
      },
    }),
    [user, ready],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs an AuthProvider')
  return auth
}
