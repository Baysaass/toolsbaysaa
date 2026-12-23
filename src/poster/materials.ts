import * as THREE from 'three'

export type MaterialId = 'paper' | 'matte' | 'gloss' | 'holo'

export interface CartonMaterial {
  id: MaterialId
  label: string
  /** CSS background of the round button that picks it. */
  swatch: string
  surface: THREE.MeshPhysicalMaterialParameters
  /** Colour of the unprinted board, for materials that are not white. */
  blank?: string
  /** What the board itself does to the print: fibres, foil, sheen. Lighting alone is too faint on flat faces. */
  print?: (face: HTMLCanvasElement) => void
}

export const MATERIALS: CartonMaterial[] = [
  {
    // Coated carton board: mostly matte, with a thin glossy layer that catches the softboxes.
    id: 'paper',
    label: 'Цаас',
    swatch: 'linear-gradient(135deg, #ffffff, #dfe2ea)',
    surface: { roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.22 },
  },
  { id: 'matte', label: 'Матт', swatch: '#e2ddd3', surface: { roughness: 0.95 }, blank: '#ece7dd', print: printMatte },
  {
    id: 'gloss',
    label: 'Гялгар',
    swatch: 'linear-gradient(135deg, #b9bfcc 20%, #ffffff 45%, #aeb4c4 75%)',
    surface: { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7 },
    print: printSheen,
  },
  {
    id: 'holo',
    label: 'Голограф',
    swatch: 'conic-gradient(#ffd3ec, #fff1bd, #d0ffe6, #cdeaff, #e4d6ff, #ffd3ec)',
    surface: {
      metalness: 0.15,
      roughness: 0.2,
      clearcoat: 1,
      iridescence: 0.35,
      iridescenceIOR: 1.9,
      iridescenceThicknessRange: [120, 780],
      envMapIntensity: 1.2,
    },
    blank: '#e6e4f0',
    print: printRainbow,
  },
]

export const findMaterial = (id: MaterialId) => MATERIALS.find((m) => m.id === id)!

/** Slanted bands that vary the film thickness, so the rainbow runs across flat faces too. */
export function holoBands() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 256, 256)
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? '#ffffff' : '#000000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

/** Runs a drawing over a whole face in raw pixels. */
function over(c: HTMLCanvasElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const ctx = c.getContext('2d')!
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  draw(ctx, c.width, c.height)
  ctx.restore()
}

/** A diagonal wash of colour stops, evenly spaced from one corner to the other. */
function wash(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], mode: GlobalCompositeOperation) {
  // Square to the diagonal, so the bands keep the same slant on narrow and wide faces.
  const reach = (w + h) / 2
  const g = ctx.createLinearGradient(0, 0, reach, reach)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  ctx.globalCompositeOperation = mode
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/** Uncoated stock: warmer, with softened blacks and a fine tooth. */
function printMatte(c: HTMLCanvasElement) {
  let seed = 3
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  over(c, (ctx, w, h) => {
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = '#f0ebe1'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'screen'
    ctx.fillStyle = '#1c1a17'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = 'rgba(120, 108, 90, 0.16)'
    for (let i = 0; i < (w * h) / 90; i++) ctx.fillRect(random() * w, random() * h, 2, 2)
  })
}

/** Holographic foil. */
function printRainbow(c: HTMLCanvasElement) {
  const colors = ['#ff9fd6', '#ffe58a', '#9dffc9', '#8fd0ff', '#c9a6ff']
  over(c, (ctx, w, h) => {
    // Only a tint of the colours, so the print and any face on it stay true.
    ctx.globalAlpha = 0.38
    wash(ctx, w, h, [...colors, ...colors, '#ff9fd6'], 'multiply')
    ctx.globalAlpha = 1
    wash(ctx, w, h, ['transparent', 'rgba(255,255,255,0.55)', 'transparent', 'transparent', 'rgba(255,255,255,0.45)', 'transparent'], 'screen')
  })
}

/** Glossy lamination: two hard reflections across a slightly deeper white. */
function printSheen(c: HTMLCanvasElement) {
  over(c, (ctx, w, h) => {
    wash(ctx, w, h, ['#e3e7f0', '#ffffff', '#dde2ec', '#ffffff', '#e0e4ee'], 'multiply')
    const clear = 'rgba(255,255,255,0)'
    const bright = 'rgba(255,255,255,0.5)'
    wash(ctx, w, h, [clear, clear, bright, clear, clear, clear, bright, bright, clear, clear], 'source-over')
  })
}
