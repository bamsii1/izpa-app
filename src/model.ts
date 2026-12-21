export const districts='Aliağa,Balçova,Bayındır,Bayraklı,Bergama,Beydağ,Bornova,Buca,Çeşme,Çiğli,Dikili,Foça,Gaziemir,Güzelbahçe,Karabağlar,Karaburun,Karşıyaka,Kemalpaşa,Kınık,Kiraz,Konak,Menderes,Menemen,Narlıdere,Ödemiş,Seferihisar,Selçuk,Tire,Torbalı,Urla'.split(',')
export const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
export const shortDays = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
export const groups = ['Sebze', 'Meyve', 'Balık'] as const
export type Group = (typeof groups)[number]
export type Product = {
  name: string
  unit: string
  lo: number
  hi: number
  date: string
  group: Group
  source: 'Referans' | 'Arşiv' | 'JSON' | 'API'
}
export type Market = { name: string; district: string; address: string; days: number[] }
export type Entry = { photo?:string; id: string; at: number; p: Product; m: Market; price: number }
export type Data = {
  v: 1
  products: Product[]
  markets: Market[]
  district: string
  favorites: string[]
  basket: Record<string, number>
  entries: Entry[]
  threshold: number
  dark: boolean
  marketAPI: boolean
}
export const labels = ['Normal Aralık', 'Sınırda', 'Denetim Önceliği']
export const norm = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
export const pid = (p: Product) => [norm(p.name), p.unit].join('|')
export const mid = (m: Market) => [norm(m.district), norm(m.name)].join('|')
export const iso = (at = Date.now()) => new Date(at + 10800000).toISOString().slice(0, 10)
export const dayIndex = () => new Date(iso()).getUTCDay()
export const dateText = (s: string) => (s ? s.split('-').reverse().join('.') : 'Tarih yok')
export const tl = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺'
export const range = (p: Product) => tl(p.lo).slice(0, -2) + ' – ' + tl(p.hi)
export const pct = (n: number) =>
  (n < 0 ? '−' : n > 0 ? '+' : '') +
  '%' +
  Math.abs(n).toLocaleString('tr-TR', { maximumFractionDigits: 1 })
export const diff = (e: Entry) => (100 * (e.price - e.p.hi)) / e.p.hi
export const cap = (p: Product, t: number) => (p.hi * (100 + t)) / 100
export const level = (e: Entry, t: number) => (e.price > cap(e.p, t) ? 2 : e.price > e.p.hi ? 1 : 0)
export const outlier = (p: Product, x: number) => x > 5 * p.hi || x < p.lo / 5
export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
export function bucket<T>(xs: T[], key: (item: T) => string) {
  const result = new Map<string, T[]>()
  for (const x of xs) {
    const k = key(x)
    if (!result.has(k)) result.set(k, [])
    result.get(k)!.push(x)
  }
  return Array.from(result.values())
}
export function stats(entries: Entry[], t: number) {
  const byMarket = bucket(entries, (e) => mid(e.m))
    .map((es) => ({
      name: es[0].m.name,
      district: es[0].m.district,
      gap: avg(es.map(diff)),
      count: es.filter((e) => level(e, t) === 2).length,
    }))
    .sort((a, b) => b.gap - a.gap)
  const byProduct = bucket(entries, (e) => pid(e.p))
    .map((es) => ({
      name: es[0].p.name + ' / ' + es[0].p.unit,
      hal: avg(es.map((e) => e.p.hi)),
      price: avg(es.map((e) => e.price)),
      gap: avg(es.map(diff)),
    }))
    .sort((a, b) => b.gap - a.gap)
  return {
    byProduct,
    byMarket,
    total: entries.length,
    high: entries.filter((e) => level(e, t) === 2).length,
    gap: avg(entries.map(diff)),
  }
}
export function basketTotals(d: Data) {
  let lo = 0,
    hi = 0,
    missing = 0,
    price = 0,
    count = 0,
    covered = 0
  const week = iso(Date.now() - 6 * 86400000)
  for (const p of d.products) {
    const n = d.basket[pid(p)]
    if (!n) continue
    count++
    lo += n * p.lo
    hi += n * p.hi
    const es = d.entries.filter(
      (e) =>
        (d.district==='Tümü'||e.m.district === d.district) && pid(e.p) === pid(p) && iso(e.at) >= week && iso(e.at) <= iso(),
    )
    if (es.length) {
      price += n * avg(es.map((e) => e.price))
      covered += n * p.hi
    } else missing++
  }
  return { lo, hi, missing, price, count, covered, limit: (hi * (100 + d.threshold)) / 100 }
}
export function match(products: Product[], q: string) {
  const words = norm(q)
    .split(' ')
    .filter(
      (w) =>
        w.length >= 1 &&
        !/^\d+$/.test(w) &&
        !['taze', 'yerli', 'organik', 'kg', 'adet', 'tl', 'kilo', 'dogal'].includes(w),
    )
  const rank = (p: Product) =>
    norm(p.name)
      .split(' ')
      .reduce(
        (n, w) =>
          n +
          (words.includes(w)
            ? 10
            : words.some((x) => w.startsWith(x) || (w.length >= 3 && x.startsWith(w)))
              ? 4
              : -1),
        0,
      )
  return products
    .map((p) => ({ p, score: rank(p) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.p)
}
export const activeProducts = (a: Product[], b: Product[], auto = false) => {
  const groupsIn = new Set(b.map((p) => p.group))
  const map = new Map(
    a.filter((p) => auto || p.source !== 'Referans' || !groupsIn.has(p.group)).map((p) => [pid(p), p]),
  )
  for (const p of b) {
    const old = map.get(pid(p))
    if (!auto || !old || old.date < p.date || (old.source === 'Referans' && p.date === old.date))
      map.set(pid(p), p)
  }
  return Array.from(map.values()).sort(
    (x, y) => Number(x.source === 'Referans') - Number(y.source === 'Referans'),
  )
}
export function updatePrices(d: Data, ps: Product[], auto = false): Data {
  const products = activeProducts(d.products, ps, auto)
  // Keep basket items even if a source no longer lists that variety.
  for (const p of d.products)
    if (d.basket[pid(p)] && !products.some((x) => pid(x) === pid(p))) products.push(p)
  return { ...d, products }
}
const seed: [string, number, number, Group?, string?][] = [
  ['Domates Salkım', 40, 90],
  ['Salatalık', 30, 80],
  ['Patates', 24, 40],
  ['Kuru Soğan', 20, 35],
  ['Sivri Biber', 35, 90],
  ['Havuç', 15, 40],
  ['Marul', 50, 80, 'Sebze', 'adet'],
  ['Domates Sera', 50, 100],
  ['Ispanak', 20, 50],
  ['Taze Kabak', 40, 120],
  ['Uzun Patlıcan', 50, 150],
  ['Elma Golden', 20, 40, 'Meyve'],
  ['Portakal', 10, 50, 'Meyve'],
  ['Mandalina', 10, 30, 'Meyve'],
  ['Limon Lamas', 20, 40, 'Meyve'],
  ['Armut Deveci', 20, 55, 'Meyve'],
  ['Yerli Muz', 50, 80, 'Meyve'],
  ['Nar', 20, 70, 'Meyve'],
  ['Hamsi (Deniz)', 46.7, 200, 'Balık'],
  ['Levrek (Kültür)', 300, 570, 'Balık'],
  ['Sardalya (Deniz)', 53.3, 106.7, 'Balık'],
  ['Çipura (Deniz)', 550, 1000, 'Balık'],
]
const locations: [string, string, string, number[]][] = [
  ['Konak', 'Hatay Pazarı', '183 Sokak No. 1/1-A', [1, 4]],
  ['Konak', 'Alsancak Pazarı', '1456 Sokak', [0]],
  ['Konak', 'Toros Pazarı', '2737 Sokak No. 42/2', [5]],
  ['Konak', 'Beştepeler Pazarı', '628 Sokak', [0]],
  ['Konak', 'Kahramanlar Pazarı', 'Nevzat Güzelırmak Sokak', [5]],
  ['Güzelbahçe', 'Kültür Merkezi Kapalı Pazaryeri', 'Yalı Mahallesi, Kültür Merkezi', [2]],
  ['Güzelbahçe', 'Kahramandere Pazarı', 'Kahramandere Mahallesi', [6]],
  ['Güzelbahçe', 'Yelki Pazarı', 'Yelki Mahallesi, 2251 Sokak', [6]],
  ['Balçova', 'Kapalı Pazaryeri', 'Teleferik Mahallesi, Özsağlık Sokak', [3, 6]],
  ['Balçova', 'Üçkuyular Pazarı', 'İkiztepe, viyadük altı', [0]],
  ['Bornova', 'Özkanlar Pazarı', 'Bornova Viyadük Altı', [6]],
  ['Bornova', 'Merkez Kapalı Pazaryeri', 'Ergene Mahallesi', [3, 0]],
  ['Bornova', 'Evka 3 Pazarı', 'Evka 3 Mahallesi', [4]],
  ['Bornova', 'Doğanlar Pazarı', 'Doğanlar Mahallesi', [2]],
  ['Karşıyaka', 'Bostanlı Pazarı', 'Hasan Ali Yücel Bulvarı No. 58', [3]],
  ['Karşıyaka', 'Şemikler Pazarı', '6418 Sokak No. 15', [2, 6]],
  ['Karşıyaka', 'Çok Katlı Pazaryeri', '1851/10 Sokak No. 3', [0, 2]],
  ['Buca', 'Şirinyer Pazarı', '504 Sokak, Menderes Caddesi', [3, 0]],
  ['Buca', 'Kuruçeşme Pazarı', '203/37 Sokak', [0]],
  ['Buca', 'Barış Pazarı', 'Adnan Kahveci Caddesi', [6]],
  ['Narlıdere', 'Merkez Pazarı', 'Çamtepe Mahallesi, Canlar Sokak', [3, 0]],
  ['Bayraklı', 'Yeni Girne Pazarı', 'Soğukkuyu Mahallesi, Girne Bulvarı', [5, 0]],
  ['Çiğli', 'Maltepe Pazarı', '8090/2 Sokak', [2]],
  ['Urla', 'Urla Çok İşlevli Pazaryeri', 'Yaka Mahallesi, Erdoğan Ker Caddesi', [5]],
]
export const initial: Data = {
  v: 1,
  district: 'Tümü',
  dark: false,
  threshold: 50,
  marketAPI: false,
  basket: {},
  favorites: [],
  entries: [],
  markets: locations.map(([district, name, address, days]) => ({ district, name, address, days })),
  products: seed.map(([name, lo, hi, group = 'Sebze', unit = 'kg']) => ({
    name,
    lo,
    hi,
    group,
    unit,
    source: 'Referans',
    date: group === 'Balık' ? '2026-11-13' : '2026-12-21',
  })),
}
export const validPrice = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 1e7
export function validDate(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  )
}
export function restore(s: string): Data {
  const d: Data = JSON.parse(s, (k, v) => (k === 'source' && v === 'CSV' ? 'Arşiv' : v))
  if (d.marketAPI === undefined) d.marketAPI = false
  const str = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300
  const product = (p: Product) =>
    str(p.name) &&
    str(p.unit) &&
    !!norm(p.name) &&
    validPrice(p.lo) &&
    validPrice(p.hi) &&
    p.hi >= p.lo &&
    groups.includes(p.group) &&
    ['Referans', 'Arşiv', 'JSON', 'API'].includes(p.source) &&
    (p.date === '' || validDate(p.date))
  const market = (m: Market) =>
    str(m.name) &&
    str(m.district) &&
    typeof m.address === 'string' &&
    m.address.length < 1000 &&
    Array.isArray(m.days) &&
    m.days.every((x) => Number.isInteger(x) && x >= 0 && x < 7)
  if (
    d.v !== 1 ||
    !Array.isArray(d.products) ||
    !d.products.length ||
    !d.products.every(product) ||
    !Array.isArray(d.markets) ||
    !d.markets.every(market) ||
    !d.markets.length || (d.district!=='Tümü'&&!districts.includes(d.district)&&!d.markets.some((m) => m.district === d.district)) ||
    !Array.isArray(d.entries) ||
    !d.entries.every(
      (e) =>
        str(e.id) &&
        Number.isSafeInteger(e.at) &&
        e.at > 0 &&
        e.at < 1e14 &&
        validPrice(e.price) &&
        market(e.m) &&
        product(e.p),
    ) ||
    typeof d.dark !== 'boolean' ||
    typeof d.marketAPI !== 'boolean' ||
    !Number.isInteger(d.threshold) ||
    d.threshold < 20 ||
    d.threshold > 120 ||
    !Array.isArray(d.favorites) ||
    !d.favorites.every((k) => typeof k === 'string' && k.length <= 610) ||
    !d.basket ||
    Array.isArray(d.basket) ||
    typeof d.basket !== 'object' ||
    !Object.entries(d.basket).every(
      ([k, n]) =>
        validPrice(n) &&
        d.products.some((p) => pid(p) === k && Number.isInteger(n * (p.unit === 'kg' ? 2 : 1))),
    ) ||
    new Set(d.entries.map((e) => e.id)).size !== d.entries.length ||
    new Set(d.products.map(pid)).size !== d.products.length ||
    new Set(d.markets.map(mid)).size !== d.markets.length
  )
    throw Error('Geçersiz yedek')
  return d
}
let storageReadFailed = false
export function readStore() {
  try {
    const s = localStorage.getItem('izmir.v1')
    const d = s ? restore(s) : initial
    storageReadFailed = false
    return d
  } catch {
    storageReadFailed = true
    return initial
  }
}
export function saveStore(d: Data) {
  if (storageReadFailed) return false
  try {
    localStorage.setItem('izmir.v1', JSON.stringify(d))
    return true
  } catch {
    return false
  }
}
