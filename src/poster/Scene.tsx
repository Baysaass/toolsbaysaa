import { useEffect, useMemo, useRef, type ComponentRef, type MutableRefObject } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as draw from './draw'
import { findMaterial, holoBands, type MaterialId } from './materials'
import type { Design, Light, Photo } from './types'

export type Exporter = (width: number, height: number) => Promise<Blob | null>
export type View = 'angle' | 'front' | 'side'

interface Props {
  design: Design
  photo: Photo
  light: Light
  background: string | null
  material: MaterialId
  view: { name: View; nonce: number }
  exporter: MutableRefObject<Exporter | null>
  /** Called when the user starts orbiting or zooming by hand. */
  onTurn: () => void
}

/** Canvas textures that repaint whenever the design or the photo changes. */
function useArtwork(design: Design, photo: Photo, material: MaterialId) {
  const invalidate = useThree((s) => s.invalidate)
  const maxAnisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())

  const art = useMemo(() => {
    const canvases = {
      front: draw.makeCanvas(draw.FRONT),
      back: draw.makeCanvas(draw.FRONT),
      side: draw.makeCanvas(draw.SIDE),
      top: draw.makeCanvas(draw.TOP),
    }
    const toTexture = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = maxAnisotropy
      return t
    }
    const textures = {
      front: toTexture(canvases.front),
      back: toTexture(canvases.back),
      side: toTexture(canvases.side),
      top: toTexture(canvases.top),
    }
    return { canvases, textures }
  }, [maxAnisotropy])

  useEffect(() => {
    let stale = false
    const paint = () => {
      if (stale) return
      const { canvases: c, textures } = art
      draw.drawFront(c.front, design, photo)
      draw.drawBack(c.back, design)
      draw.drawSide(c.side, design)
      draw.drawTop(c.top, design)
      const { print } = findMaterial(material)
      if (print) Object.values(c).forEach(print)
      Object.values(textures).forEach((t) => (t.needsUpdate = true))
      invalidate()
    }
    paint()
    draw.loadFonts(design).then(paint)
    return () => {
      stale = true
    }
  }, [art, design, photo, material, invalidate])

  useEffect(() => () => Object.values(art.textures).forEach((t) => t.dispose()), [art])

  return art.textures
}

function Straw({ top }: { top: number }) {
  const curve = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>()
    const a = new THREE.Vector3(0.5, top - 0.1, 0)
    const b = new THREE.Vector3(0.5, top + 0.68, 0)
    const elbow = new THREE.Vector3(0.5, top + 0.82, 0)
    const c = new THREE.Vector3(0.62, top + 0.91, 0)
    const d = new THREE.Vector3(1.05, top + 1.2, 0)
    path.add(new THREE.LineCurve3(a, b))
    path.add(new THREE.QuadraticBezierCurve3(b, elbow, c))
    path.add(new THREE.LineCurve3(c, d))
    return path
  }, [top])
  return (
    <mesh castShadow>
      <tubeGeometry args={[curve, 80, 0.045, 16]} />
      <meshPhysicalMaterial color="#d3d7e2" roughness={0.18} clearcoat={1} />
    </mesh>
  )
}

function Carton({ design, photo, material }: Pick<Props, 'design' | 'photo' | 'material'>) {
  const t = useArtwork(design, photo, material)
  const { surface, blank } = findMaterial(material)
  const bands = useMemo(holoBands, [])
  const finish = material === 'holo' ? { ...surface, iridescenceThicknessMap: bands } : surface
  useEffect(() => () => bands.dispose(), [bands])
  // Slightly rounded edges give the light something to run along.
  const body = useMemo(() => new RoundedBoxGeometry(2, 3.4, 1.2, 4, 0.04), [])
  // The folded "ear" that sits on each side of a brick carton.
  const ear = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.56, 0)
    s.lineTo(0.56, 0)
    s.lineTo(0, -0.55)
    s.closePath()
    return s
  }, [])
  useEffect(() => () => body.dispose(), [body])

  return (
    <group position={[0, -0.4, 0]}>
      <mesh geometry={body} castShadow>
        {/* Box face order: +x, -x, +y, -y, +z, -z */}
        {/* Keyed by material: switching one must not leave the last one's settings behind. */}
        {[t.side, t.side, t.top, null, t.front, t.back].map((map, i) => (
          <meshPhysicalMaterial key={`${material}-${i}`} attach={`material-${i}`} map={map} color={map ? '#ffffff' : (blank ?? '#dfe2ea')} {...finish} />
        ))}
      </mesh>
      {[-1, 1].map((dir) => (
        <mesh key={dir} position={[dir * 1.004, 1.66, 0]} rotation={[0, (dir * Math.PI) / 2, 0]}>
          <shapeGeometry args={[ear]} />
          <meshPhysicalMaterial key={material} color={blank ?? '#eceef4'} {...finish} />
        </mesh>
      ))}
      <mesh position={[0, 1.72, 0]} castShadow>
        <boxGeometry args={[1.96, 0.05, 0.12]} />
        <meshPhysicalMaterial key={material} color={blank ?? '#e4e6ee'} {...finish} />
      </mesh>
      <Straw top={1.7} />
    </group>
  )
}

const FLOOR = -2.12

/**
 * Product-photo lighting. A movable key light does the modelling and casts the shadow,
 * softboxes in a locally rendered environment give the fill and the gloss.
 */
function Studio({ light, shiny }: { light: Light; shiny: boolean }) {
  const a = light.angle * 1.2
  return (
    <>
      <hemisphereLight args={['#ffffff', '#c6cad6', 1.6]} />
      <directionalLight
        position={[Math.sin(a) * 6, 5, Math.cos(a) * 6]}
        intensity={1.5 * light.power}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={8}
        shadow-bias={-0.0004}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      {/* A near lamp whose falloff draws a soft gradient across the flat faces. */}
      <pointLight position={[Math.sin(a) * 2.4 - 0.6, 1.9, 2.6]} intensity={3.2 * light.power} decay={2} />
      {/* Rim light from behind to separate the edges from the backdrop. */}
      <directionalLight position={[4, 2.5, -4]} intensity={1.2 * light.power} />
      {/* Rendered once, so it is remounted when its backdrop changes. */}
      <Environment key={shiny ? 'shiny' : 'soft'} resolution={256} environmentIntensity={0.6 * light.power}>
        {/* Metal and foil need a room to mirror, or they read as black. */}
        {shiny && <color attach="background" args={['#a7adb9']} />}
        <Lightformer form="rect" intensity={2.4} position={[-4, 2, 4]} scale={[3, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} position={[0, 5, 1]} scale={[6, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} position={[5, 1, 1]} scale={[1, 5, 1]} target={[0, 0, 0]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR - 0.012, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <shadowMaterial opacity={0.13} />
      </mesh>
      <ContactShadows position={[0, FLOOR, 0]} scale={7} blur={2.2} opacity={0.42} far={1.6} frames={1} />
    </>
  )
}

const AZIMUTH: Record<View, number> = { angle: -0.45, front: 0, side: -Math.PI / 2 }

function Rig({ view, onTurn }: Pick<Props, 'view' | 'onTurn'>) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    const a = AZIMUTH[view.name]
    const r = 10.4
    camera.position.set(Math.sin(a) * r, 1.1, Math.cos(a) * r)
    controls.current?.update()
    invalidate()
  }, [view, camera, invalidate])

  // The camera stays above the floor, so the shadow is never seen from underneath.
  return <OrbitControls ref={controls} makeDefault onStart={onTurn} enablePan={false} minDistance={7} maxDistance={15} maxPolarAngle={Math.PI * 0.6} />
}

/** The largest piece rendered at once. A whole 4K frame with anti-aliasing is more GPU memory than a phone will give. */
const TILE = 1536

function ExportBridge({ exporter }: { exporter: Props['exporter'] }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    exporter.current = async (width, height) => {
      const size = gl.getSize(new THREE.Vector2())
      const ratio = gl.getPixelRatio()
      const out = document.createElement('canvas')
      out.width = width
      out.height = height
      const ctx = out.getContext('2d')
      if (!ctx) return null

      // Render the picture tile by tile, each through its own window of the same camera, and stitch.
      const cols = Math.ceil(width / TILE)
      const rows = Math.ceil(height / TILE)
      const tileW = Math.ceil(width / cols)
      const tileH = Math.ceil(height / rows)
      const lens = camera as THREE.PerspectiveCamera
      const aspect = lens.aspect
      try {
        // The preview is rounded to whole screen pixels; the export keeps the chosen ratio exactly.
        lens.aspect = width / height
        gl.setPixelRatio(1)
        gl.setSize(tileW, tileH, false)
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            lens.setViewOffset(width, height, col * tileW, row * tileH, tileW, tileH)
            gl.render(scene, lens)
            // Copy in the same task as the render, before the buffer is cleared.
            ctx.drawImage(gl.domElement, col * tileW, row * tileH)
          }
        }
      } finally {
        lens.aspect = aspect
        lens.clearViewOffset()
        gl.setPixelRatio(ratio)
        gl.setSize(size.x, size.y, false)
        gl.render(scene, lens)
      }
      return new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'))
    }
    return () => {
      exporter.current = null
    }
  }, [gl, scene, camera, exporter])
  return null
}

export default function Scene({ design, photo, light, background, material, view, exporter, onTurn }: Props) {
  return (
    <Canvas flat shadows="percentage" dpr={[1, 2]} frameloop="demand" camera={{ fov: 30, position: [-4.5, 1.1, 9.4] }}>
      {background && <color attach="background" args={[background]} />}
      <Studio light={light} shiny={material === 'holo'} />
      <Carton design={design} photo={photo} material={material} />
      <Rig view={view} onTurn={onTurn} />
      <ExportBridge exporter={exporter} />
    </Canvas>
  )
}
