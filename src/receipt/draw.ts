import { outputSize } from '../ratio'
import type { Receipt, TextureId } from './data'

export const WIDTH = 1080
const PAPER = 780
const PAD = 58
const MARGIN = 90
const TOOTH = 26
const INK = '#1f1e1c'
const FAINT = '#77736b'

const font = (weight: 400 | 700, size: number) => `${weight} ${size}px "JetBrains Mono", ui-monospace, monospace`

export const loadReceiptFonts = () =>
  Promise.all([document.fonts.load(font(400, 32), 'Аөү'), document.fonts.load(font(700, 32), 'Аөү')])

/** Breaks text into lines that fit, splitting a single word only when it is wider than the line by itself. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const char of word) {
      if (ctx.measureText(line + char).width > width && line) {
        lines.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line) lines.push(line)
  return lines
}

/** A small stable number from the words, so the barcode and receipt number only change when they do. */
function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

type Paint = () => void

/** Measures everything first, because the paper is exactly as long as what is written on it. */
function layout(ctx: CanvasRenderingContext2D, receipt: Receipt, gift: boolean, date: string) {
  const left = (WIDTH - PAPER) / 2 + PAD
  const right = WIDTH - left
  const inner = right - left
  const paint: Paint[] = []
  let y = MARGIN + TOOTH + 94

  const text = (value: string, x: number, at: number, f: string, align: CanvasTextAlign, color = INK) =>
    paint.push(() => {
      ctx.font = f
      ctx.textAlign = align
      ctx.fillStyle = color
      ctx.fillText(value, x, at)
    })

  const centred = (value: string, f: string, height: number, color = INK) => {
    if (!value.trim()) return
    ctx.font = f
    for (const line of wrap(ctx, value, inner)) {
      text(line, WIDTH / 2, y, f, 'center', color)
      y += height
    }
  }

  const rule = () => {
    const at = y
    paint.push(() => {
      ctx.strokeStyle = FAINT
      ctx.lineWidth = 2.5
      ctx.setLineDash([12, 10])
      ctx.beginPath()
      ctx.moveTo(left, at)
      ctx.lineTo(right, at)
      ctx.stroke()
      ctx.setLineDash([])
    })
    y += 58
  }

  /** A name on the left and a value on the right, each wrapping inside its own column. */
  const pair = (name: string, value: string, f: string, height: number) => {
    ctx.font = f
    // A short name such as "НИЙТ" leaves its spare room to the value.
    const room = Math.max(inner * 0.46, inner - ctx.measureText(name).width - 34)
    const valueWidth = Math.min(ctx.measureText(value).width, room)
    const values = value.trim() ? wrap(ctx, value, room) : []
    // Numbers keep a column of their own; a name that reaches it carries on underneath.
    const names = name.trim() ? wrap(ctx, name, inner - Math.max(valueWidth, 130) - 56) : []
    names.forEach((line, i) => text(line, left, y + i * height, f, 'left'))
    values.forEach((line, i) => text(line, right, y + i * height, f, 'right'))
    y += Math.max(names.length, values.length) * height
  }

  ctx.font = font(700, 54)
  centred(receipt.title.toUpperCase(), font(700, 54), 66)
  y += 4
  const number = String(hash(JSON.stringify(receipt)) % 10000).padStart(4, '0')
  centred(`${date}  №${number}`, font(400, 26), 36, FAINT)
  y += 14
  rule()

  const people = gift
    ? ([
        ['Хэнд:', receipt.to],
        ['Хэнээс:', receipt.from],
      ] as const)
    : ([['Эзэн:', receipt.from]] as const)
  const named = people.filter(([, value]) => value.trim())
  for (const [label, value] of named) {
    pair(label, value, font(400, 32), 44)
    y += 6
  }
  if (named.length) {
    y += 6
    rule()
  }

  const rows = receipt.items.filter((i) => i.name.trim() || i.value.trim())
  if (rows.length) {
    text('ЗҮЙЛ', left, y, font(700, 26), 'left', FAINT)
    text('ТОО', right, y, font(700, 26), 'right', FAINT)
    y += 54
    for (const row of rows) {
      pair(row.name, row.value, font(400, 32), 44)
      y += 16
    }
    y += 2
    rule()
  }

  if (receipt.total.trim()) {
    pair('НИЙТ', receipt.total, font(700, 40), 52)
    y += 12
    rule()
  }

  y += 6
  centred(receipt.footer, font(700, 30), 44)
  y += 10

  // Decoration only: bars drawn from the words, not a code anything can scan.
  const barsTop = y
  paint.push(() => {
    let seed = hash(receipt.title + receipt.footer + receipt.total) || 1
    const next = () => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647 || 1)
    ctx.fillStyle = INK
    const width = 420
    for (let x = (WIDTH - width) / 2; x < (WIDTH + width) / 2; ) {
      const bar = 3 + (next() % 3) * 3
      ctx.fillRect(x, barsTop, bar, 84)
      x += bar + 4 + (next() % 2) * 4
    }
  })
  y += 122
  centred('дурсгалын баримт · baysaass.tools', font(400, 23), 32, FAINT)
  y += 36

  const bottom = y + TOOTH
  return { paint, bottom, height: bottom + MARGIN }
}

/** The paper: torn zigzag edges top and bottom. */
function paperPath(ctx: CanvasRenderingContext2D, top: number, bottom: number) {
  const left = (WIDTH - PAPER) / 2
  const teeth = 30
  const step = PAPER / teeth
  ctx.beginPath()
  ctx.moveTo(left, top + TOOTH)
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(left + (i + 0.5) * step, top)
    ctx.lineTo(left + (i + 1) * step, top + TOOTH)
  }
  ctx.lineTo(left + PAPER, bottom - TOOTH)
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(left + (i - 0.5) * step, bottom)
    ctx.lineTo(left + (i - 1) * step, bottom - TOOTH)
  }
  ctx.closePath()
}

/** Repeatable randomness, so the paper does not shimmer while someone is typing. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

const tiles = new Map<string, HTMLCanvasElement>()

/** A square of noise, made once: each dot is `dot` pixels wide and coloured by `paint`. */
function tile(name: string, dot: number, seed: number, paint: (random: () => number) => string) {
  let c = tiles.get(name)
  if (!c) {
    c = document.createElement('canvas')
    c.width = c.height = 300
    const ctx = c.getContext('2d')!
    const random = seeded(seed)
    for (let y = 0; y < 300; y += dot) {
      for (let x = 0; x < 300; x += dot) {
        ctx.fillStyle = paint(random)
        ctx.fillRect(x, y, dot, dot)
      }
    }
    tiles.set(name, c)
  }
  return c
}

/** A sheet that was balled up and flattened again: facets catching the light differently. */
function crumple(ctx: CanvasRenderingContext2D, bottom: number) {
  const random = seeded(41)
  const left = (WIDTH - PAPER) / 2
  const cell = 156
  const cols = Math.ceil(PAPER / cell) + 1
  const rows = Math.ceil((bottom - MARGIN) / cell) + 1
  const points = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: cols + 1 }, (_, x) => ({
      x: left + (x - 0.5) * cell + (random() - 0.5) * cell * 0.85,
      y: MARGIN + (y - 0.5) * cell + (random() - 0.5) * cell * 0.85,
    })),
  )
  const facet = (a: { x: number; y: number }, b: typeof a, c: typeof a) => {
    const dark = random() > 0.45
    const g = ctx.createLinearGradient(a.x, a.y, (b.x + c.x) / 2, (b.y + c.y) / 2)
    g.addColorStop(0, dark ? `rgba(80, 72, 58, ${0.07 + random() * 0.13})` : `rgba(255, 255, 255, ${0.35 + random() * 0.5})`)
    g.addColorStop(1, dark ? 'rgba(80, 72, 58, 0.01)' : 'rgba(255, 255, 255, 0)')
    ctx.globalCompositeOperation = dark ? 'multiply' : 'source-over'
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(c.x, c.y)
    ctx.closePath()
    ctx.fill()
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const [a, b, c, d] = [points[y][x], points[y][x + 1], points[y + 1][x + 1], points[y + 1][x]]
      if (random() > 0.5) {
        facet(a, b, c)
        facet(c, d, a)
      } else {
        facet(b, c, d)
        facet(d, a, b)
      }
    }
  }
}

/** Yellowing, foxing and the ring a cup left behind. */
function age(ctx: CanvasRenderingContext2D, bottom: number) {
  const random = seeded(53)
  const left = (WIDTH - PAPER) / 2
  const tall = bottom - MARGIN
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = 'rgb(246, 232, 200)'
  ctx.fillRect(left, MARGIN, PAPER, tall)
  const blot = (x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(150, 100, 40, ${a})`)
    g.addColorStop(1, 'rgba(150, 100, 40, 0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Browned edges.
  for (let y = MARGIN; y < bottom; y += 70) {
    blot(left, y + random() * 50, 70 + random() * 60, 0.22)
    blot(left + PAPER, y + random() * 50, 70 + random() * 60, 0.22)
  }
  for (let i = 0; i < Math.round(tall / 14); i++) blot(left + random() * PAPER, MARGIN + random() * tall, 3 + random() * 9, 0.4)
  const ring = { x: left + PAPER * 0.76, y: MARGIN + tall * 0.2 }
  blot(ring.x, ring.y, 120, 0.1)
  ctx.strokeStyle = 'rgba(140, 88, 36, 0.2)'
  for (const [width, radius] of [[9, 92], [3, 101]]) {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(ring.x, ring.y, radius, 0.4, Math.PI * 1.85)
    ctx.stroke()
  }
}

/** Pulp, fibres, creases and curl, all inside the torn outline. */
function texture(ctx: CanvasRenderingContext2D, bottom: number, kind: TextureId) {
  if (kind === 'smooth') return
  const left = (WIDTH - PAPER) / 2
  const tall = bottom - MARGIN
  const random = seeded(29)
  ctx.save()
  paperPath(ctx, MARGIN, bottom)
  ctx.clip()
  ctx.globalCompositeOperation = 'multiply'

  // Grain.
  const grain = tile('grain', 2, 5, (r) => {
    const v = Math.round(255 - r() * r() * 28)
    return `rgb(${v}, ${v}, ${v - 2})`
  })
  const pattern = ctx.createPattern(grain, 'repeat')!
  pattern.setTransform(new DOMMatrix().scale(0.7))
  ctx.fillStyle = pattern
  ctx.fillRect(left, MARGIN, PAPER, tall)

  // Uneven pulp: broad, very faint clouds.
  for (let i = 0; i < Math.round(tall / 22); i++) {
    const x = left + random() * PAPER
    const y = MARGIN + random() * tall
    const r = 30 + random() * 110
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r)
    cloud.addColorStop(0, 'rgba(120, 105, 80, 0.045)')
    cloud.addColorStop(1, 'rgba(120, 105, 80, 0)')
    ctx.fillStyle = cloud
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Fibres.
  ctx.lineCap = 'round'
  for (let i = 0; i < Math.round(tall * 0.7); i++) {
    const x = left + random() * PAPER
    const y = MARGIN + random() * tall
    const angle = random() * Math.PI
    const length = 6 + random() * 16
    const bend = (random() - 0.5) * 8
    ctx.strokeStyle = `rgba(110, 92, 66, ${0.07 + random() * 0.13})`
    ctx.lineWidth = 0.8 + random() * 1.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (Math.cos(angle) * length) / 2 + bend, y + (Math.sin(angle) * length) / 2 - bend, x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    ctx.stroke()
  }

  // Creases: a shadow on one side of the fold and the light catching the other.
  const crease = (y: number, slope: number) => {
    ctx.save()
    ctx.translate(WIDTH / 2, y)
    ctx.rotate(slope)
    const g = ctx.createLinearGradient(0, -34, 0, 34)
    g.addColorStop(0, 'rgba(90, 80, 60, 0)')
    g.addColorStop(0.49, 'rgba(90, 80, 60, 0.085)')
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0)')
    g.addColorStop(1, 'rgba(90, 80, 60, 0)')
    ctx.fillStyle = g
    ctx.fillRect(-PAPER, -34, PAPER * 2, 68)
    ctx.globalCompositeOperation = 'source-over'
    const shine = ctx.createLinearGradient(0, 0, 0, 22)
    shine.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
    shine.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = shine
    ctx.fillRect(-PAPER, 0, PAPER * 2, 22)
    ctx.restore()
  }
  if (kind === 'folded') {
    crease(MARGIN + tall * 0.3, -0.018)
    crease(MARGIN + tall * 0.68, 0.024)
  }
  if (kind === 'crumpled') crumple(ctx, bottom)
  if (kind === 'aged') age(ctx, bottom)
  ctx.globalCompositeOperation = 'multiply'

  // The long edges curl away from the light.
  const curl = ctx.createLinearGradient(left, 0, left + PAPER, 0)
  curl.addColorStop(0, 'rgba(90, 80, 60, 0.11)')
  curl.addColorStop(0.09, 'rgba(90, 80, 60, 0)')
  curl.addColorStop(0.9, 'rgba(90, 80, 60, 0)')
  curl.addColorStop(1, 'rgba(90, 80, 60, 0.13)')
  ctx.fillStyle = curl
  ctx.fillRect(left, MARGIN, PAPER, tall)
  ctx.restore()
}

/** Thermal print never lands evenly: flecks of bare paper show through the lettering. */
function fleck(ctx: CanvasRenderingContext2D, bottom: number) {
  const flecks = tile('flecks', 2, 17, (r) => (r() > 0.93 ? `rgba(255, 253, 246, ${0.15 + r() * 0.3})` : 'transparent'))
  ctx.save()
  paperPath(ctx, MARGIN, bottom)
  ctx.clip()
  const pattern = ctx.createPattern(flecks, 'repeat')!
  pattern.setTransform(new DOMMatrix().scale(0.7))
  ctx.fillStyle = pattern
  ctx.fillRect((WIDTH - PAPER) / 2, MARGIN, PAPER, bottom - MARGIN)
  ctx.restore()
}

export interface Look {
  gift: boolean
  paper: string
  background: string | null
  date: string
  texture: TextureId
  /** Width over height of the picture; null makes it as long as the receipt. */
  ratio: number | null
}

/** `short` is the picture's shorter side in pixels, or its width when the length follows the receipt. */
export function drawReceipt(canvas: HTMLCanvasElement, receipt: Receipt, look: Look, short: number) {
  const ctx = canvas.getContext('2d')!
  const { paint, bottom, height } = layout(ctx, receipt, look.gift, look.date)
  // With a fixed ratio the receipt sits in the middle of a frame just large enough to hold it.
  const frameW = look.ratio ? Math.max(WIDTH, height * look.ratio) : WIDTH
  const frameH = look.ratio ? frameW / look.ratio : height
  const [outW, outH] = look.ratio ? outputSize(look.ratio, short) : [short, Math.round((height * short) / WIDTH)]
  const scale = outW / frameW
  // Setting the size wipes the canvas and its settings, so it comes after measuring and before painting.
  canvas.width = outW
  canvas.height = outH
  ctx.scale(scale, scale)
  if (look.background) {
    ctx.fillStyle = look.background
    ctx.fillRect(0, 0, frameW, frameH)
  }
  ctx.translate((frameW - WIDTH) / 2, (frameH - height) / 2)
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.18)'
  ctx.shadowBlur = 44 * scale
  ctx.shadowOffsetY = 18 * scale
  ctx.fillStyle = look.paper
  paperPath(ctx, MARGIN, bottom)
  ctx.fill()
  ctx.restore()
  texture(ctx, bottom, look.texture)
  ctx.textBaseline = 'alphabetic'
  paint.forEach((p) => p())
  if (look.texture !== 'smooth') fleck(ctx, bottom)
}

/** A small cut from the sheet, to choose a texture by. */
export function drawSwatch(canvas: HTMLCanvasElement, kind: TextureId, paper: string) {
  const size = 300
  canvas.width = canvas.height = 120
  const ctx = canvas.getContext('2d')!
  ctx.scale(120 / size, 120 / size)
  // The window sits over the first fold and the cup ring, so each choice shows what sets it apart.
  ctx.translate(-((WIDTH - PAPER) / 2 + PAPER - size), -(MARGIN + 60))
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, WIDTH, MARGIN + 800)
  texture(ctx, MARGIN + 800, kind)
}
