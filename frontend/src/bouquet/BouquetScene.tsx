import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DoubleSide, Quaternion, Vector3, type Group } from 'three'
import { HEADS, LEAF } from './flowers'
import { Petals } from './Petals'
import { arrange, type Placed } from './layout'
import { PETAL_COLOURS, type Design } from './types'

const UP = new Vector3(0, 1, 0)
const TIE = new Vector3(0, -1.05, 0)
const CENTRES: Record<string, { colour: string; radius: number; height: number }> = {
  rose: { colour: '', radius: 0.055, height: 0.07 },
  gerbera: { colour: '#4a2c14', radius: 0.085, height: 0.03 },
  lily: { colour: '#c9911c', radius: 0.035, height: 0.2 },
}

function Flower({ flower, still }: { flower: Placed; still: boolean }) {
  const head = useRef<Group>(null)
  // A newly chosen flower opens from a bud.
  useFrame((_, delta) => {
    const group = head.current
    if (!group || still || group.scale.x > 0.995) return
    group.scale.setScalar(group.scale.x + (1 - group.scale.x) * Math.min(1, delta * 5))
  })

  const { position, face, stemMiddle, stemLength, stemTurn } = useMemo(() => {
    const position = new Vector3(flower.x, flower.y, flower.z)
    const outward = position.clone().sub(new Vector3(0, -0.5, 0)).normalize()
    const stem = position.clone().sub(TIE)
    return {
      position,
      face: new Quaternion().setFromUnitVectors(UP, outward),
      stemMiddle: TIE.clone().addScaledVector(stem, 0.5),
      stemLength: stem.length(),
      stemTurn: new Quaternion().setFromUnitVectors(UP, stem.clone().normalize()),
    }
  }, [flower.x, flower.y, flower.z])

  const colour = PETAL_COLOURS[flower.colour]
  const centre = CENTRES[flower.kind]

  return (
    <>
      <mesh position={stemMiddle} quaternion={stemTurn}>
        <cylinderGeometry args={[0.022, 0.022, stemLength, 5]} />
        <meshStandardMaterial color="#4a6b45" roughness={0.9} />
      </mesh>
      <group ref={head} position={position} quaternion={face} scale={still ? 1 : 0.05}>
        <mesh geometry={HEADS[flower.kind] ?? HEADS.rose}>
          <meshStandardMaterial color={colour} vertexColors side={DoubleSide} roughness={0.65} />
        </mesh>
        {centre && (
          <mesh position-y={centre.height}>
            <sphereGeometry args={[centre.radius, 10, 8]} />
            <meshStandardMaterial color={centre.colour || colour} roughness={0.8} />
          </mesh>
        )}
      </group>
    </>
  )
}

function Bouquet({ design, wrapHex, still }: Pick<Props, 'design' | 'wrapHex' | 'still'>) {
  const group = useRef<Group>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const drag = useRef({ angle: 0, speed: 0, from: null as number | null })
  const canvas = useThree((state) => state.gl.domElement)

  // Drag sideways to spin it. Up and down still scrolls the page on touch screens.
  useEffect(() => {
    if (still) return
    canvas.style.touchAction = 'pan-y'
    canvas.style.cursor = 'grab'
    const start = (event: PointerEvent) => {
      drag.current.from = event.clientX
      drag.current.speed = 0
      canvas.style.cursor = 'grabbing'
    }
    const move = (event: PointerEvent) => {
      const state = drag.current
      if (state.from === null) return
      const turned = (event.clientX - state.from) * 0.012
      state.angle += turned
      state.speed = turned
      state.from = event.clientX
    }
    const end = () => {
      drag.current.from = null
      canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', start)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      canvas.removeEventListener('pointerdown', start)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [canvas, still])
  const flowers = useMemo(() => arrange(design.counts), [design.counts])

  useEffect(() => {
    if (still) return
    const follow = (event: PointerEvent) => {
      pointer.current = { x: event.clientX / window.innerWidth - 0.5, y: event.clientY / window.innerHeight - 0.5 }
    }
    window.addEventListener('pointermove', follow, { passive: true })
    return () => window.removeEventListener('pointermove', follow)
  }, [still])

  useFrame(({ clock }, delta) => {
    if (still || !group.current) return
    const scroll = Math.min(window.scrollY / window.innerHeight, 1)
    // A flick keeps it turning for a moment.
    const state = drag.current
    if (state.from === null) {
      state.angle += state.speed
      state.speed *= 0.93
    }
    const turn = Math.sin(clock.elapsedTime * 0.25) * 0.18 + pointer.current.x * 0.6 + scroll * 0.7 + state.angle
    const tip = pointer.current.y * 0.18 + scroll * 0.2
    const ease = Math.min(1, delta * 3)
    group.current.rotation.y += (turn - group.current.rotation.y) * ease
    group.current.rotation.x += (tip - group.current.rotation.x) * ease
  })

  return (
    <group ref={group} position-y={0.12}>
      {flowers.map((flower, i) => (
        <Flower key={`${i}-${flower.kind}-${flower.colour}`} flower={flower} still={still} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={LEAF} position={[0, -0.05, 0]} rotation={[0, (i / 5) * Math.PI * 2 + 0.3, 0]}>
          <meshStandardMaterial color="#587a4d" vertexColors side={DoubleSide} roughness={0.8} />
        </mesh>
      ))}
      {/* Two open cones make the paper. */}
      <mesh position-y={-0.78}>
        <cylinderGeometry args={[0.72, 0.13, 1.25, 11, 1, true]} />
        <meshStandardMaterial color={wrapHex} side={DoubleSide} flatShading roughness={0.95} />
      </mesh>
      <mesh position-y={-0.86} rotation-y={0.4}>
        <cylinderGeometry args={[0.66, 0.16, 1.05, 7, 1, true]} />
        <meshStandardMaterial color={wrapHex} side={DoubleSide} flatShading roughness={0.95} />
      </mesh>
      <mesh position-y={-1.15} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.28, 0.035, 8, 28]} />
        <meshStandardMaterial color="#9c4a5a" roughness={0.5} />
      </mesh>
      <mesh position-y={-1.55}>
        <cylinderGeometry args={[0.1, 0.07, 0.35, 8]} />
        <meshStandardMaterial color="#4a6b45" roughness={0.9} />
      </mesh>
    </group>
  )
}

export type Props = {
  design: Design
  wrapHex: string
  /** For people who ask for reduced motion: draw once, and again only when choices change. */
  still: boolean
  onReady?: () => void
  petals?: boolean
}

export default function BouquetScene({ design, wrapHex, still, onReady, petals }: Props) {
  const holder = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const colours = useMemo(
    () => [...new Set(Object.keys(design.counts).map((key) => PETAL_COLOURS[key.split('-')[1]]))],
    [design.counts],
  )

  // No frames are drawn while the bouquet is scrolled out of view.
  useEffect(() => {
    if (!holder.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(holder.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={holder} className="h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 5.9], fov: 35 }}
        // Keeps petal and paper colours true to their swatches.
        flat
        frameloop={!visible ? 'never' : still ? 'demand' : 'always'}
        onCreated={onReady}
      >
        <hemisphereLight args={['#ffffff', '#c9bca8', 2.1]} />
        <directionalLight position={[2, 4, 3]} intensity={1.2} />
        <directionalLight position={[-3, 1, -2]} intensity={0.4} color="#e3b7b5" />
        <Bouquet design={design} wrapHex={wrapHex} still={still} />
        {petals && !still && <Petals colours={colours} />}
      </Canvas>
    </div>
  )
}
