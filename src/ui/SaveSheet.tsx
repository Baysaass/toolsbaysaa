import { useEffect, useMemo } from 'react'
import { saveImage } from '../save'

/**
 * Phones only allow saving straight from a tap, and a large picture takes a while to make.
 * So it is shown first: the button below is a fresh tap, and the picture can also be long-pressed.
 */
export function SaveSheet({ blob, name, onClose }: { blob: Blob; name: string; onClose: () => void }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Зураг бэлэн">
      <img src={url} alt="Бэлэн болсон постер" />
      <p>Зураг дээр удаан дараад хадгалж бас болно.</p>
      <div>
        <button className="pill" onClick={onClose}>
          Хаах
        </button>
        <button className="pill primary" onClick={() => saveImage(blob, name)}>
          Хадгалах
        </button>
      </div>
    </div>
  )
}
