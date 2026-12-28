import { useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client'
let loading: Promise<GoogleIdentity> | null = null

/** Google's script is only fetched on the sign-in pages, and only when sign-in is set up. */
function loadGoogle() {
  if (window.google) return Promise.resolve(window.google)
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('unavailable')))
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('unavailable'))
    }
    document.head.append(script)
  })
  return loading
}

export function GoogleButton({ onError }: { onError: (error: ApiError) => void }) {
  const { signInWithGoogle } = useAuth()
  const holder = useRef<HTMLDivElement>(null)
  const [clientId, setClientId] = useState<string>()
  // Google keeps the first callback it is given, so it reads the latest handlers from here.
  const handlers = useRef({ signInWithGoogle, onError })
  useEffect(() => {
    handlers.current = { signInWithGoogle, onError }
  })

  useEffect(() => {
    let current = true
    api<{ clientId?: string | null }>('/auth/google')
      .then((config) => current && setClientId(config?.clientId ?? undefined))
      // The password form still works without it.
      .catch(() => {})
    return () => {
      current = false
    }
  }, [])

  useEffect(() => {
    if (!clientId) return
    let current = true
    loadGoogle()
      .then((google) => {
        const parent = holder.current
        if (!current || !parent) return
        google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            handlers.current.signInWithGoogle(credential).catch((failure: unknown) =>
              handlers.current.onError(
                failure instanceof ApiError ? failure : new ApiError(0, 'Google sign-in failed. Please try again.'),
              ),
            )
          },
        })
        google.accounts.id.renderButton(parent, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          width: Math.min(400, parent.clientWidth || 320),
        })
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [clientId])

  if (!clientId) return null
  return (
    <div className="mt-6">
      <p className="before:bg-forest/20 after:bg-forest/20 flex items-center gap-4 text-sm before:h-px before:flex-1 after:h-px after:flex-1">
        or
      </p>
      <div ref={holder} className="mt-4 flex min-h-11 justify-center" />
    </div>
  )
}
