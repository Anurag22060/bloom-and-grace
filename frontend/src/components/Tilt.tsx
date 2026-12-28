import { useReducedMotion } from 'framer-motion'
import type { PointerEvent, ReactNode } from 'react'

/** Leans its content towards the mouse, with a moving highlight. Touch and reduced motion stay flat. */
export function Tilt({ children, max = 10, className = '' }: { children: ReactNode; max?: number; className?: string }) {
  const still = useReducedMotion()

  function lean(event: PointerEvent<HTMLDivElement>) {
    if (still || event.pointerType !== 'mouse') return
    const element = event.currentTarget
    const box = element.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    element.style.transform = `perspective(800px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) scale(1.03)`
    element.style.setProperty('--x', `${x * 100}%`)
    element.style.setProperty('--y', `${y * 100}%`)
  }

  return (
    <div
      onPointerMove={lean}
      onPointerLeave={(event) => (event.currentTarget.style.transform = '')}
      className={`group/tilt relative transition-[transform,box-shadow] duration-200 hover:shadow-[0_24px_40px_-24px_rgb(31_61_47/0.55)] ${className}`}
    >
      {children}
      {!still && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),rgb(255_255_255/0.35),transparent_55%)] opacity-0 transition-opacity group-hover/tilt:opacity-100"
        />
      )}
    </div>
  )
}
