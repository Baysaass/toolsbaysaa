import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Scene, { type Exporter, type View } from './poster/Scene'
import { useCutout } from './poster/useCutout'
import { findRatio, outputSize, RATIOS, type RatioId } from './ratio'
import { saveImage } from './save'
import { SaveSheet } from './ui/SaveSheet'
import { MATERIALS, findMaterial, type MaterialId } from './poster/materials'
import { DEFAULT_DESIGN, DEFAULT_LIGHT, DEFAULT_PHOTO, STYLES, type Design, type Light, type Photo, type Shape } from './poster/types'
import { Row, Segmented, Slider, Switch } from './ui/controls'
import { StyleGallery } from './ui/StyleGallery'

const SLOGANS = ['Намайг бодоорой', 'Биеэ бодоорой', 'Ээжийгээ бодоорой', 'Амраад аваарай']
const SHAPES: { id: Shape; label: string }[] = [
  { id: 'soft', label: 'Зөөлөн' },
  { id: 'arch', label: 'Нуман' },
  { id: 'circle', label: 'Дугуй' },
  { id: 'rect', label: 'Бүтэн' },
]
const BACKGROUNDS: (string | null)[] = ['#ffffff', '#f2f1ee', '#1a1a1c', '#bcd9f5', '#f7c9d4', '#ffd84d', null]
const SIZES = [
  { id: 'HD', label: 'HD', short: 1080 },
  { id: '2K', label: '2K', short: 1640 },
  { id: '4K', label: '4K', short: 3072 },
]
const VIEWS: { id: View; label: string }[] = [
  { id: 'angle', label: '3/4' },
  { id: 'front', label: 'Урд' },
  { id: 'side', label: 'Хажуу' },
]
type Tab = 'photo' | 'text' | 'light'
const TABS: { id: Tab; label: string }[] = [
  { id: 'photo', label: 'Зураг' },
  { id: 'text', label: 'Бичвэр' },
  { id: 'light', label: 'Гэрэл' },
]

const percent = (v: number) => `${Math.round(v * 100)}%`
const offset = (v: number) => `${Math.round(v * 100)}`
const side = (v: number) => {
  const n = Math.round(Math.abs(v) * 100)
  return n === 0 ? 'Голд' : `${v < 0 ? 'Зүүн' : 'Баруун'} ${n}`
}

export default function App({ nav, active }: { nav: ReactNode; active: boolean }) {
  const [design, setDesign] = useState<Design>(DEFAULT_DESIGN)
  const [photo, setPhoto] = useState<Photo>(DEFAULT_PHOTO)
  const [light, setLight] = useState<Light>(DEFAULT_LIGHT)
  const [background, setBackground] = useState<string | null>(BACKGROUNDS[0])
  const [material, setMaterial] = useState<MaterialId>('paper')
  const [view, setView] = useState<{ name: View; nonce: number }>({ name: 'angle', nonce: 0 })
  // Once the carton is turned by hand, none of the preset views is selected any more.
  const [turned, setTurned] = useState(false)
  const [size, setSize] = useState(SIZES[1])
  const [ratio, setRatio] = useState<RatioId>('4:5')
  const [tab, setTab] = useState<Tab>('photo')
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const exporter = useRef<Exporter | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const bg = useCutout(photo.img, photo.removeBg)
  const isCutout = bg.cutout !== null
  const busy = reading || bg.busy
  const shown = useMemo(() => ({ ...photo, cutout: bg.cutout }), [photo, bg.cutout])

  const edit = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }))
  const adjust = (patch: Partial<Photo>) => setPhoto((p) => ({ ...p, ...patch }))

  const showView = (name: View) => {
    setTurned(false)
    setView((old) => ({ name, nonce: old.nonce + 1 }))
  }

  const suggest = () => {
    const others = STYLES.filter((s) => s.id !== design.style)
    edit({ style: others[Math.floor(Math.random() * others.length)].id })
  }

  // The photo is read locally through an object URL and never uploaded anywhere.
  const loadFile = useCallback((file?: File | null) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    setReading(true)
    // On a phone the controls sit below the poster, so bring the progress into view.
    stage.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    img.onload = () => {
      setReading(false)
      setError('')
      setPhoto((p) => ({ ...p, img, zoom: 1, x: 0, y: 0 }))
      setTab('photo')
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      setReading(false)
      setError('Энэ файлыг уншиж чадсангүй. JPG, PNG эсвэл WEBP зураг оруулна уу.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  useEffect(() => {
    if (!active) return
    const onPaste = (e: ClipboardEvent) => loadFile(e.clipboardData?.files[0])
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [loadFile, active])

  const shape = findRatio(ratio).value

  const download = async () => {
    setSaving(true)
    setError('')
    try {
      const blob = await exporter.current?.(...outputSize(shape, size.short))
      if (!blob) throw new Error('empty export')
      const name = `baysaass-tools-${ratio.replace(':', 'x')}-${size.label}.png`
      if (matchMedia('(pointer: coarse)').matches) setReady({ blob, name })
      else await saveImage(blob, name)
    } catch (e) {
      console.error('Export failed:', e)
      setError('Зургийг бэлдэж чадсангүй. Арай жижиг хэмжээ сонгоод дахин оролдоно уу.')
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setDesign(DEFAULT_DESIGN)
    setPhoto(DEFAULT_PHOTO)
    setLight(DEFAULT_LIGHT)
    setBackground(BACKGROUNDS[0])
    setMaterial('paper')
    setRatio('4:5')
    setError('')
    showView('angle')
  }

  return (
    // A landscape picture gets a wider middle column, so it is not reduced to a strip.
    <div className="app" style={{ '--ratio': shape, '--column': Math.min(Math.max(shape, 0.8), 1.25) } as CSSProperties}>
      <header>
        {nav}
        <Segmented label="Харах тал" options={VIEWS} value={turned ? null : view.name} onChange={showView} />
        <button className="pill reset" onClick={reset}>
          Дахин эхлэх
        </button>
      </header>

      <div className="workspace">
        <aside className="controls">
          <button className="pill primary" onClick={() => fileInput.current?.click()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM4 16l4.5-4.5 5 5m-1.5-1.5 3-3 5 5M15.5 8.5h.01" />
            </svg>
            {photo.img ? 'Зураг солих' : 'Зураг оруулах'}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              loadFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {error && <p className="error">{error}</p>}
          {bg.error && (
            <p className="error">
              {bg.error}{' '}
              <button className="retry" onClick={bg.retry}>
                Дахин оролдох
              </button>
            </p>
          )}

          <div className="card background">
            <span>Дэвсгэр өнгө</span>
            <div className="swatches">
              {BACKGROUNDS.map((c) => (
                <button
                  key={c ?? 'none'}
                  className={c ? '' : 'checker'}
                  style={c ? { background: c } : undefined}
                  aria-label={c ? `Дэвсгэр ${c}` : 'Тунгалаг дэвсгэр'}
                  aria-pressed={background === c}
                  onClick={() => setBackground(c)}
                />
              ))}
            </div>
          </div>

          <div className="card background">
            <span>
              Савны материал <em>{findMaterial(material).label}</em>
            </span>
            <div className="swatches">
              {MATERIALS.map((m) => (
                <button key={m.id} style={{ background: m.swatch }} aria-label={m.label} title={m.label} aria-pressed={material === m.id} onClick={() => setMaterial(m.id)} />
              ))}
            </div>
          </div>

          <Segmented label="Тохиргоо" options={TABS} value={tab} onChange={setTab} />

          {tab === 'photo' &&
            (photo.img ? (
              <>
                <Switch label="Дэвсгэр арилгах" checked={photo.removeBg} onChange={(removeBg) => adjust({ removeBg, x: 0, y: 0, zoom: 1 })} />
                {!isCutout && <Segmented label="Зургийн хэлбэр" options={SHAPES} value={photo.shape} onChange={(shape) => adjust({ shape })} />}
                <Slider label="Томруулах" min={0.5} max={3} value={photo.zoom} format={(v) => `${v.toFixed(1)}×`} onChange={(zoom) => adjust({ zoom })} />
                <Slider label="Хэвтээ" min={-0.8} max={0.8} value={photo.x} format={offset} onChange={(x) => adjust({ x })} />
                <Slider label="Босоо" min={-0.8} max={0.8} value={photo.y} format={offset} onChange={(y) => adjust({ y })} />
              </>
            ) : (
              <p className="hint">Зургаа хайрцаг дээр чирж тавих эсвэл paste хийж болно. Зураг таны компьютерээс гарахгүй.</p>
            ))}

          {tab === 'text' && (
            <>
              <div className="card list">
                <Row label="Брэнд">
                  <input value={design.brand} onChange={(e) => edit({ brand: e.target.value })} />
                </Row>
                <Row label="Тэмдэг">
                  <input value={design.badge} onChange={(e) => edit({ badge: e.target.value })} />
                </Row>
                <Row label="Дэд гарчиг">
                  <textarea rows={2} value={design.subtitle} onChange={(e) => edit({ subtitle: e.target.value })} />
                </Row>
                <Row label="Хажуу тал">
                  <textarea rows={2} value={design.sideTitle} onChange={(e) => edit({ sideTitle: e.target.value })} />
                </Row>
                <Row label="Хэмжээ">
                  <input value={design.volume} onChange={(e) => edit({ volume: e.target.value })} />
                </Row>
              </div>
              <div className="card list">
                <Row label="Үндсэн өнгө">
                  <input type="color" value={design.ink} onChange={(e) => edit({ ink: e.target.value })} />
                </Row>
                <Row label="Онцлох өнгө">
                  <input type="color" value={design.accent} onChange={(e) => edit({ accent: e.target.value })} />
                </Row>
              </div>
            </>
          )}

          {tab === 'light' && (
            <>
              <Slider label="Хүч" min={0.4} max={1.2} value={light.power} format={percent} onChange={(power) => setLight((l) => ({ ...l, power }))} />
              <Slider label="Чиглэл" min={-1} max={1} value={light.angle} format={side} onChange={(angle) => setLight((l) => ({ ...l, angle }))} />
            </>
          )}
        </aside>

        <main>
          <div
            ref={stage}
            aria-busy={busy}
            className={`stage${background ? '' : ' checker'}${dragging ? ' dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              loadFile(e.dataTransfer.files[0])
            }}
          >
            <Scene design={design} photo={shown} light={light} background={background} material={material} view={view} exporter={exporter} onTurn={() => setTurned(true)} />
            <div className="loading" role="status">
              {busy && (
                <>
                  <span className="spinner" />
                  <strong>Зураг боловсруулж байна</strong>
                  <span>{reading ? 'Зураг уншиж байна…' : bg.status}</span>
                  {bg.percent !== null && (
                    <>
                      <progress value={bg.percent} max={100} />
                      <span>{bg.percent}%</span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="ratios">
            <Segmented label="Зургийн харьцаа" options={RATIOS} value={ratio} onChange={setRatio} />
          </div>

          <textarea className="slogan" aria-label="Гол үг" placeholder="Гол үгээ бичнэ үү" rows={2} value={design.slogan} onChange={(e) => edit({ slogan: e.target.value })} />

          <div className="chips">
            {SLOGANS.map((s) => (
              <button key={s} aria-pressed={design.slogan.replace('\n', ' ') === s} onClick={() => edit({ slogan: s.replace(' ', '\n') })}>
                {s}
              </button>
            ))}
          </div>

          <div className="bar">
            <button className="download" onClick={download} disabled={busy || saving}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v11m-5-4 5 5 5-5M5 20h14" />
              </svg>
              {saving ? 'Бэлдэж байна…' : 'Татах'}
            </button>
            <Segmented label="Татах хэмжээ" options={SIZES} value={size.id} onChange={(id) => setSize(SIZES.find((s) => s.id === id)!)} />
          </div>
        </main>

        <aside className="fonts">
          <h2>Бичгийн загвар</h2>
          <button className="suggest" onClick={suggest}>
            Надад санал болго
          </button>
          <StyleGallery design={design} onPick={(style) => edit({ style })} />
        </aside>
      </div>
      {ready && <SaveSheet blob={ready.blob} name={ready.name} onClose={() => setReady(null)} />}
    </div>
  )
}
