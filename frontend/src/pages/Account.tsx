import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function Account() {
  const { user, ready, signOut } = useAuth()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const [leaving, setLeaving] = useState(false)

  if (!ready) return <p role="status" className="py-20">Checking your session…</p>
  if (!user) return leaving ? null : <Navigate to="/sign-in" replace state={{ from: '/account' }} />

  async function leave() {
    setFailed(false)
    setLeaving(true)
    try {
      await signOut()
      navigate('/')
    } catch {
      setLeaving(false)
      setFailed(true)
    }
  }

  return (
    <section className="max-w-2xl py-14 md:py-20">
      <p className="eyebrow">My account</p>
      <h1 className="mt-4 text-4xl break-words sm:text-5xl">Hello, {user.fullName}</h1>
      <dl className="border-forest/20 mt-10 divide-y divide-current/20 border-y">
        <div className="flex flex-wrap justify-between gap-2 py-4">
          <dt className="font-semibold">Email</dt>
          <dd className="break-all">{user.email}</dd>
        </div>
      </dl>
      {failed && (
        <p role="alert" className="text-berry mt-6 font-semibold">
          We could not sign you out. Please try again.
        </p>
      )}
      <p className="mt-8">
        <Link to="/orders" className="text-link py-2">
          My orders
        </Link>
      </p>
      <button type="button" onClick={leave} disabled={leaving} className="button-primary mt-8">
        Sign out
      </button>
    </section>
  )
}
