/** The five looks. All ornament is drawn here, so it stays sharp at print size. */
export type DesignId = 'blue' | 'red' | 'wave' | 'winter' | 'kids'

export interface Design {
  id: DesignId
  label: string
  ink: string
  soft: string
  accent: string
  title: string
  /** Letters of the title take these colours in turn. */
  letters?: string[]
  titleFont: (size: number) => string
  textFont: (weight: 500 | 700, size: number, italic?: boolean) => string
  inset: { x: number; top: number; bottom: number }
  medal: [light: string, dark: string, ribbon: string]
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
}

const serif = (weight: 500 | 700, size: number, italic = false) =>
  `${italic ? 'italic 600' : weight} ${size}px "Cormorant Garamond", Georgia, serif`
const display = (size: number) => `400 ${size}px "Yeseva One", Georgia, serif`

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

const fill = (ctx: CanvasRenderingContext2D, color: string | CanvasGradient, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

const frame = (ctx: CanvasRenderingContext2D, color: string, inset: number, width: number, w: number, h: number) => {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
}

const disc = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

/** Алхан хээ, the running key, along one straight side of the given thickness. */
function meanderRun(ctx: CanvasRenderingContext2D, length: number, thick: number) {
  const units = Math.max(1, Math.round(length / (thick * 1.25)))
  const u = length / units / 5
  const v = thick / 4
  ctx.beginPath()
  ctx.moveTo(0, thick)
  ctx.lineTo(length, thick)
  for (let i = 0; i < units; i++) {
    const x = i * u * 5
    ctx.moveTo(x + u / 2, thick)
    ctx.lineTo(x + u / 2, 0)
    ctx.lineTo(x + u * 4.5, 0)
    ctx.lineTo(x + u * 4.5, v * 3)
    ctx.lineTo(x + u * 2, v * 3)
    ctx.lineTo(x + u * 2, v * 1.6)
    ctx.lineTo(x + u * 3.2, v * 1.6)
  }
  ctx.stroke()
}

/** Өлзий: two loops across and two down, laced into one knot. */
function knot(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const long = size
  const short = size * 0.3
  for (const offset of [-size * 0.18, size * 0.18]) {
    ctx.beginPath()
    ctx.roundRect(x - long / 2, y + offset - short / 2, long, short, short / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.roundRect(x + offset - short / 2, y - long / 2, short, long, short / 2)
    ctx.stroke()
  }
}

/** A border of running keys with a knot at every corner. */
function keyBorder(ctx: CanvasRenderingContext2D, w: number, h: number, inset: number, thick: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(3, thick / 10)
  ctx.lineCap = 'square'
  const gap = thick * 0.3
  const sides: [number, number, number, number][] = [
    [inset + thick + gap, inset, 0, w - (inset + thick + gap) * 2],
    [w - inset, inset + thick + gap, Math.PI / 2, h - (inset + thick + gap) * 2],
    [w - inset - thick - gap, h - inset, Math.PI, w - (inset + thick + gap) * 2],
    [inset, h - inset - thick - gap, -Math.PI / 2, h - (inset + thick + gap) * 2],
  ]
  for (const [x, y, angle, length] of sides) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    meanderRun(ctx, length, thick)
    ctx.restore()
  }
  const c = inset + thick / 2
  for (const [x, y] of [[c, c], [w - c, c], [c, h - c], [w - c, h - c]]) knot(ctx, x, y, thick * 1.15)
  ctx.restore()
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, turn = 0) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  ctx.fill()
}

const blue: Design = {
  id: 'blue',
  label: 'Угалз',
  ink: '#1d2440',
  soft: '#5a6286',
  accent: '#1b46b5',
  title: '#1b46b5',
  titleFont: display,
  textFont: serif,
  inset: { x: 190, top: 165, bottom: 165 },
  medal: ['#f7dc8a', '#b9852a', '#1b46b5'],
  paint(ctx, w, h) {
    fill(ctx, '#fdfcf8', 0, 0, w, h)
    // A faint lattice, like the security paper of a printed certificate.
    ctx.save()
    ctx.beginPath()
    ctx.rect(130, 130, w - 260, h - 260)
    ctx.clip()
    ctx.strokeStyle = 'rgba(27, 70, 181, 0.07)'
    ctx.lineWidth = 2
    for (let x = -h; x < w + h; x += 34) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + h, h)
      ctx.moveTo(x, 0)
      ctx.lineTo(x - h, h)
      ctx.stroke()
    }
    const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * 0.55)
    glow.addColorStop(0.4, '#fdfcf8')
    glow.addColorStop(1, 'rgba(253, 252, 248, 0)')
    fill(ctx, glow, 0, 0, w, h)
    ctx.restore()
    frame(ctx, '#1b46b5', 32, 10, w, h)
    keyBorder(ctx, w, h, 56, 46, '#1b46b5')
    frame(ctx, '#1b46b5', 124, 3, w, h)
    frame(ctx, '#c79a3b', 136, 2, w, h)
  },
}

const red: Design = {
  id: 'red',
  label: 'Улаан алт',
  ink: '#4a1a10',
  soft: '#7c4a2c',
  accent: '#a3171b',
  title: '#a3171b',
  titleFont: display,
  textFont: serif,
  inset: { x: 190, top: 165, bottom: 165 },
  medal: ['#ffe39a', '#c08a1e', '#a3171b'],
  paint(ctx, w, h) {
    const paper = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
    paper.addColorStop(0, '#fff8e1')
    paper.addColorStop(0.65, '#fbe9b4')
    paper.addColorStop(1, '#e8bd58')
    fill(ctx, paper, 0, 0, w, h)
    const silk = ctx.createLinearGradient(0, 0, w, h)
    silk.addColorStop(0, '#7d0d12')
    silk.addColorStop(0.5, '#b31d22')
    silk.addColorStop(1, '#7d0d12')
    ctx.strokeStyle = silk
    ctx.lineWidth = 108
    ctx.strokeRect(54, 54, w - 108, h - 108)
    keyBorder(ctx, w, h, 33, 42, '#f2c76a')
    frame(ctx, '#c08a1e', 118, 5, w, h)
    frame(ctx, '#c08a1e', 132, 2, w, h)
    // Rays behind the heading.
    ctx.save()
    ctx.beginPath()
    ctx.rect(134, 134, w - 268, h - 268)
    ctx.clip()
    ctx.translate(w / 2, 300)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    for (let i = 0; i < 36; i += 2) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, w, (i * Math.PI) / 18, ((i + 1) * Math.PI) / 18)
      ctx.fill()
    }
    ctx.restore()
  },
}

const wave: Design = {
  id: 'wave',
  label: 'Долгио',
  ink: '#171a18',
  soft: '#565c58',
  accent: '#0d6b45',
  title: '#141414',
  titleFont: display,
  textFont: serif,
  inset: { x: 190, top: 180, bottom: 165 },
  medal: ['#f9e3a0', '#b4862c', '#0d6b45'],
  paint(ctx, w, h) {
    fill(ctx, '#ffffff', 0, 0, w, h)
    frame(ctx, '#c59a3d', 70, 4, w, h)
    const reach = Math.min(1100, w * 0.72)
    const drop = Math.min(640, h * 0.46)
    // The lower pair hugs its corner, so the date and place stay on clear paper.
    const corner = (hug: boolean) => {
      const layer = (kx: number, ky: number, from: string, to: string) => {
        const x = w - reach * kx
        const y = drop * ky
        const edge = () => {
          ctx.moveTo(x, 0)
          if (hug) {
            ctx.bezierCurveTo(x + (w - x) * 0.55, y * 0.16, x + (w - x) * 0.97, y * 0.02, w, y)
            return
          }
          ctx.bezierCurveTo(x + (w - x) * 0.38, y * 0.04, x + (w - x) * 0.42, y * 0.36, x + (w - x) * 0.7, y * 0.34)
          ctx.bezierCurveTo(x + (w - x) * 0.94, y * 0.33, x + (w - x) * 0.96, y * 0.66, w, y)
        }
        const g = ctx.createLinearGradient(x, 0, w, y)
        g.addColorStop(0, from)
        g.addColorStop(1, to)
        ctx.fillStyle = g
        ctx.beginPath()
        edge()
        ctx.lineTo(w, 0)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#e8c682'
        ctx.lineWidth = 7
        ctx.beginPath()
        edge()
        ctx.stroke()
      }
      layer(1, 1, '#0f7a4d', '#04301e')
      layer(0.74, 0.7, '#052e1d', '#11855a')
      layer(0.46, 0.44, '#12805a', '#063a26')
    }
    corner(false)
    ctx.save()
    ctx.translate(w, h)
    ctx.rotate(Math.PI)
    corner(true)
    ctx.restore()
  },
}

const winter: Design = {
  id: 'winter',
  label: 'Шинэ жил',
  ink: '#153a2b',
  soft: '#4b6b5c',
  accent: '#b01f24',
  title: '#b01f24',
  titleFont: display,
  textFont: serif,
  inset: { x: 230, top: 215, bottom: 165 },
  medal: ['#ffe39a', '#c08a1e', '#b01f24'],
  paint(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#0f6a41')
    sky.addColorStop(1, '#073a25')
    fill(ctx, sky, 0, 0, w, h)
    const random = seeded(11)
    for (let i = 0; i < 260; i++) disc(ctx, `rgba(255,255,255,${0.25 + random() * 0.6})`, random() * w, random() * h, 1.5 + random() * 5)
    ctx.fillStyle = '#fffdf9'
    ctx.beginPath()
    ctx.roundRect(72, 108, w - 144, h - 180, 44)
    ctx.fill()

    // Garland: needles along two swags, then the baubles hanging from them.
    const swag = (x: number) => 62 + Math.abs(Math.sin((x / w) * Math.PI * 4)) * 46
    ctx.lineCap = 'round'
    for (let i = 0; i < w * 1.6; i++) {
      const x = random() * w
      const y = swag(x) + (random() - 0.5) * 52
      const a = Math.PI / 2 + (random() - 0.5) * 2.6
      const length = 18 + random() * 26
      ctx.strokeStyle = ['#0a4a2c', '#157a46', '#2c9457'][i % 3]
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * length, y + Math.sin(a) * length)
      ctx.stroke()
    }
    for (let i = 1; i < 8; i++) {
      const x = (w * i) / 8
      const y = swag(x) + 30
      const color = i % 2 ? '#c8252b' : '#e5b13e'
      disc(ctx, color, x, y, 22)
      disc(ctx, 'rgba(255,255,255,0.55)', x - 7, y - 7, 6)
      fill(ctx, '#a57a28', x - 6, y - 29, 12, 9)
    }

    const tree = (x: number, base: number, size: number) => {
      fill(ctx, '#6b4326', x - size * 0.07, base - size * 0.16, size * 0.14, size * 0.16)
      for (let i = 0; i < 3; i++) {
        const top = base - size * (0.62 + i * 0.27)
        const half = size * (0.46 - i * 0.09)
        const low = base - size * (0.14 + i * 0.26)
        ctx.fillStyle = ['#0c5c37', '#11703f', '#178249'][i]
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x + half, low)
        ctx.quadraticCurveTo(x, low + size * 0.08, x - half, low)
        ctx.fill()
        disc(ctx, '#e5b13e', x - half * 0.45, low - size * 0.04, size * 0.028)
        disc(ctx, '#d7303a', x + half * 0.4, low - size * 0.01, size * 0.028)
      }
      star(ctx, x, base - size * 1.17, size * 0.1, '#f4c84a')
    }
    tree(128, h - 46, 200)
    tree(w - 128, h - 46, 200)
    tree(222, h - 34, 112)
    tree(w - 222, h - 34, 112)
  },
}

const COLOURS = ['#ff5a5f', '#ffb000', '#19b36b', '#2e8bff', '#8a5cf6']

const kids: Design = {
  id: 'kids',
  label: 'Хөөрхөн',
  ink: '#2b2b55',
  soft: '#5d5d86',
  accent: '#2e8bff',
  title: '#ff5a5f',
  letters: COLOURS,
  titleFont: (size) => `800 ${size}px "Shantell Sans", cursive`,
  textFont: (weight, size) => `400 ${size * 0.9}px Pangolin, cursive`,
  inset: { x: 180, top: 170, bottom: 165 },
  medal: ['#ffe27a', '#f29f05', '#2e8bff'],
  paint(ctx, w, h) {
    fill(ctx, '#fff9ec', 0, 0, w, h)
    // Scallops round the edge, one colour after another.
    let n = 0
    const along = (length: number, place: (at: number) => [number, number]) => {
      const count = Math.round(length / 78)
      for (let i = 0; i < count; i++) disc(ctx, COLOURS[n++ % COLOURS.length], ...place((length / count) * i), 46)
    }
    along(w, (t) => [t, 0])
    along(h, (t) => [w, t])
    along(w, (t) => [w - t, h])
    along(h, (t) => [0, h - t])
    ctx.fillStyle = '#fff9ec'
    ctx.beginPath()
    ctx.roundRect(58, 58, w - 116, h - 116, 40)
    ctx.fill()
    ctx.setLineDash([2, 18])
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#ffb000'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.roundRect(84, 84, w - 168, h - 168, 30)
    ctx.stroke()
    ctx.setLineDash([])
    // Stars and confetti keep to the margins, clear of the words.
    const random = seeded(7)
    const margin = () => {
      const side = Math.floor(random() * 2)
      return { x: side ? w - 105 - random() * 60 : 105 + random() * 60, y: 110 + random() * (h - 220) }
    }
    for (let i = 0; i < 26; i++) {
      const { x, y } = margin()
      star(ctx, x, y, 10 + random() * 20, COLOURS[i % COLOURS.length], random() * 2)
    }
    for (let i = 0; i < 50; i++) disc(ctx, COLOURS[(i + 2) % COLOURS.length], 120 + random() * (w - 240), 105 + random() * 45, 4 + random() * 4)
  },
}

export const DESIGNS: Design[] = [blue, red, wave, winter, kids]
export const findDesign = (id: DesignId) => DESIGNS.find((d) => d.id === id)!
