import { useId, useState, type FormEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ApiError } from '../api/client'

const control = 'border-forest/50 aria-invalid:border-berry min-h-12 w-full border bg-white/60 px-4'

export const toApiError = (failure: unknown) =>
  failure instanceof ApiError ? failure : new ApiError(0, 'Something went wrong. Please try again.')

/** Runs one change at a time and keeps the reason when the server refuses it. */
export function useAction() {
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)
  return {
    working,
    error,
    async run(action: () => Promise<void>) {
      setWorking(true)
      setError(null)
      try {
        await action()
      } catch (failure) {
        setError(toApiError(failure))
      } finally {
        setWorking(false)
      }
    },
  }
}

export function Problem({ error, retry }: { error?: ApiError | null; retry?: () => void }) {
  if (!error) return null
  // A field message says more than the general "check the fields" one.
  const details = Object.values(error.fields)
  return (
    <p role="alert" className="text-berry my-3 font-semibold">
      {details.length ? details.join(' ') : error.message}{' '}
      {retry && (
        <button type="button" onClick={retry} className="text-link cursor-pointer">
          Try again
        </button>
      )}
    </p>
  )
}

export function Loading({ error, retry, what }: { error?: ApiError; retry: () => void; what: string }) {
  return error ? <Problem error={error} retry={retry} /> : <p role="status">Loading {what}…</p>
}

function Labelled({ label, error, children }: { label: string; error?: string; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      {children(id, error ? `${id}-message` : undefined)}
      {error && (
        <p id={`${id}-message`} className="text-berry mt-2 text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  )
}

export function SelectField({ label, error, ...select }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }) {
  return (
    <Labelled label={label} error={error}>
      {(id, describedBy) => (
        <select id={id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} className={control} {...select} />
      )}
    </Labelled>
  )
}

export function TextAreaField({ label, error, ...area }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string }) {
  return (
    <Labelled label={label} error={error}>
      {(id, describedBy) => (
        <textarea id={id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} rows={4} className={`${control} py-3`} {...area} />
      )}
    </Labelled>
  )
}

/** Stock is added or taken away, never overwritten, so sales made meanwhile are not lost. */
export function StockAdjust({ name, stock, apply }: { name: string; stock: number; apply: (change: number) => Promise<void> }) {
  const { working, error, run } = useAction()
  const id = useId()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const change = Number(new FormData(form).get('change'))
    void run(async () => {
      await apply(change)
      form.reset()
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="min-w-24 text-sm">
        In stock: <strong>{stock}</strong>
      </span>
      <label htmlFor={id} className="sr-only">
        Add to stock of {name} (use a minus sign to remove)
      </label>
      <input
        id={id}
        name="change"
        type="number"
        step={1}
        required
        placeholder="+ / −"
        className="border-forest/50 min-h-11 w-24 border bg-white/60 px-3"
      />
      <button type="submit" disabled={working} aria-label={`Update stock of ${name}`} className="text-link min-h-11 cursor-pointer">
        Update stock
      </button>
      <Problem error={error} />
    </form>
  )
}
