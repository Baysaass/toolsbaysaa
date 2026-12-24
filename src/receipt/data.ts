export interface Item {
  id: number
  name: string
  value: string
}

export interface Receipt {
  title: string
  to: string
  from: string
  items: Item[]
  total: string
  footer: string
}

export type TemplateId = 'year' | 'mom' | 'friend' | 'love'

export const MAX_ITEMS = 12

export type TextureId = 'smooth' | 'fibre' | 'folded' | 'crumpled' | 'aged'

export const TEXTURES: { id: TextureId; label: string }[] = [
  { id: 'smooth', label: 'Гөлгөр' },
  { id: 'fibre', label: 'Ширхэгтэй' },
  { id: 'folded', label: 'Нугалсан' },
  { id: 'crumpled', label: 'Үрчийсэн' },
  { id: 'aged', label: 'Хуучин' },
]

export const TEMPLATES: { id: TemplateId; label: string }[] = [
  { id: 'year', label: '2026 он' },
  { id: 'mom', label: 'Ээжид' },
  { id: 'friend', label: 'Найздаа' },
  { id: 'love', label: 'Хайртдаа' },
]

const items = (rows: [string, string][]): Item[] => rows.map(([name, value], id) => ({ id, name, value }))

export const DEFAULTS: Record<TemplateId, Receipt> = {
  year: {
    title: '2026 ОНЫ БАРИМТ',
    to: '',
    from: '',
    items: items([
      ['Уусан кофе', '412'],
      ['Нойргүй шөнө', '37'],
      ['Шинэ танил', '18'],
      ['Хойшлуулсан ажил', '99+'],
      ['Инээсэн удаа', '∞'],
    ]),
    total: 'Сайхан жил',
    footer: '2027 онд уулзъя!',
  },
  mom: {
    title: 'ТАЛАРХЛЫН БАРИМТ',
    to: 'Ээж',
    from: 'Таны хүүхэд',
    items: items([
      ['Өглөөний цай', '365'],
      ['Санаа зовсон дуудлага', '1204'],
      ['"Хоолоо идсэн үү?"', '980'],
      ['Халуун тэврэлт', '∞'],
    ]),
    total: 'Үнэлж баршгүй',
    footer: 'Ээждээ баярлалаа ♥',
  },
  friend: {
    title: 'НАЙЗЫН БАРИМТ',
    to: 'Найз',
    from: '',
    items: items([
      ['Шөнийн урт яриа', '48'],
      ['Буцааж өгөөгүй цэнэглэгч', '3'],
      ['"5 минутад очлоо"', '211'],
      ['Хамт инээсэн', '∞'],
    ]),
    total: 'Насны найз',
    footer: 'Буцаалт байхгүй шүү',
  },
  love: {
    title: 'ХАЙРЫН БАРИМТ',
    to: 'Хайрт',
    from: '',
    items: items([
      ['Өглөөний мэнд', '365'],
      ['Хамт үзсэн кино', '27'],
      ['Уучлалт гуйсан', '14'],
      ['Санасан', '∞'],
    ]),
    total: 'Зүрх 1 ширхэг',
    footer: 'Үүрд хүчинтэй',
  },
}
