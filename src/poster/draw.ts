import { findStyle, styleFont, STYLES, type Design, type Photo, type TextStyle } from './types'

type Ctx = CanvasRenderingContext2D

/** Face sizes in layout units; canvases are rendered at RES times this for sharp exports. */
export const RES = 1.35
export const FRONT = { w: 1000, h: 1700 }
export const SIDE = { w: 600, h: 1700 }
export const TOP = { w: 1000, h: 600 }

const sans = (weight: number, px: number) => `${weight} ${px}px "Inter", sans-serif`

export function makeCanvas({ w, h }: { w: number; h: number }) {
  const c = document.createElement('canvas')
  c.width = Math.round(w * RES)
  c.height = Math.round(h * RES)
  return c
}

function begin(c: HTMLCanvasElement, size: { w: number; h: number }) {
  const ctx = c.getContext('2d')!
  ctx.setTransform(RES, 0, 0, RES, 0, 0)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size.w, size.h)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  return ctx
}

/** Draws centred multi-line text, shrinking it until the widest line fits. */
function fitText(
  ctx: Ctx,
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  px: number,
  font: (px: number) => string,
  leading = 1.08,
) {
  const lines = text.split('\n')
  let size = px
  ctx.font = font(size)
  const widest = () => Math.max(...lines.map((l) => ctx.measureText(l).width))
  while (size > 12 && (widest() > maxW || lines.length * size * leading > maxH)) {
    size -= 2
    ctx.font = font(size)
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * size * leading))
}

/** The main words, in the chosen lettering style. Also used to draw the style previews. */
export function drawSlogan(
  ctx: Ctx,
  d: Design,
  style: TextStyle,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  px: number,
) {
  const lines = d.slogan.split('\n')
  const leading = style.leading ?? 1
  const resolve = (c: string) => (c === 'ink' ? d.ink : c === 'accent' ? d.accent : c)
  // Highlight boxes need room around the letters.
  const room = style.effect === 'marker' ? 0.9 : 1
  let size = px
  ctx.font = styleFont(style, size)
  const widest = () => Math.max(...lines.map((l) => ctx.measureText(l).width))
  // Line spacing follows the size the letters are really drawn at.
  const spacing = (style.scale ?? 1) * leading * 1.1
  while (size > 12 && (widest() > maxW * room || lines.length * size * spacing > maxH)) {
    size -= 2
    ctx.font = styleFont(style, size)
  }
  const em = size * (style.scale ?? 1)
  const step = size * spacing
  const color = resolve(style.color)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(style.tilt ?? 0)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((line, i) => {
    const y = (i - (lines.length - 1) / 2) * step
    const width = ctx.measureText(line).width
    if (style.effect === 'marker' && line.trim()) {
      ctx.fillStyle = resolve(style.extra ?? 'accent')
      ctx.beginPath()
      ctx.roundRect(-width / 2 - em * 0.2, y - em * 0.62, width + em * 0.4, em * 1.22, em * 0.18)
      ctx.fill()
    }
    if (style.effect === 'shadow') {
      ctx.fillStyle = resolve(style.extra ?? 'ink')
      ctx.fillText(line, em * 0.07, y + em * 0.07)
    }
    if (style.effect === 'outline') {
      ctx.strokeStyle = color
      ctx.lineWidth = em * 0.12
      ctx.lineJoin = 'round'
      ctx.strokeText(line, 0, y)
    }
    ctx.fillStyle = style.effect === 'outline' ? '#ffffff' : color
    ctx.fillText(line, 0, y)
    if (style.effect === 'underline' && i === lines.length - 1) {
      ctx.fillStyle = d.accent
      ctx.fillRect(-width / 2, y + em * 0.72, width, em * 0.1)
    }
  })
  ctx.restore()
}

function brandBadge(ctx: Ctx, d: Design, cx: number, cy: number, s = 1) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(s, s)
  ctx.fillStyle = d.ink
  ctx.beginPath()
  ctx.ellipse(0, 0, 175, 92, 0, 0, Math.PI * 2)
  for (const [x, y] of [[-95, -45], [95, -45], [-95, 45], [95, 45]]) {
    ctx.moveTo(x + 80, y) // start a new sub-path, otherwise the lobes join with slivers
    ctx.ellipse(x, y, 80, 55, 0, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.ellipse(0, 0, 158, 78, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  fitText(ctx, d.brand, 0, 4, 250, 90, 70, (px) => sans(800, px))
  ctx.restore()
}

function caBadge(ctx: Ctx, d: Design, cx: number, cy: number, r: number) {
  if (!d.badge.trim()) return
  ctx.fillStyle = '#c3cae3'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  fitText(ctx, d.badge, cx, cy + r * 0.04, r * 1.6, r * 1.2, r * 0.95, (px) => sans(800, px))
}

const AREA = { x: 30, y: 320, w: 600, h: 1100 }

function placeholder(ctx: Ctx, d: Design) {
  const { x, y, w, h } = AREA
  ctx.save()
  ctx.fillStyle = '#f1f3f9'
  ctx.strokeStyle = '#b9c0dc'
  ctx.lineWidth = 5
  ctx.setLineDash([22, 18])
  ctx.beginPath()
  ctx.roundRect(x + 30, y + 30, w - 90, h - 60, 40)
  ctx.fill()
  ctx.stroke()
  const cx = x + w / 2 - 15
  const cy = y + h / 2
  ctx.fillStyle = d.ink
  ctx.globalAlpha = 0.45
  ctx.beginPath()
  ctx.arc(cx, cy - 120, 80, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(cx, cy + 110, 150, 125, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  fitText(ctx, 'Таны зураг\nэнд орно', cx, cy + 210, w - 160, 160, 52, (px) => sans(600, px), 1.3)
  ctx.restore()
}

/** A cut-out person stands on the nutrition band, like artwork printed on the pack. */
function drawCutout(ctx: Ctx, cutout: HTMLCanvasElement, p: Photo) {
  const { x, y, w, h } = AREA
  const scale = Math.min(w / cutout.width, h / cutout.height) * p.zoom
  const iw = cutout.width * scale
  const ih = cutout.height * scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, FRONT.w, 1420) // never spill onto the nutrition text
  ctx.clip()
  ctx.drawImage(cutout, x + (w - iw) / 2 + p.x * w, y + h - ih + p.y * h, iw, ih)
  ctx.restore()
}

function drawPhoto(ctx: Ctx, d: Design, p: Photo) {
  if (!p.img) return placeholder(ctx, d)
  if (p.removeBg && p.cutout) return drawCutout(ctx, p.cutout, p)
  const { x, y, w, h } = AREA
  const layer = makeCanvas({ w, h })
  const l = layer.getContext('2d')!
  l.scale(RES, RES)

  const scale = Math.max(w / p.img.naturalWidth, h / p.img.naturalHeight) * p.zoom
  const iw = p.img.naturalWidth * scale
  const ih = p.img.naturalHeight * scale

  l.save()
  l.beginPath()
  if (p.shape === 'arch') l.roundRect(20, 0, w - 40, h, [(w - 40) / 2, (w - 40) / 2, 24, 24])
  else if (p.shape === 'circle') l.arc(w / 2, h / 2, w / 2 - 10, 0, Math.PI * 2)
  else l.rect(0, 0, w, h)
  l.clip()
  l.drawImage(p.img, (w - iw) / 2 + p.x * w, (h - ih) / 2 + p.y * h, iw, ih)
  l.restore()

  if (p.shape === 'soft') {
    // Fade all four edges so an ordinary photo melts into the white carton.
    l.globalCompositeOperation = 'destination-in'
    for (const [gx, gy] of [[w, 0], [0, h]] as const) {
      const g = l.createLinearGradient(0, 0, gx, gy)
      g.addColorStop(0, 'rgba(0,0,0,0)')
      g.addColorStop(0.14, '#000')
      g.addColorStop(0.86, '#000')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      l.fillStyle = g
      l.fillRect(0, 0, w, h)
    }
  }
  ctx.drawImage(layer, x, y, w, h)
}

const NUTRITION = [
  ['Илчлэг', '100ккал'],
  ['Нүүрс ус', '10.2гр'],
  ['Уураг', '2.8гр'],
  ['Тослог', '2.0гр'],
  ['Кальци', '268мг'],
]

export function drawFront(c: HTMLCanvasElement, d: Design, p: Photo) {
  const ctx = begin(c, FRONT)
  drawPhoto(ctx, d, p)
  brandBadge(ctx, d, 250, 175)
  caBadge(ctx, d, 835, 195, 105)

  drawSlogan(ctx, d, findStyle(d.style), 765, 730, 430, 420, 156)
  ctx.fillStyle = d.accent
  fitText(ctx, d.subtitle, 765, 1100, 440, 240, 66, (px) => sans(800, px), 1.2)

  ctx.fillStyle = d.ink
  ctx.font = sans(600, 34)
  ctx.fillText('Тэжээллэг чанар 100мл сүү тутамд', 390, 1455)
  ctx.fillRect(0, 1495, FRONT.w, 205)
  NUTRITION.forEach(([label, value], i) => {
    const x = 20 + i * 143
    ctx.fillStyle = '#2f6fc4'
    ctx.beginPath()
    ctx.roundRect(x, 1515, 132, 155, 36)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.roundRect(x + 6, 1585, 120, 78, 30)
    ctx.fill()
    fitText(ctx, label, x + 66, 1550, 118, 50, 28, (px) => sans(600, px))
    ctx.fillStyle = d.ink
    fitText(ctx, value, x + 66, 1626, 106, 50, 30, (px) => sans(800, px))
  })
  ctx.fillStyle = '#ffffff'
  fitText(ctx, d.volume, 862, 1597, 245, 120, 92, (px) => sans(800, px))
}

export function drawSide(c: HTMLCanvasElement, d: Design) {
  const ctx = begin(c, SIDE)
  ctx.fillStyle = d.ink
  fitText(ctx, d.sideTitle, 300, 420, 500, 420, 165, (px) => sans(800, px), 1.1)
  caBadge(ctx, d, 300, 840, 170)
  ctx.fillStyle = '#333a55'
  fitText(
    ctx,
    'Үйлдвэрлэгч: ' + d.brand + '\nУлаанбаатар хот\nМонгол улс\nХөргүүрт хадгална уу',
    300,
    1200,
    500,
    230,
    36,
    (px) => sans(400, px),
    1.5,
  )
  ctx.fillStyle = d.ink
  fitText(ctx, 'МОНГОЛД ҮЙЛДВЭРЛЭВ', 300, 1540, 520, 80, 44, (px) => sans(800, px))
}

export function drawBack(c: HTMLCanvasElement, d: Design) {
  const ctx = begin(c, FRONT)
  brandBadge(ctx, d, 500, 280, 1.4)
  drawSlogan(ctx, d, findStyle(d.style), 500, 800, 820, 500, 200)
  ctx.fillStyle = d.accent
  fitText(ctx, d.subtitle, 500, 1240, 820, 260, 80, (px) => sans(800, px), 1.2)
  ctx.fillStyle = d.ink
  ctx.fillRect(0, 1495, FRONT.w, 205)
  ctx.fillStyle = '#ffffff'
  fitText(ctx, d.volume, 500, 1597, 600, 120, 100, (px) => sans(800, px))
}

export function drawTop(c: HTMLCanvasElement, d: Design) {
  const ctx = begin(c, TOP)
  ctx.fillStyle = d.ink
  ctx.fillRect(0, 225, TOP.w, 150)
  ctx.strokeStyle = '#d5d8e4'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(160, 300)
  ctx.lineTo(0, 600)
  ctx.moveTo(1000, 0)
  ctx.lineTo(840, 300)
  ctx.lineTo(1000, 600)
  ctx.stroke()
}

export async function loadFonts(d: Design) {
  const sample = Object.values(d).join(' ') + 'Таны зураг энд орно Илчлэг Нүүрс ус Үйлдвэрлэгч МОНГОЛД ө ү Ө Ү'
  await Promise.all(
    [sans(400, 40), sans(600, 40), sans(800, 40), styleFont(findStyle(d.style), 40)].map((f) =>
      document.fonts.load(f, sample),
    ),
  )
}

/** Loads every lettering face, so the previews are drawn in their real fonts. */
export async function loadStyleFonts(text: string) {
  await Promise.all(STYLES.map((s) => document.fonts.load(styleFont(s, 40), text + 'өү')))
}
