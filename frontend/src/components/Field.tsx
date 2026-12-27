import { useId, type InputHTMLAttributes } from 'react'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function Field({ label, hint, error, ...input }: Props) {
  const id = useId()
  const message = error ?? hint
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? `${id}-message` : undefined}
        className="border-forest/50 aria-invalid:border-berry min-h-12 w-full border bg-white/60 px-4"
        {...input}
      />
      {message && (
        <p id={`${id}-message`} className={`mt-2 text-sm ${error ? 'text-berry font-semibold' : 'text-forest/80'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
