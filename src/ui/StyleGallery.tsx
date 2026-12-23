import { useEffect, useRef } from 'react'
import { drawSlogan, loadStyleFonts } from '../poster/draw'
import { STYLES, type Design, type TextStyle } from '../poster/types'

const W = 300
const H = 220

/** Drawn with the same code as the carton, so a preview is exactly what you get. */
function Preview({ design, style }: { design: Design; style: TextStyle }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let stale = false
    const paint = () => {
      const ctx = ref.current?.getContext('2d')
      if (stale || !ctx) return
      ctx.clearRect(0, 0, W, H)
      drawSlogan(ctx, design, style, W / 2, H / 2, W - 36, H - 40, 96)
    }
    paint()
    loadStyleFonts(design.slogan).then(paint)
    return () => {
      stale = true
    }
  }, [design, style])

  return <canvas ref={ref} width={W} height={H} aria-hidden="true" />
}

export function StyleGallery(props: { design: Design; onPick: (id: string) => void }) {
  return (
    <div className="gallery">
      {STYLES.map((s) => (
        <button key={s.id} aria-pressed={props.design.style === s.id} onClick={() => props.onPick(s.id)}>
          <Preview design={props.design} style={s} />
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  )
}
