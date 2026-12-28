import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export function RequireSignIn({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth()
  const { pathname } = useLocation()
  if (!ready) return <p role="status" className="py-20">Checking your session…</p>
  if (!user) return <Navigate to="/sign-in" replace state={{ from: pathname }} />
  // Remounts when the account changes, so nothing from the last one is left on screen.
  return <div key={user.id}>{children}</div>
}
