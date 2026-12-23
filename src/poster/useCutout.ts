import { useCallback, useEffect, useRef, useState } from 'react'
import type { BgReply, BgRequest } from './bg.worker'

/** Large camera photos are scaled down; the poster never needs more than this. */
const MAX_SIDE = 2000

function toCanvas(img: HTMLImageElement) {
  const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(img.naturalWidth * k))
  c.height = Math.max(1, Math.round(img.naturalHeight * k))
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c
}

/** Applies the mask as alpha and trims the empty margins. Returns null if nobody was found. */
function applyMask(src: HTMLCanvasElement, mask: Uint8Array) {
  const { width, height } = src
  const ctx = src.getContext('2d')!
  const pixels = ctx.getImageData(0, 0, width, height)
  let left = width
  let top = height
  let right = 0
  let bottom = 0
  let solid = 0
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const alpha = Math.min(pixels.data[i * 4 + 3], mask[i])
      pixels.data[i * 4 + 3] = alpha
      if (alpha > 128) {
        solid++
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (solid < width * height * 0.02) return null
  ctx.putImageData(pixels, 0, 0)
  const out = document.createElement('canvas')
  out.width = right - left + 1
  out.height = bottom - top + 1
  out.getContext('2d')!.drawImage(src, left, top, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

export function useCutout(img: HTMLImageElement | null, enabled: boolean) {
  const [result, setResult] = useState<{ img: HTMLImageElement; canvas: HTMLCanvasElement | null; error: string } | null>(null)
  const [status, setStatus] = useState('')
  const [attempt, setAttempt] = useState(0)
  /** How much of the model has been downloaded, while that is what we are waiting for. */
  const [percent, setPercent] = useState<number | null>(null)
  const worker = useRef<Worker | null>(null)
  const request = useRef(0)

  const done = result && result.img === img ? result : null
  const needed = enabled && img !== null && !done

  useEffect(() => {
    if (!needed || !img) return
    const id = ++request.current
    const source = toCanvas(img)
    // Created on first use: visitors who never upload a photo never load the model.
    worker.current ??= new Worker(new URL('./bg.worker.ts', import.meta.url), { type: 'module' })
    const w = worker.current
    // The model's WebAssembly memory only ever grows, and on a phone that is enough to get the
    // page reloaded during a big export. Closing the worker is what gives it back; the model
    // files stay in the browser cache, so the next photo loads them without downloading.
    const release = () => {
      w.terminate()
      if (worker.current === w) worker.current = null
    }
    const fail = (message: string) => {
      release()
      console.error('Background removal failed:', message)
      setResult({ img, canvas: null, error: 'Дэвсгэрийг арилгаж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.' })
    }
    w.onmessage = ({ data }: MessageEvent<BgReply>) => {
      if (data.id !== request.current) return
      if (data.type === 'download') {
        setStatus('Загвар ачаалж байна…')
        setPercent(data.percent)
      } else if (data.type === 'run') {
        setStatus('Дэвсгэрийг арилгаж байна…')
        setPercent(null)
      }
      else if (data.type === 'error') fail(data.message)
      else {
        release()
        const canvas = applyMask(source, data.mask)
        setResult({ img, canvas, error: canvas ? '' : 'Зурагнаас хүн олдсонгүй тул дэвсгэрийг нь үлдээлээ.' })
      }
    }
    w.onerror = (e) => fail(e.message)
    setStatus('Дэвсгэрийг арилгаж байна…')
    setPercent(null)
    source.toBlob((blob) => {
      if (blob) w.postMessage({ id, image: blob } satisfies BgRequest)
      else fail('could not encode the photo')
    }, 'image/png')
  }, [needed, img, attempt])

  useEffect(
    () => () => {
      worker.current?.terminate()
      worker.current = null
    },
    [],
  )

  const retry = useCallback(() => {
    setResult(null)
    setAttempt((n) => n + 1)
  }, [])

  return {
    cutout: enabled ? (done?.canvas ?? null) : null,
    busy: needed,
    status: needed ? status : '',
    percent: needed ? percent : null,
    error: enabled ? (done?.error ?? '') : '',
    retry,
  }
}
