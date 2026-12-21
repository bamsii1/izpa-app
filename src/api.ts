import {
  type Data,
  type Product,
  type Group,
  type Market,
  days,
  shortDays,
  initial,
  iso,
  validDate,
  validPrice,
  pid,
  mid,
  norm,
} from './model.ts'
export function decimal(s: string) {
  let n = s.trim().replace(/\s|₺|TL/gi, '')
  if (n.includes(',')) n = n.replace(/\./g, '').replace(',', '.')
  return /^\d+(\.\d{1,6})?$/.test(n) ? Number(n) : NaN
}
export function marketDays(s: string) {
  const words = norm(s).split(' ')
  if (words.join(' ').includes('her gun')) return [1, 2, 3, 4, 5, 6, 0]
  return days
    .map((_, i) => i)
    .filter((i) =>
      words.some(
        (w) =>
          w === norm(days[i]) ||
          w === norm(shortDays[i]) ||
          w === String(i || 7) ||
          w === norm(days[i]) + 'lari' ||
          w === norm(days[i]) + 'leri',
      ),
    )
}
function classify(name: string, category: string, fallback: Group): Group {
  const type = norm(category)
  if (/balik|deniz|su urun|kultur|avcilik/.test(type)) return 'Balık'
  if (type.includes('meyve') && !type.includes('sebze')) return 'Meyve'
  if (type.includes('sebze') && !type.includes('meyve')) return 'Sebze'
  const n = norm(name)
  if (
    /hamsi|cinekop|istavrit|levrek|mezgit|kefal|cipura|palamut|sardal|barbun|somon|karides|uskumru/.test(
      n,
    )
  )
    return 'Balık'
  if (
    /\b(erik|cilek|seftali|kayisi|karpuz|kavun|kivi|kiraz|uzum|incir|elma|muz|armut|limon|nar|portakal|mandalina|ananas|greyfurt|avokado|ayva|hurma)\b/.test(
      n,
    )
  )
    return 'Meyve'
  return initial.products.find((p) => norm(p.name) === n)?.group ?? fallback
}
function rows(raw: any): any[] {
  if (!raw || typeof raw !== 'object') return []
  if (Array.isArray(raw)) return raw.flatMap((x) => x?.properties ?? x ?? [])
  return Object.values(raw).flatMap(rows)
}
function fields(row: any) {
  const obj = Object.fromEntries(
    Object.entries(row || {}).map(([k, v]) => [norm(k).replaceAll(' ', ''), String(v ?? '').trim()]),
  )
  return (...names: string[]) => names.map((n) => obj[n]).find(Boolean) || ''
}
export function prices(raw: any, date: string, fish: boolean) {
  const out = new Map<string, Product>()
  const meta = fields(raw)
  const published = meta('bultentarihi', 'tarih', 'fiyattarihi')
  for (const row of rows(raw)) {
    const get = fields(row),
      name = get('maladi', 'urunadi', 'adi'),
      u = norm(get('birim', 'birimadi')),
      lo = decimal(get('asgariucret', 'enaz', 'minimumfiyat')),
      hi = decimal(get('azamiucret', 'encok', 'maksimumfiyat'))
    const unit = ['kg', 'kilo', 'kilogram'].includes(u)
      ? 'kg'
      : ['ad', 'adet', 'tane'].includes(u)
        ? 'adet'
        : u
    const stamp = (get('tarih', 'fiyattarihi') || published).split(/[T ]/)[0] || date
    const day = stamp.includes('.')
      ? stamp
          .split('.')
          .reverse()
          .map((s) => s.padStart(2, '0'))
          .join('-')
      : stamp
    if (
      !norm(name) ||
      name.length > 300 ||
      !unit ||
      unit.length > 30 ||
      !validDate(day) ||
      day > date ||
      !validPrice(lo) ||
      !validPrice(hi) ||
      hi < lo
    )
      continue
    const p: Product = {
      name,
      unit,
      lo,
      hi,
      date: day,
      source: 'API',
      group: fish ? 'Balık' : classify(name, get('maltipadi', 'malturu'), 'Sebze'),
    }
    out.set(pid(p), p)
  }
  return [...out.values()]
}
export function markets(raw: any) {
  const out = new Map<string, Market>()
  for (const row of rows(raw)) {
    const g = fields(row),
      name = g('adi', 'pazaradi', 'pazaryeriadi', 'ad'),
      district = g('ilce', 'ilceadi')
        .toLocaleLowerCase('tr')
        .replace(/^./, (c) => c.toLocaleUpperCase('tr'))
    if (!district || !name || name.length > 300 || district.length > 100) continue
    const address = (
      g('adres') ||
      [g('mahalle', 'mahalleadi'), g('yol', 'sokak'), g('kapino')].filter(Boolean).join(', ')
    ).slice(0, 500)
    const m = {
      name,
      district,
      address,
      days: marketDays(g('gun', 'gunu', 'gunler', 'pazargunu', 'kuruldugugun', 'aciklama')),
    }
    const old = out.get(mid(m))
    if (old) m.days = [...new Set([...old.days, ...m.days])]
    out.set(mid(m), m)
  }
  return [...out.values()]
}
async function request(path: string) {
  const route =
    location.protocol === 'file:' || (window as any).Capacitor?.isNativePlatform?.()
      ? 'https://openapi.izmir.bel.tr/api/ibb/'
      : './izmir-api/'
  const res = await fetch(route + path, { signal: AbortSignal.timeout(9000), cache: 'no-store' })
  if (!res.ok) {
    if (res.status === 404) return []
    throw Error()
  }
  return res.status === 204 ? [] : res.json()
}
export async function latest(fish: boolean, fetcher = request) {
  for (let offset = 0; offset < 7; offset++) {
    const day = iso(Date.now() - offset * 86400000)
    const raw = await fetcher('halfiyatlari/' + (fish ? 'balik' : 'sebzemeyve') + '/' + day)
    const list = prices(raw, day, fish)
    if (list.length) return list
  }
  return []
}
export async function refresh() {
  const [veg, fish, places] = await Promise.all([
    latest(false).catch(() => []),
    latest(true).catch(() => []),
    request('cbs/pazaryerleri')
      .then(markets)
      .catch(() => []),
  ])
  return { veg, fish, places }
}
export function apply(d: Data, r: Awaited<ReturnType<typeof refresh>>) {
  const replace = (fish: boolean, list: Product[]) => {
    const prior = d.products.filter((x) => (x.group === 'Balık') === fish)
    if (!list.length || prior.some((p) => p.source === 'API' && p.date > list[0].date)) return prior
    const keys = new Set(list.map(pid))
    return [...list, ...prior.filter((p) => d.basket[pid(p)] && !keys.has(pid(p)))]
  }
  const products = [
    ...new Map([...replace(false, r.veg), ...replace(true, r.fish)].map((p) => [pid(p), p])).values(),
  ]
  const markets = r.places.length ? r.places : d.markets
  return {
    ...d,
    products,
    markets,
    marketAPI: !!r.places.length || d.marketAPI,
    district: markets.some((m) => m.district === d.district) ? d.district : markets[0].district,
  }
}
