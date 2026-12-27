import { useEffect, useState, useSyncExternalStore } from 'react'
import { activity } from '../api/client'

const DELAY_MS = 3000

/** The free server sleeps when idle, so explain any request that takes a while. */
export function WakeNotice() {
  const busy = useSyncExternalStore(activity.subscribe, activity.busy)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => setSlow(true), DELAY_MS)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [busy])

  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-10 mx-auto max-w-md">
      {slow && (
        <p className="bg-forest text-ivory px-5 py-4 text-sm shadow-lg">
          Waking the shop up. The first visit after a quiet spell can take up to a minute.
        </p>
      )}
    </div>
  )
}
