import { wrap } from '../receipt/draw'
import type { Certificate } from './data'
import { findDesign, type Design, type DesignId } from './designs'

export type Orientation = 'landscape' | 'portrait'

/** A4 at 150 dots per inch; print size is exactly twice this. */
export const pageSize = (orientation: Orientation) => (orientation === 'landscape' ? { w: 1754, h: 1240 } : { w: 1240, h: 1754 })

export interface Look {
  design: DesignId
  orientation: Orientation
  logo: HTMLImageElement | null
  medal: boolean
}

export const loadCertificateFonts = () =>
  Promise.all(
    [
      '500 40px "Cormorant Garamond"',
      '700 40px "Cormorant Garamond"',
      'italic 600 40px "Cormorant Garamond"',
      '400 40px "Yeseva One"',
      '800 40px "Shantell Sans"',
      '400 40px Pangolin',
    ].map((face) => document.fonts.load(face, 'Аөү Aa 0№«»')),
  )

/** The largest size, no bigger than asked, at which one line fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, width: number) {
  ctx.font = font(size)
  const measured = ctx.measureText(text).width
  return measured > width ? (size * width) / measured : size
}

interface Block {
  height: number
  paint: (top: number) => void
}

/** Everything between the top ornament and the signatures, at scale k. */
function blocks(ctx: CanvasRenderingContext2D, c: Certificate, d: Design, logo: Look['logo'], w: number, width: number, k: number) {
  const list: Block[] = []
  const centre = w / 2
  const line = (text: string, font: string, color: string, height: number) => {
    list.push({
      height,
      paint: (top) => {
        ctx.font = font
        ctx.textAlign = 'center'
        ctx.fillStyle = color
        ctx.fillText(text, centre, top + height * 0.76)
      },
    })
  }

  if (logo) {
    const scale = Math.min((300 * k) / logo.naturalWidth, (120 * k) / logo.naturalHeight)
    const lw = logo.naturalWidth * scale
    const lh = logo.naturalHeight * scale
    list.push({ height: lh + 16 * k, paint: (top) => ctx.drawImage(logo, centre - lw / 2, top, lw, lh) })
  }

  if (c.org.trim()) {
    const size = fit(ctx, c.org, (s) => d.textFont(700, s), 34 * k, width)
    line(c.org, d.textFont(700, size), d.soft, 46 * k)
  }

  const title = c.title.trim()
  if (title) {
    const size = fit(ctx, title, d.titleFont, 138 * k, width)
    const height = size * 1.14
    list.push({
      height,
      paint: (top) => {
        ctx.font = d.titleFont(size)
        const base = top + height * 0.82
        if (!d.letters) {
          ctx.textAlign = 'center'
          ctx.fillStyle = d.title
          ctx.fillText(title, centre, base)
          return
        }
        ctx.textAlign = 'left'
        let x = centre - ctx.measureText(title).width / 2
        Array.from(title).forEach((char, i) => {
          ctx.fillStyle = d.letters![i % d.letters!.length]
          ctx.fillText(char, x, base + (i % 2 ? -5 : 5) * k)
          x += ctx.measureText(char).width
        })
      },
    })
  }

  if (c.subtitle.trim()) {
    const text = c.subtitle.toUpperCase()
    const size = fit(ctx, text, (s) => d.textFont(700, s), 40 * k, width)
    line(text, d.textFont(700, size), d.accent, 54 * k)
  }

  if (c.salutation.trim()) line(c.salutation, d.textFont(500, 34 * k, true), d.soft, 46 * k)

  // The recipient, on a ruled line. Left empty, it becomes a dotted blank to fill in by hand.
  const name = c.name.trim()
  const suffix = c.suffix.trim()
  const nameFont = (size: number) => d.textFont(700, size, true)
  const suffixFont = d.textFont(500, 36 * k)
  ctx.font = suffixFont
  const gap = suffix ? 22 * k : 0
  const suffixWidth = suffix ? ctx.measureText(suffix).width : 0
  const nameSize = name ? fit(ctx, name, nameFont, 82 * k, width - suffixWidth - gap) : 82 * k
  ctx.font = nameFont(nameSize)
  const nameWidth = name ? ctx.measureText(name).width : Math.min(520 * k, width - suffixWidth - gap)
  list.push({
    height: 116 * k,
    paint: (top) => {
      const base = top + 82 * k
      const x = centre - (nameWidth + gap + suffixWidth) / 2
      ctx.textAlign = 'left'
      if (name) {
        ctx.font = nameFont(nameSize)
        ctx.fillStyle = d.ink
        ctx.fillText(name, x, base)
      } else {
        for (let dot = x; dot < x + nameWidth; dot += 14) {
          ctx.fillStyle = d.soft
          ctx.fillRect(dot, base - 3, 4, 4)
        }
      }
      ctx.font = suffixFont
      ctx.fillStyle = d.soft
      ctx.fillText(suffix, x + nameWidth + gap, base)
      const rule = Math.min(width, Math.max(760 * k, nameWidth + gap + suffixWidth + 80 * k))
      ctx.fillStyle = d.accent
      ctx.globalAlpha = 0.45
      ctx.fillRect(centre - rule / 2, base + 22 * k, rule, 2)
      ctx.globalAlpha = 1
    },
  })

  if (c.body.trim()) {
    const font = d.textFont(500, 37 * k)
    ctx.font = font
    const measure = Math.min(width, 1120)
    const lines = c.body.split('\n').flatMap((part) => (part.trim() ? wrap(ctx, part, measure) : ['']))
    const step = 52 * k
    list.push({
      height: lines.length * step,
      paint: (top) => {
        ctx.font = font
        ctx.textAlign = 'center'
        ctx.fillStyle = d.ink
        lines.forEach((text, i) => ctx.fillText(text, centre, top + i * step + step * 0.74))
      },
    })
  }
  return list
}

function medal(ctx: CanvasRenderingContext2D, x: number, y: number, [light, dark, ribbon]: Design['medal']) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = ribbon
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.rotate(side * -0.32)
    ctx.beginPath()
    ctx.moveTo(-24, 20)
    ctx.lineTo(24, 20)
    ctx.lineTo(24, 122)
    ctx.lineTo(0, 100)
    ctx.lineTo(-24, 122)
    ctx.fill()
    ctx.restore()
  }
  const gold = ctx.createLinearGradient(-70, -70, 70, 70)
  gold.addColorStop(0, light)
  gold.addColorStop(0.5, dark)
  gold.addColorStop(1, light)
  ctx.fillStyle = gold
  ctx.beginPath()
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    const r = i % 2 ? 66 : 74
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.fill()
  for (const [r, color] of [[55, dark], [50, gold], [36, light], [32, gold]] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Date and place on the left, the signature on the right, the medal between them. */
function footer(ctx: CanvasRenderingContext2D, c: Certificate, d: Design, showMedal: boolean, w: number, h: number) {
  const rule = h - d.inset.bottom - 74
  const column = Math.min(360, (w - d.inset.x * 2 - 190) / 2)
  const write = (text: string, x: number, y: number, weight: 500 | 700, size: number, color: string) => {
    if (!text.trim()) return
    const font = (s: number) => d.textFont(weight, s)
    ctx.font = font(fit(ctx, text, font, size, column))
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  const left = d.inset.x + column / 2
  const right = w - d.inset.x - column / 2
  ctx.fillStyle = d.soft
  for (const x of [left, right]) ctx.fillRect(x - column / 2, rule, column, 2)
  write(c.date, left, rule - 14, 500, 36, d.ink)
  write(c.place, left, rule + 40, 500, 32, d.soft)
  write(c.signer, right, rule + 40, 700, 34, d.ink)
  write(c.role, right, rule + (c.signer.trim() ? 76 : 40), 500, 32, d.soft)
  if (showMedal) medal(ctx, w / 2, rule - 28, d.medal)
}

export function drawCertificate(canvas: HTMLCanvasElement, c: Certificate, look: Look, scale: number) {
  const { w, h } = pageSize(look.orientation)
  const d = findDesign(look.design)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.save()
  d.paint(ctx, w, h)
  ctx.restore()

  const width = w - d.inset.x * 2
  const top = d.inset.top
  const room = h - d.inset.bottom - 180 - top
  // Long wording shrinks the whole text block until it clears the signatures.
  let k = 1
  let list = blocks(ctx, c, d, look.logo, w, width, k)
  const height = () => list.reduce((sum, b) => sum + b.height, 0)
  while (height() > room && k > 0.45) {
    k -= 0.04
    list = blocks(ctx, c, d, look.logo, w, width, k)
  }
  // Spare room, plentiful on the upright page, is shared between the parts.
  const spare = Math.max(0, room - height())
  const gap = Math.min(52, spare / (list.length + 1))
  let y = top + (spare - gap * (list.length - 1)) / 2
  for (const block of list) {
    block.paint(y)
    y += block.height + gap
  }
  footer(ctx, c, d, look.medal, w, h)
}

/** The ornament alone, with strokes standing in for the words, to choose a design by. */
export function drawThumb(canvas: HTMLCanvasElement, id: DesignId, orientation: Orientation) {
  const { w, h } = pageSize(orientation)
  const d = findDesign(id)
  const scale = 200 / Math.max(w, h)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.save()
  d.paint(ctx, w, h)
  ctx.restore()
  ctx.fillStyle = d.title
  ctx.fillRect(w * 0.3, h * 0.29, w * 0.4, h * 0.075)
  ctx.fillStyle = d.soft
  ctx.globalAlpha = 0.5
  for (const [y, half] of [[0.46, 0.18], [0.55, 0.27], [0.61, 0.23]]) ctx.fillRect(w * (0.5 - half), h * y, w * half * 2, h * 0.022)
}
