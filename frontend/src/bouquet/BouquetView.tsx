import { useReducedMotion } from 'framer-motion'
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { BouquetArt } from './BouquetArt'
import { hasWebGL } from './webgl'
import type { Design } from './types'

// The 3D library is large, so it is only downloaded when a bouquet is about to be drawn.
const BouquetScene = lazy(() => import('./BouquetScene'))

/** Falls back if the 3D code fails to load or to start. */
export class SceneGuard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function BouquetView({ design, wrapHex }: { design: Design; wrapHex: string }) {
  const still = useReducedMotion() ?? false
  const drawing = <BouquetArt design={design} wrapHex={wrapHex} />
  if (!hasWebGL()) return drawing
  return (
    <SceneGuard fallback={drawing}>
      <Suspense fallback={drawing}>
        <BouquetScene design={design} wrapHex={wrapHex} still={still} />
      </Suspense>
    </SceneGuard>
  )
}
