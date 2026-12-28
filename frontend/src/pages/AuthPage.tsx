import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Field } from '../components/Field'
import { GoogleButton } from '../components/GoogleButton'

export function AuthPage({ mode }: { mode: 'sign-in' | 'register' }) {
  const { user, signIn, register } = useAuth()
  const location = useLocation()
  const [error, setError] = useState<ApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const registering = mode === 'register'

  // Also covers a successful submit, returning to the page that asked for sign-in.
  if (user) return <Navigate to={location.state?.from ?? '/account'} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '')
    setSubmitting(true)
    setError(null)
    try {
      if (registering) await register(value('fullName'), value('email'), value('password'))
      else await signIn(value('email'), value('password'))
    } catch (failure) {
      setError(failure instanceof ApiError ? failure : new ApiError(0, 'Something went wrong. Please try again.'))
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-md py-14 md:py-20">
      <p className="eyebrow">{registering ? 'New here' : 'Welcome back'}</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">{registering ? 'Create your account' : 'Sign in'}</h1>

      <form onSubmit={submit} className="mt-10 space-y-6">
        {error && (
          <p role="alert" className="border-berry text-berry border-l-4 py-1 pl-4 font-semibold">
            {error.message}
          </p>
        )}
        {registering && (
          <Field label="Full name" name="fullName" autoComplete="name" required maxLength={100} error={error?.fields.fullName} />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} error={error?.fields.email} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={registering ? 'new-password' : 'current-password'}
          required
          minLength={registering ? 8 : undefined}
          maxLength={registering ? 72 : undefined}
          hint={registering ? '8 to 72 characters.' : undefined}
          error={error?.fields.password}
        />
        <button type="submit" className="button-primary w-full" disabled={submitting}>
          {submitting ? 'One moment…' : registering ? 'Create account' : 'Sign in'}
        </button>
      </form>

      <GoogleButton onError={setError} />

      <p className="mt-8">
        {registering ? 'Already have an account?' : 'New to Bloom & Grace?'}{' '}
        <Link to={registering ? '/sign-in' : '/register'} state={location.state} className="text-link">
          {registering ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </section>
  )
}
