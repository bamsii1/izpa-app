import { Attachment } from './Photo'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  X,
  Search,
  ChevronRight,
  MapPin,
  Star,
  Navigation,
  Plus,
  Minus,
  ShoppingBasket,
  Trash2,
  FileText,
  ClipboardList,
  Info,
  Scale,
} from 'lucide-react'
import {
  days,
  shortDays,
  dayIndex,
  mid,
  pid,
  norm,
  tl,
  range,
  pct,
  dateText,
  avg,
  cap,
  labels,
  level,
  diff,
  stats,
  basketTotals,
  type Entry,
  type Product,
  type Data,
  type Market,
} from './model.ts'
import { Produce } from './Produce'
import { BarChart, Bar, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts'
export type Change = (patch: Partial<Data>) => void
export type Notify = (text: string) => void
export function SearchBox({
  value,
  set,
  hint,
}: {
  value: string
  set: (s: string) => void
  hint: string
}) {
  return (
    <div className="field search">
      <Search size={19} />
      <input
        type="search"
        aria-label={hint}
        value={value}
        placeholder={hint}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export function Choices({
  items,
  value,
  set,
  segment = false,
}: {
  items: string[]
  value: string
  set: (x: string) => void
  segment?: boolean
}) {
  return (
    <div className={segment ? 'segment' : 'chips'}>
      {items.map((item) => (
        <button key={item} aria-pressed={item === value} onClick={() => set(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const start = useRef<number | null>(null),
    panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement
    const main = document.getElementById('app')!
    main.inert = true
    document.body.style.overflow = 'hidden'
    panel.current?.focus({ preventScroll: true })
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (e.key === 'Tab' && panel.current) {
        const els = Array.from(
          panel.current.querySelectorAll<HTMLElement>(
            'a,button:not(:disabled),input:not([hidden]),textarea,select',
          ),
        ).filter((el) => el.offsetHeight > 0)
        const first = els[0],
          last = els.at(-1)
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === panel.current)
        ) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      main.inert = false
      document.body.style.overflow = ''
      previous?.focus({ preventScroll: true })
      document.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <div
      className="shade"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div
        className="sheet"
        tabIndex={-1}
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div
          className="sheetHead"
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) return
            start.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerUp={(e) => {
            if (start.current !== null && e.clientY - start.current > 55) close()
            start.current = null
          }}
        >
          <div className="handle" />
          <h2>{title}</h2>
          <button aria-label="Kapat" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        <div className="sheetBody stack">{children}</div>
      </div>
    </div>
  )
}
export function ProductRows({
  items,
  choose,
  markSource,
}: {
  items: Product[]
  choose: (p: Product) => void
  markSource?: boolean
}) {
  return (
    <div className="list">
      {items.length ? (
        items.map((p) => (
          <button key={pid(p)} className="row" onClick={() => choose(p)}>
            <Produce p={p} />
            <span className="grow productName" title={p.name}>
              {p.name} <small>/{p.unit}</small>
              {markSource && (p.date !== items[0]?.date || p.source !== items[0]?.source) && (
                <small className="block">
                  {p.source} · {dateText(p.date)}
                </small>
              )}
            </span>
            <b>{range(p)}</b>
            <ChevronRight size={16} />
          </button>
        ))
      ) : (
        <p className="pad">Eşleşen ürün bulunamadı.</p>
      )}
    </div>
  )
}
export function Comparison({
  e,
  d,
  report,
  info,
}: {
  e: Entry
  d: Data
  report: (e: Entry) => void
  info: () => void
}) {
  const { p, m, price } = e,
    t = d.threshold,
    lvl = level(e, t),
    limit = cap(p, t)
  const pos = (x: number) => (100 * x) / Math.max(limit, price) + '%'
  const records = d.entries.filter((r) => mid(r.m) === mid(m) && pid(r.p) === pid(p))
  return (
    <div className={'result l' + lvl}>
      <div className="between">
        <strong className="tag">{labels[lvl]}</strong>
        <b>{pct(diff(e))} fark</b>
        <button className="icon" aria-label="Fark nasıl hesaplanır?" onClick={info}>
          <Info size={18} />
        </button>
      </div>
      <div
        className="meter"
        style={{
          background:
            'linear-gradient(to right,#147D59 ' +
            pos(p.hi) +
            ',#B9770E ' +
            pos(p.hi) +
            ' ' +
            pos(limit) +
            ',#C0392B ' +
            pos(limit) +
            ')',
        }}
      >
        {[p.lo, p.hi, limit].map((x, i) => (
          <i key={i} style={{ left: pos(x) }} />
        ))}
        <em style={{ left: pos(price) }} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {['Hal taban', 'Hal tavan', 'Makul üst sınır', 'Tezgâh fiyatı'].map((label, i) => (
          <div key={label}>
            <small>{label}</small>
            <strong className="block">{tl([p.lo, p.hi, limit, price][i])}</strong>
          </div>
        ))}
      </div>
      <p>
        {p.source} · {dateText(p.date)} · {p.unit}
      </p>
      {records.length > 0 && (
        <div className="between">
          <p>Bu pazarda ort. {tl(avg(records.map((x) => x.price)))}</p>
          <span className="badge">{records.length} kayıt</span>
        </div>
      )}
      {lvl === 2 && (
        <button className="secondary full" onClick={() => report(e)}>
          <FileText />
          Zabıta Dilekçesi Hazırla
        </button>
      )}
    </div>
  )
}
export function marketSort(ms: Market[], d: Data, today = dayIndex()) {
  const score = (m: Market) => 2 * Number(m.days.includes(today)) + Number(d.favorites.includes(mid(m)))
  return ms
    .filter((m) => d.district==='Tümü'||m.district === d.district)
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, 'tr'))
}
export function MarketName({ m }: { m: Market }) {
  return (
    <div className="grow min-w-0">
      <strong>{m.name}</strong>{' '}
      {m.days.includes(dayIndex()) && <span className="badge green">Bugün Açık</span>}
      <p>
        {m.district} · {m.days.map((i) => days[i]).join(', ') || 'Gün belirtilmemiş'}
      </p>
    </div>
  )
}
export function Markets({
  d,
  change,
  choose,
  clear,
}: {
  d: Data
  change: Change
  choose: (m: Market) => void
  clear: () => void
}) {
  const [tab, setTab] = useState('Pazar Yerleri'),
    [day, setDay] = useState('Tümü'),
    [q, setQ] = useState(''),
    [query, setQuery] = useState('')
  const ms = marketSort(d.markets, d).filter(
    (m) =>
      (day === 'Tümü' || m.days.includes(day === 'Bugün' ? dayIndex() : shortDays.indexOf(day))) &&
      norm(m.name+' '+m.district+' '+m.address).includes(norm(q)),
  )
  const totals = basketTotals(d)
  function step(p: Product, by: number) {
    const b = { ...d.basket },
      id = pid(p)
    b[id] = (b[id] || 0) + by * (p.unit === 'kg' ? 0.5 : 1)
    if (b[id] <= 0) delete b[id]
    change({ basket: b })
  }
  return (
    <div className="stack pt-4">
      <Choices segment items={['Pazar Yerleri', 'Sepetim']} value={tab} set={setTab} />
      {tab === 'Pazar Yerleri' ? (
        <>
          <div className="between">
            <h2>{d.district==='Tümü'?'Tüm ilçeler':d.district+' pazarları'}</h2>
            <span className="badge">{ms.length} pazar</span>
          </div>
          <SearchBox value={q} set={setQ} hint="Pazar veya mahalle ara" />
          <Choices items={['Tümü', 'Bugün', ...shortDays.slice(1), 'Paz']} value={day} set={setDay} />
          {!ms.length && (
            <div className="card pad">
              <p>Bu seçimde pazar bulunamadı. Başka bir gün veya ilçe seçin.</p>
            </div>
          )}
          {ms.map((m) => {
            const key = mid(m),
              fav = d.favorites.includes(key)
            return (
              <div key={key} className="card pad stack">
                <div className="flex items-start">
                  <MarketName m={m} />
                  <button
                    className="icon"
                    aria-pressed={fav}
                    aria-label={fav ? 'Favoriden çıkar' : 'Favoriye ekle'}
                    onClick={() =>
                      change({
                        favorites: fav ? d.favorites.filter((x) => x !== key) : [...d.favorites, key],
                      })
                    }
                  >
                    <Star
                      color={fav ? '#B9770E' : 'currentColor'}
                      fill={fav ? '#faba42' : 'none'}
                      size={21}
                    />
                  </button>
                </div>
                <p className="flex gap-2 items-center">
                  <MapPin size={16} />
                  {m.address || 'Adres belirtilmemiş'} ·{' '}
                  {d.entries.filter((e) => mid(e.m) === key).length} kayıt
                </p>
                <div className="two">
                  <a
                    className="secondary"
                    rel="noopener noreferrer"
                    target="_blank"
                    href={
                      'https://www.google.com/maps/search/?api=1&query=' +
                      encodeURIComponent([m.name, m.address, m.district, 'İzmir'].join(' '))
                    }
                  >
                    <Navigation />
                    Yol Tarifi
                  </a>
                  <button className="primary" onClick={() => choose(m)}>
                    <Plus />
                    Fiyat Gir
                  </button>
                </div>
              </div>
            )
          })}
          <p>
            {d.marketAPI ? 'Belediye API' : 'Başlangıç listesi'} · Açık bilgisi haftalık takvime dayanır.
            Saat ve tatil değişikliklerini yerinde doğrulayın.
          </p>
        </>
      ) : (
        <>
          <div className="card pad stack">
            <div className="between">
              <h2>Haftalık sepet</h2>
              <ShoppingBasket className="blue" />
            </div>
            <p>{d.district==='Tümü'?'Tüm ilçeler':d.district} · Son 7 günün tezgâh ortalamaları</p>
            <div className="between">
              <span>Hal taban – tavan</span>
              <b>
                {tl(totals.lo)} – {tl(totals.hi)}
              </b>
            </div>
            <div className="between">
              <span>Makul üst sınır</span>
              <b>{tl(totals.limit)}</b>
            </div>
            <div className="between blue">
              <strong>{totals.missing ? 'Pazar ara toplamı' : 'Bildirilen pazar toplamı'}</strong>
              <b>{totals.count > totals.missing ? tl(totals.price) : '—'}</b>
            </div>
            {totals.missing > 0 && <p>{totals.missing} ürün için fiyat kaydı bekleniyor.</p>}
            {totals.count === 0 && <p>Sepetine aşağıdan ürün ekleyebilirsin.</p>}
            {totals.covered > 0 && (
              <Chart
                title="Fiyatı bilinen ürünler (₺)"
                data={[{ name: 'Sepet', hal: totals.covered, price: totals.price }]}
              />
            )}
            {d.products.some((p) => d.basket[pid(p)] && p.source === 'Referans') && (
              <p>Toplamda başlangıç referans fiyatı var.</p>
            )}
            {totals.count > 0 && (
              <button className="danger" onClick={clear}>
                <Trash2 />
                Sepeti Temizle
              </button>
            )}
          </div>
          <SearchBox value={query} set={setQuery} hint="Sepete ürün ara" />
          {!d.products.some((p) => norm(p.name).includes(norm(query))) && (
            <p>Aramanıza uygun ürün bulunamadı.</p>
          )}
          <div className="list">
            {d.products
              .filter((p) => norm(p.name).includes(norm(query)))
              .map((p) => (
                <div className="row" key={pid(p)}>
                  <Produce p={p} />
                  <div className="grow truncate">
                    <strong>{p.name}</strong>
                    <small className="block">{range(p)}</small>
                  </div>
                  <div className="stepper">
                    <button
                      aria-label={p.name + ' azalt'}
                      disabled={!d.basket[pid(p)]}
                      onClick={() => step(p, -1)}
                    >
                      <Minus />
                    </button>
                    {(d.basket[pid(p)] || 0).toLocaleString('tr')} {p.unit}
                    <button aria-label={p.name + ' ekle'} onClick={() => step(p, 1)}>
                      <Plus />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  )
}
function Chart({ title, data, counts = false }: { title: string; data: any[]; counts?: boolean }) {
  return (
    <section className="chart">
      <h3>{title}</h3>
      <p>
        {counts ? (
          <>
            <i style={{ background: '#C0392B' }} /> Öncelikli kayıt
          </>
        ) : (
          <>
            <i style={{ background: '#005DA8' }} /> Hal tavanı　
            <i style={{ background: '#0D8F9E' }} /> Tezgâh
          </>
        )}
      </p>
      <ResponsiveContainer width="100%" height={Math.max(105, Math.min(10, data.length) * 52 + 32)}>
        <BarChart
          layout="vertical"
          data={data.slice(0, 10)}
          margin={{ right: 16, left: 0, bottom: 0, top: 8 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tick={{ fontSize: 10, fill: 'var(--sub)' }}
            allowDecimals={!counts}
            domain={[0, (max: number) => Math.max(max, 1)]}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            width={100}
            dataKey="name"
            tickFormatter={(x) => (x.length > 16 ? x.slice(0, 15) + '…' : x)}
            interval={0}
            tick={{ fontSize: 11, fill: 'var(--text)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--soft)' }}
            contentStyle={{ background: 'var(--surface)', color: 'var(--text)', borderRadius: 10 }}
            formatter={(v) => (counts ? String(v) : tl(Number(v)))}
          />
          {counts ? (
            <Bar dataKey="count" name="Öncelikli" fill="#C0392B" radius={[0, 4, 4, 0]} barSize={14} />
          ) : (
            <>
              <Bar dataKey="hal" name="Hal tavanı" fill="#005DA8" radius={[0, 4, 4, 0]} barSize={12} />
              <Bar dataKey="price" name="Tezgâh" fill="#0D8F9E" radius={[0, 4, 4, 0]} barSize={12} />
            </>
          )}
        </BarChart>
      </ResponsiveContainer>
      {data.length > 10 && <small>İlk 10 sonuç gösteriliyor.</small>}
    </section>
  )
}
export function Audit({
  d,
  change,
  reset,
  report,
  remove,
  info,
}: {
  d: Data
  change: Change
  reset: () => void
  report: (e?: Entry) => void
  remove: (e: Entry) => void
  info: () => void
}) {
  const [filter, setFilter] = useState('Tümü')
  const s = stats(d.entries, d.threshold),
    top = s.byMarket[0]
  const es = d.entries.filter(
    (e) => filter === 'Tümü' || labels[level(e, d.threshold)].startsWith(filter),
  )
  return (
    <div className="stack pt-4">
      <section className="card pad">
        <div className="between">
          <h2>Makul fark eşiği</h2>
          <button className="blue" onClick={info}>
            %{d.threshold}
            <Info size={17} />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <small>%20</small>
          <input
            aria-label="Makul fark eşiği"
            type="range"
            min={20}
            max={120}
            step={1}
            value={d.threshold}
            onChange={(e) => change({ threshold: +e.target.value })}
          />
          <small>%120</small>
        </div>
        <p className="note">Fire, nakliye ve perakende kârı için pay bırakır.</p>
      </section>
      <div className="two">
        {['Toplam bildirim', 'Denetim önceliği', 'Ort. fark', 'En yüksek farklı pazar'].map((k, i) => (
          <div className="card kpi" key={k}>
            <small>{k}</small>
            <strong className={i === 1 ? 'red' : ''}>
              {[s.total, s.high, s.total ? pct(s.gap) : '—', top?.name || '—'][i]}
            </strong>
            {i === 3 && top && <small>{pct(top.gap)} ort.</small>}
          </div>
        ))}
      </div>
      {!s.total ? (
        <section className="card empty stack">
          <ClipboardList size={40} className="blue" />
          <h3>Henüz pazar bildirimi girilmedi.</h3>
          <p>Fiyat kontrolü ekledikçe analiz grafikleri burada oluşur.</p>
          <button className="primary" onClick={reset}>
            <Scale />
            Fiyat Kontrol Et
          </button>
        </section>
      ) : (
        <>
          <button className="primary" onClick={() => report()}>
            <FileText />
            Denetim Özeti Hazırla
          </button>
          {d.entries.some(
            (e) =>
              e.p.source === 'Referans' ||
              e.p.date !== new Date(e.at + 10800000).toISOString().slice(0, 10),
          ) && (
            <p>
              Analizde referans veya farklı tarihli hal fiyatı olan kayıtlar var. Öncelik, ihlal tespiti
              anlamına gelmez.
            </p>
          )}
          <div className="card pad">
            <Chart title="Ürün başına ortalama (₺)" data={s.byProduct} />
          </div>
          <div className="card pad">
            <Chart
              title="Pazara göre denetim önceliği"
              counts
              data={[...s.byMarket].sort((a, b) => b.count - a.count)}
            />
          </div>
          <h2>Kayıt geçmişi</h2>
          <Choices
            items={['Tümü', 'Denetim Önceliği', 'Sınırda', 'Normal']}
            value={filter}
            set={setFilter}
          />
          {!es.length && <p>Bu filtrede kayıt yok.</p>}
          {es.map((e) => (
            <section key={e.id} className={'card pad stack l' + level(e, d.threshold)}>
              <div className="between">
                <strong>{e.p.name}</strong>
                <b>
                  {tl(e.price)} / {e.p.unit}
                </b>
              </div>
              <p>
                {e.m.name} · {e.m.district}
                <br />
                {new Date(e.at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}
              </p>
              <p>
                Hal {range(e.p)} · {e.p.source} · {dateText(e.p.date)}
              </p>
              <Attachment photo={e.photo} />
              <div className="between">
                <span className="tag">
                  {labels[level(e, d.threshold)]} {pct(diff(e))}
                </span>
                <button className="blue" onClick={() => report(e)}>
                  <FileText size={16} />
                  Dilekçe
                </button>
                <button className="icon red" aria-label="Kaydı sil" onClick={() => remove(e)}>
                  <Trash2 size={18} />
                </button>
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
