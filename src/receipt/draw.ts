import { outputSize } from '../ratio'
import type { Receipt } from './data'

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
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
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
    const names = name.trim() ? wrap(ctx, name, inner - valueWidth - 34) : []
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

export interface Look {
  gift: boolean
  paper: string
  background: string | null
  date: string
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
  ctx.textBaseline = 'alphabetic'
  paint.forEach((p) => p())
}
