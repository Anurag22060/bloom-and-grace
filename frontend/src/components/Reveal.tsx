import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

/** Swings its content up into place the first time it is scrolled to. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  if (typeof IntersectionObserver === 'undefined') return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 36, rotateX: 14 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  )
}
