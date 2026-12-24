import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findRatio, RATIOS, type RatioId } from '../ratio'
import { saveImage } from '../save'
import { Row, Segmented } from '../ui/controls'
import { SaveSheet } from '../ui/SaveSheet'
import { DEFAULTS, MAX_ITEMS, TEMPLATES, TEXTURES, type Item, type Receipt, type TemplateId, type TextureId } from './data'
import { drawReceipt, drawSwatch, loadReceiptFonts, type Look } from './draw'

const PAPERS = ['#fffdf8', '#f6eed8', '#ffe3ea', '#e3efff', '#e4f6e6']
const BACKGROUNDS: (string | null)[] = ['#ffffff', '#f2f1ee', '#1a1a1c', '#bcd9f5', '#f7c9d4', '#ffd84d', null]
const SIZES = [
  { id: 'HD', label: 'HD', short: 1080 },
  { id: '2K', label: '2K', short: 2160 },
]
const SHAPES: { id: RatioId | 'auto'; label: string }[] = [{ id: 'auto', label: 'Авто' }, ...RATIOS]

const today = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('.')
}

export function ReceiptApp({ nav }: { nav: ReactNode }) {
  const [template, setTemplate] = useState<TemplateId>('year')
  // Each template keeps its own wording, so switching between them loses nothing.
  const [drafts, setDrafts] = useState(DEFAULTS)
  const [paper, setPaper] = useState(PAPERS[0])
  const [texture, setTexture] = useState<TextureId>('folded')
  const [background, setBackground] = useState<string | null>(BACKGROUNDS[1])
  const [size, setSize] = useState(SIZES[1])
  const [ratio, setRatio] = useState<RatioId | 'auto'>('auto')
  const [fontsReady, setFontsReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState<{ blob: Blob; name: string } | null>(null)
  const preview = useRef<HTMLCanvasElement>(null)

  const receipt = drafts[template]
  const gift = template !== 'year'
  const look: Look = { gift, paper, background, texture, date: today(), ratio: ratio === 'auto' ? null : findRatio(ratio).value }

  useEffect(() => {
    // A font that fails to load still leaves a readable receipt in the fallback one.
    loadReceiptFonts().finally(() => setFontsReady(true))
  }, [])

  useEffect(() => {
    if (preview.current) drawReceipt(preview.current, receipt, look, SIZES[0].short)
  })

  const edit = (patch: Partial<Receipt>) => setDrafts((d) => ({ ...d, [template]: { ...d[template], ...patch } }))
  const editItem = (id: number, patch: Partial<Item>) => edit({ items: receipt.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })
  // Reads the latest rows, so quick repeated taps each add one and never go past the limit.
  const addItem = () =>
    setDrafts((d) => {
      const rows = d[template].items
      if (rows.length >= MAX_ITEMS) return d
      const id = Math.max(0, ...rows.map((i) => i.id)) + 1
      return { ...d, [template]: { ...d[template], items: [...rows, { id, name: '', value: '' }] } }
    })

  const download = async () => {
    setSaving(true)
    setError('')
    try {
      await loadReceiptFonts()
      const canvas = document.createElement('canvas')
      drawReceipt(canvas, receipt, look, size.short)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('empty export')
      const name = `baysaass-tools-barimt-${ratio.replace(':', 'x')}-${size.label}.png`
      if (matchMedia('(pointer: coarse)').matches) setReady({ blob, name })
      else await saveImage(blob, name)
    } catch (e) {
      console.error('Export failed:', e)
      setError('Зургийг бэлдэж чадсангүй. HD хэмжээ сонгоод дахин оролдоно уу.')
    } finally {
      setSaving(false)
    }
  }

  const reset = () => {
    setDrafts((d) => ({ ...d, [template]: DEFAULTS[template] }))
    setPaper(PAPERS[0])
    setTexture('folded')
    setBackground(BACKGROUNDS[1])
    setRatio('auto')
    setError('')
  }

  const swatches = (label: string, colors: (string | null)[], value: string | null, pick: (c: string | null) => void) => (
    <div className="card background">
      <span>{label}</span>
      <div className="swatches">
        {colors.map((c) => (
          <button
            key={c ?? 'none'}
            className={c ? '' : 'checker'}
            style={c ? { background: c } : undefined}
            aria-label={c ? `${label} ${c}` : 'Тунгалаг дэвсгэр'}
            aria-pressed={value === c}
            onClick={() => pick(c)}
          />
        ))}
      </div>
    </div>
  )

  return (
    <div className="app">
      <header>
        {nav}
        <Segmented label="Загвар" options={TEMPLATES} value={template} onChange={setTemplate} />
        <button className="pill reset" onClick={reset}>
          Дахин эхлэх
        </button>
      </header>

      <div className="workspace receipt">
        <aside className="controls">
          <div className="card list">
            <Row label="Гарчиг">
              <input maxLength={32} value={receipt.title} onChange={(e) => edit({ title: e.target.value })} />
            </Row>
            {gift && (
              <Row label="Хэнд">
                <input maxLength={24} placeholder="Нэр" value={receipt.to} onChange={(e) => edit({ to: e.target.value })} />
              </Row>
            )}
            <Row label={gift ? 'Хэнээс' : 'Таны нэр'}>
              <input maxLength={24} placeholder="Нэр" value={receipt.from} onChange={(e) => edit({ from: e.target.value })} />
            </Row>
          </div>

          <div className="card items">
            {receipt.items.map((item, n) => (
              <div key={item.id}>
                {/* The copy in data-value sizes the box, so long text runs onto a new line instead of under the number. */}
                <span className="grow" data-value={item.name}>
                  <textarea
                    rows={1}
                    aria-label={`${n + 1}-р мөрийн нэр`}
                    placeholder="Юу"
                    maxLength={60}
                    value={item.name}
                    onChange={(e) => editItem(item.id, { name: e.target.value.replace(/\n/g, ' ') })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.preventDefault()
                    }}
                  />
                </span>
                <input className="value" aria-label={`${n + 1}-р мөрийн тоо`} placeholder="Тоо" maxLength={16} value={item.value} onChange={(e) => editItem(item.id, { value: e.target.value })} />
                <button aria-label={`${n + 1}-р мөрийг устгах`} onClick={() => edit({ items: receipt.items.filter((i) => i.id !== item.id) })}>
                  ×
                </button>
              </div>
            ))}
            <button className="add" onClick={addItem} disabled={receipt.items.length >= MAX_ITEMS}>
              + Мөр нэмэх
            </button>
          </div>

          <div className="card list">
            <Row label="Нийт">
              <input maxLength={24} value={receipt.total} onChange={(e) => edit({ total: e.target.value })} />
            </Row>
            <Row label="Доод үг">
              <input maxLength={60} value={receipt.footer} onChange={(e) => edit({ footer: e.target.value })} />
            </Row>
          </div>

          {swatches('Цаасны өнгө', PAPERS, paper, (c) => setPaper(c!))}
          <div className="card background">
            <span>
              Цаасны бүтэц <em>{TEXTURES.find((t) => t.id === texture)!.label}</em>
            </span>
            <div className="textures">
              {TEXTURES.map((t) => (
                <button key={t.id} aria-label={t.label} title={t.label} aria-pressed={texture === t.id} onClick={() => setTexture(t.id)}>
                  <canvas
                    ref={(node) => {
                      if (node) drawSwatch(node, t.id, paper)
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
          {swatches('Дэвсгэр өнгө', BACKGROUNDS, background, setBackground)}
        </aside>

        <main>
          <canvas
            ref={preview}
            className={`paper${background ? '' : ' checker'}`}
            role="img"
            aria-label={`${receipt.title} баримтын урьдчилсан харагдац`}
            data-fonts={fontsReady}
          />
          {error && <p className="error">{error}</p>}
          <div className="ratios">
            <Segmented label="Зургийн харьцаа" options={SHAPES} value={ratio} onChange={setRatio} />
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
