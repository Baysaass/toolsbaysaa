import type { CSSProperties, ReactNode } from 'react'

/** iOS segmented control: the white thumb slides under the selected option. */
export function Segmented<T extends string>(props: {
  label: string
  options: { id: T; label: string }[]
  value: T | null
  onChange: (id: T) => void
}) {
  const index = props.options.findIndex((o) => o.id === props.value)
  return (
    <div className="segmented" role="group" aria-label={props.label} style={{ '--n': props.options.length, '--i': index } as CSSProperties}>
      {index >= 0 && <span className="thumb" />}
      {props.options.map((o) => (
        <button key={o.id} aria-pressed={o.id === props.value} onClick={() => props.onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A tall slider with its name inside the track, so the whole row is the touch target. */
export function Slider(props: {
  label: string
  value: number
  min: number
  max: number
  format: (v: number) => string
  onChange: (v: number) => void
}) {
  const ratio = (props.value - props.min) / (props.max - props.min)
  return (
    <div className="slider">
      <div className="track">
        <span className="fill" style={{ '--ratio': ratio } as CSSProperties} />
        <span className="name">{props.label}</span>
        <input
          type="range"
          aria-label={props.label}
          aria-valuetext={props.format(props.value)}
          min={props.min}
          max={props.max}
          step={0.01}
          value={props.value}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
      </div>
      <output>{props.format(props.value)}</output>
    </div>
  )
}

export function Switch(props: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="pill switch-row">
      {props.label}
      <input type="checkbox" role="switch" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
    </label>
  )
}

/** One row of an iOS grouped list: name on the left, the input on the right. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="row">
      <span>{label}</span>
      {children}
    </label>
  )
}
