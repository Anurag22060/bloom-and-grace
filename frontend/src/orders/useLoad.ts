import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'

/** Loads private data for one signed-in page. It has no saved copy to fall back on. */
export function useLoad<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: ApiError }>({ path })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    api<T>(path)
      .then((data) => current && setState({ path, data }))
      .catch((error: unknown) => {
        if (current) setState({ path, error: error instanceof ApiError ? error : new ApiError(0, 'Something went wrong.') })
      })
    return () => {
      current = false
    }
  }, [path, attempt])

  const own = state.path === path ? state : { path }
  return {
    data: own.data,
    error: own.error,
    set: useCallback((data: T) => setState({ path, data }), [path]),
    reload: useCallback(() => setAttempt((n) => n + 1), []),
  }
}
