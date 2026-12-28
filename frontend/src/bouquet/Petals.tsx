import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, InstancedMesh, Object3D } from 'three'

const COUNT = 46

/** Loose petals drifting down around the bouquet. */
export function Petals({ colours }: { colours: string[] }) {
  const mesh = useRef<InstancedMesh>(null)
  const dummy = useMemo(() => new Object3D(), [])
  // Spread by simple fractions, so the fall looks irregular but is the same on every visit.
  const petals = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        x: (((i * 0.618) % 1) - 0.5) * 4.2,
        y: ((i * 0.377) % 1) * 4.4,
        z: (((i * 0.239) % 1) - 0.5) * 2.4,
        speed: 0.14 + ((i * 0.713) % 1) * 0.22,
        phase: i * 1.7,
      })),
    [],
  )

  useEffect(() => {
    const colour = new Color()
    petals.forEach((_, i) => mesh.current?.setColorAt(i, colour.set(colours[i % colours.length])))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [colours, petals])

  useFrame(({ clock }) => {
    if (!mesh.current) return
    const time = clock.elapsedTime
    petals.forEach((p, i) => {
      const fallen = (p.y + time * p.speed) % 4.4
      dummy.position.set(p.x + Math.sin(time * 0.6 + p.phase) * 0.18, 2.2 - fallen, p.z)
      dummy.rotation.set(time * p.speed * 3 + p.phase, time * 0.7 + p.phase, p.phase)
      dummy.scale.set(0.07, 0.095, 0.07)
      dummy.updateMatrix()
      mesh.current!.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <circleGeometry args={[1, 9]} />
      <meshStandardMaterial side={DoubleSide} roughness={0.7} />
    </instancedMesh>
  )
}
