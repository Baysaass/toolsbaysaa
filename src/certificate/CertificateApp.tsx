import { useEffect, useRef, useState, type ReactNode } from 'react'
import { saveImage } from '../save'
import { Row, Segmented, Switch } from '../ui/controls'
import { SaveSheet } from '../ui/SaveSheet'
import { DEFAULTS, TEXTS, type Certificate, type TextId } from './data'
import { DESIGNS, findDesign, type DesignId } from './designs'
import { drawCertificate, drawThumb, loadCertificateFonts, type Look, type Orientation } from './draw'

const ORIENTATIONS: { id: Orientation; label: string }[] = [
  { id: 'landscape', label: 'Хэвтээ' },
  { id: 'portrait', label: 'Босоо' },
]
// Print size is A4 at 300 dots per inch.
const SIZES = [
  { id: 'screen', label: 'Энгийн', scale: 1 },
  { id: 'print', label: 'Хэвлэх A4', scale: 2 },
]

const today = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('.')
}
const fresh = (): Record<TextId, Certificate> => {
  const date = today()
  return Object.fromEntries(TEXTS.map((t) => [t.id, { ...DEFAULTS[t.id], date }])) as Record<TextId, Certificate>
}

export function CertificateApp({ nav }: { nav: ReactNode }) {
  const [kind, setKind] = useState<TextId>('work')
  // Each kind keeps its own wording, so switching between them loses nothing.
  const [drafts, setDrafts] = useState(fresh)
  const [design, setDesign] = useState<DesignId>('blue')
  const [orientation, setOrientation] = useState<Orientation>('landscape')
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [medal, setMedal] = useState(true)
  const [size, setSize] = useState(SIZES[1])
  const [fontsReady, setFontsReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null)
  const preview = useRef<HTMLCanvasElement>(null)

  const certificate = drafts[kind]
  const look: Look = { design, orientation, logo, medal }

  useEffect(() => {
    // A font that fails to load still leaves a readable certificate in the fallback one.
    loadCertificateFonts().finally(() => setFontsReady(true))
  }, [])

  useEffect(() => {
    if (preview.current) drawCertificate(preview.current, certificate, look, 1)
  })

  const edit = (patch: Partial<Certificate>) => setDrafts((d) => ({ ...d, [kind]: { ...d[kind], ...patch } }))

  const pickLogo = async (file: File | undefined) => {
    if (!file) return
    setError('')
    const image = new Image()
    const url = URL.createObjectURL(file)
    image.src = url
    try {
      await image.decode()
      setLogo(image)
    } catch {
      setError('Энэ зургийг уншиж чадсангүй. PNG эсвэл JPG сонгоно уу.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const download = async () => {
    setSaving(true)
    setError('')
    try {
      await loadCertificateFonts()
      const canvas = document.createElement('canvas')
      drawCertificate(canvas, certificate, look, size.scale)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('empty export')
      const name = `baysaass-tools-urgumjlal-${orientation}-${size.id}.png`
      if (matchMedia('(pointer: coarse)').matches) setReady({ blob, name })
      else await saveImage(blob, name)
    } catch (e) {
      console.error('Export failed:', e)
      setError('Зургийг бэлдэж чадсангүй. «Энгийн» хэмжээ сонгоод дахин оролдоно уу.')
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setDrafts((d) => ({ ...d, [kind]: fresh()[kind] }))
    setDesign('blue')
    setOrientation('landscape')
    setLogo(null)
    setMedal(true)
    setError('')
  }

  const field = (key: keyof Certificate, label: string, maxLength: number, placeholder?: string) => (
    <Row label={label}>
      <input maxLength={maxLength} placeholder={placeholder} value={certificate[key]} onChange={(e) => edit({ [key]: e.target.value })} />
    </Row>
  )

  return (
    <div className="app">
      <header>
        {nav}
        <Segmented label="Бичвэрийн төрөл" options={TEXTS} value={kind} onChange={setKind} />
        <button className="pill reset" onClick={reset}>
          Дахин эхлэх
        </button>
      </header>

      <div className="workspace receipt certificate">
        <aside className="controls">
          <div className="card list">
            {field('name', 'Нэр', 40, 'Хоосон бол цэгтэй зай')}
            {field('suffix', 'Нэрийн ард', 16)}
            {field('salutation', 'Хүндэтгэл', 40)}
          </div>

          <div className="card list">
            {field('org', 'Байгууллага', 60, 'Заавал биш')}
            {field('title', 'Гарчиг', 30)}
            {field('subtitle', 'Дэд гарчиг', 48)}
          </div>

          <div className="card wording">
            <label>
              <span>Үндсэн бичвэр</span>
              <textarea rows={5} maxLength={420} value={certificate.body} onChange={(e) => edit({ body: e.target.value })} />
            </label>
          </div>

          <div className="card list">
            {field('date', 'Огноо', 24)}
            {field('place', 'Газар', 32)}
            {field('signer', 'Гарын үсэг', 28, 'Нэр')}
            {field('role', 'Албан тушаал', 32)}
          </div>

          <div className="card background">
            <span>
              Загвар <em>{findDesign(design).label}</em>
            </span>
            <div className="designs">
              {DESIGNS.map((d) => (
                <button key={d.id} aria-label={d.label} title={d.label} aria-pressed={design === d.id} onClick={() => setDesign(d.id)}>
                  <canvas
                    ref={(node) => {
                      if (node) drawThumb(node, d.id, orientation)
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="logo">
            <label className="pill">
              {logo ? 'Лого солих' : 'Лого оруулах'}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  pickLogo(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            {logo && (
              <button className="pill" onClick={() => setLogo(null)}>
                Лого хасах
              </button>
            )}
          </div>
          <Switch label="Медаль" checked={medal} onChange={setMedal} />
        </aside>

        <main>
          <canvas
            ref={preview}
            className="paper"
            role="img"
            aria-label={`${certificate.title} урьдчилсан харагдац`}
            data-fonts={fontsReady}
          />
          {error && <p className="error">{error}</p>}
          <div className="ratios">
            <Segmented label="Цаасны байрлал" options={ORIENTATIONS} value={orientation} onChange={setOrientation} />
          </div>
          <div className="bar">
            <button className="download" onClick={download} disabled={saving}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v11m-5-4 5 5 5-5M5 20h14" />
              </svg>
              {saving ? 'Бэлдэж байна…' : 'Татах'}
            </button>
            <Segmented label="Татах хэмжээ" options={SIZES} value={size.id} onChange={(id) => setSize(SIZES.find((s) => s.id === id)!)} />
          </div>
        </main>
      </div>
      {ready && <SaveSheet blob={ready.blob} name={ready.name} onClose={() => setReady(null)} />}
    </div>
  )
}
