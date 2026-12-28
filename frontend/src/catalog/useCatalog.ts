import { useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Snapshot } from './types'

/** How long to wait for the server before showing the saved copy. */
const PATIENCE_MS = 1500
const RETRY_MS = 5000
/** Enough retries to outlast a sleeping server. */
const MAX_RETRIES = 18

let snapshot: Promise<Snapshot> | null = null

export function loadSnapshot() {
  snapshot ??= fetch('/catalog-snapshot.json')
    .then((response) => {
      if (!response.ok) throw new Error('No saved catalog')
      return response.json() as Promise<Snapshot>
    })
    .catch((error) => {
      snapshot = null
      throw error
    })
  return snapshot
}

type State<T> = {
  path: string
  data?: T
  /** True while the data comes from the saved copy. */
  saved: boolean
  error?: ApiError
}

/**
 * Loads from the API, standing in the saved copy while the server is slow or unreachable
 * and swapping to live data as soon as it answers.
 */
export function useCatalog<T>(path: string, fromSnapshot: (saved: Snapshot) => T | undefined): State<T> {
  const [state, setState] = useState<State<T>>({ path, saved: false })

  useEffect(() => {
    let finished = false
    let retries = 0
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    const showSaved = (failure?: ApiError) =>
      loadSnapshot()
        .then((copy) => {
          if (finished) return
          const data = fromSnapshot(copy)
          setState({ path, data, saved: true, error: data === undefined ? failure : undefined })
        })
        .catch(() => {
          if (!finished && failure) setState({ path, saved: false, error: failure })
        })

    const patience = setTimeout(showSaved, PATIENCE_MS)

    const load = () =>
      api<T>(path)
        .then((data) => {
          finished = true
          clearTimeout(patience)
          setState({ path, data, saved: false })
        })
        .catch((error: unknown) => {
          if (finished) return
          clearTimeout(patience)
          const failure = error instanceof ApiError ? error : new ApiError(0, 'Something went wrong.')
          // A 4xx is a real answer, such as "no such product". Anything else is worth retrying.
          if (failure.status >= 400 && failure.status < 500) {
            finished = true
            setState({ path, saved: false, error: failure })
            return
          }
          void showSaved(failure)
          if (retries++ < MAX_RETRIES) retryTimer = setTimeout(load, RETRY_MS)
        })

    void load()
    return () => {
      finished = true
      clearTimeout(patience)
      clearTimeout(retryTimer)
    }
    // The path identifies the request, so it also identifies what to read from the saved copy.
  }, [path])

  // Never show the previous request's result under a new address.
  return state.path === path ? state : { path, saved: false }
}
