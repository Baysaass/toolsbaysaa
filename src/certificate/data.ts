export type TextId = 'busy' | 'backrow' | 'tomorrow' | 'onway'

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
  { id: 'busy', label: 'Завгүй дүр' },
  { id: 'backrow', label: 'Арын ширээ' },
  { id: 'tomorrow', label: 'Маргааш' },
  { id: 'onway', label: '5 минут' },
]

const base = { org: '', title: 'ӨРГӨМЖЛӨЛ', name: '', suffix: 'танаа', date: '', place: 'Улаанбаатар хот', signer: '' }

export const DEFAULTS: Record<TextId, Certificate> = {
  busy: {
    ...base,
    subtitle: 'Завгүй дүр эсгэлтийн аварга',
    salutation: 'Эрхэм завгүй',
    body: 'Дарга хажуугаар өнгөрөх бүрд Excel-ээ яаран нээж, гарны товчлуурыг чангаас чанга дарж, «яг одоо хийж байна» гэж нүд цавчилгүй хэлж чадсаныг үнэлэн энэхүү өргөмжлөлөөр шагнав. Цалин нэмэх эсэх нь хэлэлцэгдээгүй.',
    role: 'Дарга (хуралтай байгаа)',
  },
  backrow: {
    ...base,
    subtitle: 'Арын ширээний их мастер',
    salutation: 'Эрхэм нойрмог',
    body: 'Нүдээ анисан ч толгой дохисоор байж, «ойлгосон уу?» гэхэд хамгийн түрүүнд «ойлголоо багшаа» гэж хашхирдаг ховор авьяасыг нь үнэлэв. Даалгавраа маргааш хийнэ гэдэгт бид итгэсээр байна.',
    role: 'Тэвчээр барагдсан багш',
  },
  tomorrow: {
    ...base,
    subtitle: 'Хойшлуулах спортын дэлхийн аварга',
    salutation: 'Эрхэм маргаашаас',
    body: '«Даваа гарагаас эхэлнэ» гэсэн уриаг гурван жил тууштай баримталж, нэг ч даваа гарагийг тоолгүй өнгөрөөсөн ган тэвчээрийг нь үнэлэн алтан медаль олгов. Шагналаа маргааш ирж авна уу.',
    place: 'Буйдан дээрээс',
    role: 'Хойшлуулагчдын холбоо',
  },
  onway: {
    ...base,
    subtitle: '«5 минутын дараа очно» шагнал',
    salutation: 'Эрхэм замдаа яваа',
    body: 'Орондоо хөрвөөж хэвтэхдээ «замдаа явж байна, 5 минутын дараа очно» гэж өөртөө бүрэн итгэлтэй бичиж, найзуудаа хоёр цаг хүлээлгэдэг гайхамшигт чадварыг нь үнэлэн энэхүү өргөмжлөлийг гардуулав.',
    place: 'Орноосоо шууд',
    role: 'Хүлээсээр байгаа найз',
  },
}
