export type Shape = 'soft' | 'arch' | 'circle' | 'rect'

export interface Design {
  brand: string
  badge: string
  slogan: string
  subtitle: string
  sideTitle: string
  volume: string
  /** Id of the lettering style used for the main words. */
  style: string
  ink: string
  accent: string
}

export interface Photo {
  img: HTMLImageElement | null
  zoom: number
  x: number
  y: number
  shape: Shape
  removeBg: boolean
  /** The photo with its background removed, once the model has produced it. */
  cutout: HTMLCanvasElement | null
}

export interface Light {
  /** Brightness multiplier for the studio lamps. */
  power: number
  /** Where the key light comes from: -1 is the left, 1 the right. */
  angle: number
}

export const DEFAULT_LIGHT: Light = { power: 1, angle: -0.5 }

export const DEFAULT_DESIGN: Design = {
  brand: 'МонФрэш',
  badge: '+Ca',
  slogan: 'Намайг\nбодоорой',
  subtitle: 'Кальциар\nбаяжуулсан сүү',
  sideTitle: 'Take\nCare',
  volume: '250мл',
  style: 'classic',
  ink: '#1d2a7a',
  accent: '#c8161d',
}

export const DEFAULT_PHOTO: Photo = { img: null, zoom: 1, x: 0, y: 0, shape: 'soft', removeBg: true, cutout: null }

export interface TextStyle {
  id: string
  label: string
  family: string
  weight: number
  italic?: boolean
  /** Evens out faces that run large or small at the same point size. */
  scale?: number
  leading?: number
  /** 'ink' and 'accent' follow the two colours the user picks; anything else is fixed. */
  color: 'ink' | 'accent' | (string & {})
  effect?: 'shadow' | 'outline' | 'marker' | 'underline'
  /** Colour behind or beside the letters, for the effects that need one. */
  extra?: string
  tilt?: number
}

// Every face here has the Mongolian ө and ү; many Cyrillic fonts do not.
export const STYLES: TextStyle[] = [
  { id: 'classic', label: 'Классик', family: 'Cormorant Garamond', weight: 600, italic: true, leading: 0.92, color: 'ink' },
  { id: 'hand', label: 'Гар бичмэл', family: 'Caveat', weight: 700, leading: 0.92, color: 'ink' },
  { id: 'bold', label: 'Тод', family: 'Inter', weight: 800, scale: 0.82, color: 'ink' },
  { id: 'retro', label: 'Ретро', family: 'Lobster', weight: 400, scale: 0.92, leading: 1.15, color: 'accent', effect: 'shadow', extra: '#ffd84d' },
  { id: 'marker', label: 'Маркер', family: 'Pangolin', weight: 400, scale: 0.88, leading: 1.25, color: 'ink', effect: 'marker', extra: '#ffe45c' },
  { id: 'candy', label: 'Чихэрлэг', family: 'Pacifico', weight: 400, scale: 0.8, leading: 1.4, color: '#e0447c' },
  { id: 'poster', label: 'Постер', family: 'Oswald', weight: 700, scale: 0.9, leading: 1.2, color: 'ink', effect: 'underline' },
  { id: 'bubble', label: 'Хөөс', family: 'Rubik Bubbles', weight: 400, scale: 0.84, leading: 1.15, color: '#2f6fc4' },
  { id: 'elegant', label: 'Дэгжин', family: 'Yeseva One', weight: 400, scale: 0.82, leading: 1.15, color: '#8a5a12' },
  { id: 'outline', label: 'Хүрээтэй', family: 'Inter', weight: 800, scale: 0.8, leading: 1.15, color: 'ink', effect: 'outline' },
  { id: 'sticker', label: 'Наалт', family: 'Shantell Sans', weight: 800, scale: 0.76, leading: 1.35, color: '#ffffff', effect: 'marker', extra: 'accent', tilt: -0.07 },
  { id: 'pixel', label: 'Пиксел', family: 'Press Start 2P', weight: 400, scale: 0.52, leading: 1.6, color: 'ink' },
]

export const findStyle = (id: string) => STYLES.find((s) => s.id === id) ?? STYLES[0]

export const styleFont = (s: TextStyle, px: number) =>
  `${s.italic ? 'italic ' : ''}${s.weight} ${px * (s.scale ?? 1)}px "${s.family}", sans-serif`
