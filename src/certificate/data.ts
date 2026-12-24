export type TextId = 'work' | 'student' | 'contest' | 'friend'

export interface Certificate {
  org: string
  title: string
  subtitle: string
  salutation: string
  name: string
  suffix: string
  body: string
  date: string
  place: string
  signer: string
  role: string
}

export const TEXTS: { id: TextId; label: string }[] = [
  { id: 'work', label: 'Ажилтан' },
  { id: 'student', label: 'Сурагч' },
  { id: 'contest', label: 'Тэмцээн' },
  { id: 'friend', label: 'Найздаа' },
]

const base = { org: '', title: 'ӨРГӨМЖЛӨЛ', name: '', suffix: 'танаа', date: '', place: 'Улаанбаатар хот', signer: '' }

export const DEFAULTS: Record<TextId, Certificate> = {
  work: {
    ...base,
    subtitle: 'Оны шилдэг ажилтан 2026',
    salutation: 'Эрхэм хүндэт',
    body: '2026 онд ажил үүргээ үлгэр дуурайлтай гүйцэтгэж, байгууллагынхаа хөгжилд үнэтэй хувь нэмэр оруулсныг үнэлж «Оны шилдэг ажилтан»-аар шалгаруулан энэхүү өргөмжлөлөөр шагнав.',
    role: 'Захирал',
  },
  student: {
    ...base,
    subtitle: 'Шилдэг сурагч',
    salutation: 'Сурагч',
    body: 'Сурлага, хүмүүжлээрээ үеийн нөхдөө манлайлан, идэвх зүтгэлтэй суралцаж амжилт гаргасныг үнэлж «Шилдэг сурагч» өргөмжлөлөөр шагнав.',
    role: 'Ангийн багш',
  },
  contest: {
    ...base,
    subtitle: 'Тэргүүн байр',
    salutation: 'Оролцогч',
    body: 'Уралдаан тэмцээнд ур чадвараа гайхалтай харуулж, тэргүүн байр эзэлсэнд баяр хүргэн энэхүү өргөмжлөлөөр шагнав.',
    role: 'Зохион байгуулагч',
  },
  friend: {
    ...base,
    subtitle: 'Хамгийн тэвчээртэй найз',
    salutation: 'Эрхэм хүндэт',
    body: 'Шөнийн 3 цагт утсаа авч, нэг түүхийг арав дахь удаагаа анхааралтай сонссон онцгой тэвчээрийг чинь үнэлж энэхүү өргөмжлөлийг гардуулав.',
    place: 'Манай гал тогоо',
    role: 'Хамгийн сайн найз',
  },
}
