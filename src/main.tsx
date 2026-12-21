import { Attachment, picture } from './Photo'
import { MessageCircle } from 'lucide-react'
import { useEffect, useRef, useState, useMemo } from 'react'

import {
  Settings as Gear,
  MapPin,
  Scale,
  Store,
  ClipboardList,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Camera,
  Info,
  Check,
  Database,
} from 'lucide-react'
import {
  type Product,
  type Data,
  type Market,
  type Entry,
  readStore,
  saveStore,
  mid,
  pid,
  dayIndex,
  days,
  dateText,
  match,
  norm,
  tl,
  groups,
  validPrice,
  outlier,
  updatePrices,
  iso,
} from './model.ts'
import { decimal, refresh, apply } from './api.ts'
import { Complaints } from './Complaints'
import { native, plugin } from './platform'
import { smart } from './engine'
import {
  SearchBox,
  Choices,
  Sheet,
  ProductRows,
  Comparison,
  Markets,
  Audit,
  marketSort,
  MarketName,
} from './UI'
import { Settings, Sources, Report, CameraPanel } from './Panels'

const titles: Record<string, string> = {
  market: 'Pazar yeri seç',
  product: 'Ürün seç',
  district: 'İlçe seç',
  settings: 'Ayarlar',
  hal: 'Belediye verileri',
  info: 'Kaynaklar ve gizlilik',
  report: 'Resmî çıktı',
  camera: 'Fotoğraf Ekle',
  confirm: 'Onay',
  typo: 'Fiyatı doğrula',
  review: 'Fiyatı doğrula',
}
export function App() {
  const [loading, wait] = useState(false),
    [messageApi, status] = useState('')
  const lock = useRef(false)
  async function sync() {
    if (lock.current) return
    lock.current = true
    wait(true)
    try {
      const r = await refresh()
      setData((d) => apply(d, r))
      status(
        'Son sorgu · ' +
          new Date().toLocaleTimeString('tr-TR') +
          ' · ' +
          [r.veg, r.fish, r.places]
            .map(
              (x, i) =>
                ['Sebze ve meyve', 'Balık', 'Pazarlar'][i] +
                (x.length ? ' ' + x.length + ' satır' : ' alınamadı, önceki liste korundu'),
            )
            .join(' · '),
      )
    } finally {
      lock.current = false
      wait(false)
    }
  }
  const [d, setData] = useState(readStore),
    [tab, setTab] = useState(0),
    [group, setGroup] = useState('Tümü'),
    [query, setQuery] = useState(''),
    [search, setSearch] = useState(''),
    [price, setPrice] = useState(''),
    [product, setProduct] = useState(''),
    [market, setMarket] = useState(''),
    [now, setNow] = useState(dayIndex)
  const [panels, setPanels] = useState<string[]>([]),
    [toast, setToast] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [selected, setSelected] = useState<Entry>(),
    [saved, setSaved] = useState<Entry>(),
    [storage, setStorage] = useState(true)
  const task = useRef<() => void>(() => {}),
    timer = useRef(0),
    input = useRef<HTMLInputElement>(null),
    generation = useRef(0)
  const [photo, attach] = useState('')
  const saving = useRef(false)
  const panel = panels.at(-1) || ''
  const ms = useMemo(() => marketSort(d.markets, d, now), [d.markets, d.district, d.favorites, now])
  const m = ms.find((x) => mid(x) === market),
    p = d.products.find((x) => pid(x) === product)
  const value = decimal(price),
    good = validPrice(value) && /^\d{1,8}([.,]\d{1,2})?$/.test(price)
  const draft =
    p && m && good
      ? { p, m, at: Date.now(), price: value, id: 'draft', photo: photo || undefined }
      : undefined
  const current =
    saved &&
    d.entries.some((e) => e.id === saved.id) &&
    draft &&
    saved.price === draft.price &&
    saved.p === draft.p &&
    saved.m === draft.m
      ? saved
      : undefined
  const products = useMemo(
    () =>
      d.products.filter(
        (x) => (group === 'Tümü' || x.group === group) && norm(x.name).includes(norm(query)),
      ),
    [d.products, group, query],
  )
  const active = p ?? products[0] ?? d.products[0]
  const reference = active.source === 'Referans'
  const change = (patch: Partial<Data>) => setData((old) => ({ ...old, ...patch }))
  const notify = (s: string) => {
    setToast(s)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 3400)
  }
  function open(name: string) {
    const next = [...panels, name]
    history.pushState({ panels: next }, '')
    setPanels(next)
    setSearch('')
    setBusy(false)
    generation.current++
  }
  function close() {
    history.back()
  }
  function dismiss() {
    if (panels.length) history.go(-panels.length)
  }
  function ask(s: string, run: () => void, typo = false) {
    task.current = run
    setMessage(s)
    open(typo ? 'typo' : 'confirm')
  }
  function report(e?: Entry) {
    if (e?.id === 'draft' && outlier(e.p, e.price)) {
      setSelected(e)
      setMessage(
        'Yazım hatası olabilir mi? Girdiğiniz ' +
          tl(e.price) +
          ' / ' +
          e.p.unit +
          ' fiyatıyla dilekçe oluşturulsun mu?',
      )
      open('review')
      return
    }
    setSelected(e)
    open('report')
  }
  function reset() {
    setMarket('')
    setProduct('')
    attach('')
    setPrice('')
    setSaved(undefined)
  }
  function navigate(t: number) {
    setTab(t)
    window.scrollTo(0, 0)
  }
  function chooseProduct(x: Product) {
    setProduct(pid(x))
    setSaved(undefined)
    if (panel) close()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function chooseMarket(x: Market) {
    setMarket(mid(x))
    setSaved(undefined)
    if (panel) close()
    else {
      attach('')
      setPrice('')
      navigate(0)
    }
  }
  function record() {
    if (current) {
      attach('')
      setPrice('')
      setSaved(undefined)
      input.current?.focus()
      return
    }
    if (!m) return open('market')
    if (!p) return open('product')
    if (!draft) {
      notify('Geçerli bir fiyat girin. Örneğin 45,50 TL.')
      input.current?.focus()
      return
    }
    const save = async () => {
      if (saving.current) return
      saving.current = true
      try {
        const entry = {
          ...draft,
          id: globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random(),
          at: Date.now(),
        }
        if (photo) {
          entry.photo = 'entry:' + entry.id
          await picture(entry.photo, photo)
        }
        setData((prev) => ({ ...prev, entries: [entry, ...prev.entries] }))
        setSaved(entry)
        notify('Bildirim eklendi.')
      } catch {
        notify('Fotoğraf saklanamadı. Yer açıp tekrar deneyin.')
      } finally {
        saving.current = false
      }
    }
    if (outlier(p, value))
      ask(
        'Yazım hatası olabilir mi? ' +
          tl(value) +
          ' / ' +
          p.unit +
          ' girdiniz. Örneğin 400 TL yerine 40 TL mi? Fiyatı doğrulayıp kaydedin.',
        save,
        true,
      )
    else save()
  }
  useEffect(() => {
    document.documentElement.dataset.theme = d.dark ? 'night' : 'day'
    setStorage(saveStore(d))
  }, [d])
  useEffect(() => {
    history.replaceState({ panels: [] }, '')
    const handle = () => {
      const next: string[] = history.state?.panels || []
      generation.current++
      setBusy(false)
      setSearch('')
      // Never replay a previous destructive confirmation via browser forward.
      setPanels((old) => (next.length < old.length ? old.slice(0, next.length) : old))
    }
    window.addEventListener('popstate', handle)
    const back = native
      ? plugin('App')?.addListener('backButton', () => {
          if (history.state?.panels?.length) history.back()
          else plugin('App').minimizeApp()
        })
      : null
    const refresh = () => setNow(dayIndex())
    const id = setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    const online = () => void sync()
    online()
    window.addEventListener('online', online)
    const interval = setInterval(online, 3600000)
    return () => {
      window.removeEventListener('popstate', handle)
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(interval)
      window.removeEventListener('online', online)
      if (back) Promise.resolve(back).then((x) => x.remove())
    }
  }, [])
  const districtList = [...new Set(d.markets.map((x) => x.district))].sort((a, b) =>
    a.localeCompare(b, 'tr'),
  )
  const choices = search.trim()
    ? [
        ...new Set([
          ...match(d.products, search),
          ...d.products.filter((p) => norm(p.name).includes(norm(search))),
        ]),
      ]
    : d.products
  const token = generation.current
  async function find() {
    setBusy(true)
    const x = await smart(d.products, search)
    if (token !== generation.current) return
    setBusy(false)
    if (x) chooseProduct(x)
    else notify('Ürün bulunamadı. Daha kısa bir ad deneyin.')
  }
  return (
    <>
      <div id="app" className="max-w-[430px] mx-auto min-h-[100dvh]">
        <header>
          <div className="toolbar">
            <img className="logo" src="./icon-192.png" alt="" />
            <h1>İZPA</h1>
            <button
              className="district"
              aria-label={'İlçe seç, ' + d.district}
              onClick={() => open('district')}
            >
              <MapPin size={15} />
              <span className="truncate">{d.district}</span>
              <ChevronDown size={14} />
            </button>
            <button aria-label="Ayarlar" className="icon" onClick={() => open('settings')}>
              <Gear size={22} />
            </button>
          </div>
        </header>
        <main>
          {!storage && (
            <p role="alert" className="warn">
              Cihaza kaydedilemiyor. Bu oturumu kapatmadan JSON yedeği alın.
            </p>
          )}
          {tab === 0 ? (
            <>
              <div className="status">
                <span className="truncate">{d.district}</span>
                <span className="dot" /> <span>{days[now]}</span>
                <button className="date" onClick={() => open('hal')}>
                  <CalendarDays size={14} />
                  Hal · {dateText(active.date)}
                  <ChevronDown size={13} />
                </button>
              </div>
              <section className="card quick">
                <div className="hero">
                  <div>
                    <h2>Fiyat kontrolü</h2>
                    <p>
                      Hal ve tezgâh fiyatını
                      <br />
                      karşılaştır.
                    </p>
                  </div>
                </div>
                <div className="form">
                  <div>
                    <label>Pazar yeri</label>
                    <button className="field full" onClick={() => open('market')}>
                      <Store className="blue" size={19} />
                      <span className={'grow truncate ' + (m ? '' : 'hint')}>
                        {m?.name || 'Pazar yeri seç'}
                      </span>
                      <ChevronDown size={17} />
                    </button>
                  </div>
                  <div className="priceRow">
                    <div>
                      <label>Ürün</label>
                      <button className="field full" onClick={() => open('product')}>
                        <span className={'truncate grow ' + (p ? '' : 'hint')}>
                          {p?.name || 'Ürün seç'}
                        </span>
                        <ChevronDown size={16} />
                      </button>
                    </div>
                    <div>
                      <label htmlFor="price">Fiyat (TL)</label>
                      <div className="field money">
                        <input
                          id="price"
                          ref={input}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          maxLength={11}
                          placeholder="0,00"
                          value={price}
                          onChange={(e) => {
                            setPrice(e.target.value.trim())
                            setSaved(undefined)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.currentTarget.blur()
                              record()
                            }
                          }}
                        />
                        <span>₺</span>
                      </div>
                    </div>
                    <button className="scan" onClick={() => open('camera')}>
                      <Camera size={21} />
                      Fotoğraf Ekle
                    </button>
                  </div>
                  {photo && <Attachment photo={photo} clear={current ? undefined : () => attach('')} />}
                  {p && !draft && (
                    <p className="unit">
                      {p.name} · {rangeInline(p)} / {p.unit} · {p.source}
                    </p>
                  )}
                  {draft && (
                    <Comparison e={current || draft} d={d} info={() => open('info')} report={report} />
                  )}
                  <button className="primary action" onClick={record}>
                    {current ? (
                      <>
                        <Check />
                        Kaydedildi · Yeni fiyat gir
                      </>
                    ) : draft ? (
                      <>
                        <Check />
                        Bildirimi Kaydet
                      </>
                    ) : (
                      <>
                        <Scale />
                        Fiyatı Karşılaştır
                      </>
                    )}
                  </button>
                </div>
              </section>
              {reference ? (
                <button className="notice" onClick={() => open('hal')}>
                  <Info size={18} />
                  <span>Başlangıç referansı · {loading ? 'Güncelleniyor…' : 'API durumunu gör'}</span>
                  <ChevronRight size={17} />
                </button>
              ) : (
                <button className="notice" onClick={() => open('hal')}>
                  <Database size={16} />
                  {active.source} ·{' '}
                  {active.date === iso() ? 'Bugünün hal verisi' : 'Hal tarihi ' + dateText(active.date)}
                  {d.products.some((x) => x.source === 'Referans') ? ' · Kısmen referans' : ''}
                  <ChevronRight size={16} />
                </button>
              )}
              <div className="between listTitle">
                <h2>Hal fiyatları</h2>
                <small>{products.length} ürün</small>
              </div>
              <SearchBox value={query} set={setQuery} hint="Ürün ara" />
              <Choices items={['Tümü', ...groups]} value={group} set={setGroup} />
              <ProductRows items={products} choose={chooseProduct} markSource />
            </>
          ) : tab === 1 ? (
            <Markets
              d={d}
              change={change}
              choose={chooseMarket}
              clear={() =>
                ask('Sepetinizdeki tüm ürünler kaldırılsın mı?', () => change({ basket: {} }))
              }
            />
          ) : tab === 3 ? (
            <div className="pt-4">
              <Complaints notify={notify} />
            </div>
          ) : (
            <>
              <Audit
                d={d}
                change={change}
                report={report}
                remove={(e) =>
                  ask(e.p.name + ' bildirimi ve varsa fotoğrafı silinsin mi?', () => {
                    if (e.photo) void picture(e.photo, null).catch(() => notify('Fotoğraf silinemedi.'))
                    change({ entries: d.entries.filter((x) => x.id !== e.id) })
                  })
                }
                reset={() => navigate(0)}
                info={() => open('info')}
              />
            </>
          )}
        </main>
        <nav aria-label="Ana sekmeler">
          {[Scale, Store, ClipboardList, MessageCircle].map((Icon, i) => (
            <button key={i} aria-current={tab === i ? 'page' : undefined} onClick={() => navigate(i)}>
              <Icon size={23} strokeWidth={tab === i ? 2.4 : 1.9} />
              {['Kontrol', 'Pazarlar', 'Denetim', 'Başvurularım'][i]}
            </button>
          ))}
        </nav>
      </div>
      {panel && (
        <Sheet title={titles[panel]} key={panel} close={close}>
          {panel === 'district' && (
            <>
              <SearchBox value={search} set={setSearch} hint="İlçe ara" />
              <div className="list">
                {districtList
                  .filter((x) => norm(x).includes(norm(search)))
                  .map((x) => (
                    <button
                      className="row"
                      key={x}
                      onClick={() => {
                        if (x !== d.district) {
                          change({ district: x })
                          reset()
                        }
                        close()
                      }}
                    >
                      <MapPin size={18} />
                      <span className="grow">{x}</span>
                      {x === d.district && <Check className="blue" />}
                    </button>
                  ))}
              </div>
              <button className="secondary" onClick={() => open('hal')}>
                Pazar verilerini güncelle
              </button>
            </>
          )}
          {panel === 'market' && (
            <>
              <SearchBox value={search} set={setSearch} hint={d.district + ' içinde pazar ara'} />
              <div className="list">
                {ms
                  .filter((x) => norm(x.name + ' ' + x.address).includes(norm(search)))
                  .map((x) => (
                    <button key={mid(x)} className="row" onClick={() => chooseMarket(x)}>
                      <Store size={19} />
                      <MarketName m={x} />
                      {x === m ? <Check /> : <ChevronRight size={17} />}
                    </button>
                  ))}
              </div>
              <p>Günler haftalık takvime göredir. Seçili ilçe: {d.district}.</p>
            </>
          )}
          {panel === 'product' && (
            <>
              <SearchBox value={search} set={setSearch} hint="Ürün veya etiket metni ara" />
              {search && (
                <button className="secondary" disabled={busy} onClick={find}>
                  {busy ? 'Eşleştiriliyor…' : 'En yakın ürünü seç'}
                </button>
              )}
              <ProductRows items={choices} choose={chooseProduct} markSource />
            </>
          )}
          {panel === 'settings' && (
            <Settings
              d={d}
              change={change}
              notify={notify}
              go={open}
              ask={(s, run) =>
                ask(s, () => {
                  run()
                  reset()
                })
              }
            />
          )}
          {panel === 'hal' && (
            <>
              <h3>İzmir Açık Veri API</h3>
              <p>
                Uygulama açılışta ve saatte bir güncellemeyi dener. Bülten yoksa son yedi güne bakar.
                Bağlantı kesilirse kayıtlı liste korunur.
              </p>
              {groups.map((g) => {
                const list = d.products.filter((p) => p.group === g)
                const p = list[0]
                return (
                  <div className="between" key={g}>
                    <b>{g}</b>
                    <span>
                      {p?.source} · {dateText(p?.date || '')}
                    </span>
                  </div>
                )
              })}
              <p>
                Pazarlar · {d.markets.length} yer · {d.marketAPI ? 'API' : 'Kayıtlı liste'}
              </p>
              <p>{loading ? 'Kontrol ediliyor…' : messageApi}</p>
              <button className="primary" disabled={loading} onClick={() => void sync()}>
                Şimdi güncelle
              </button>
            </>
          )}
          {panel === 'camera' && (
            <CameraPanel
              fill={(src) => {
                if (generation.current !== token) return
                attach(src)
                setSaved(undefined)
                close()
                notify('Fotoğraf eklendi. Kaydetmeden önce fiyatı kontrol et.')
              }}
            />
          )}
          {panel === 'report' && <Report entry={selected} d={d} notify={notify} />}
          {panel === 'info' && <Sources />}
          {panel === 'review' && (
            <>
              <p>{message}</p>
              <div className="two">
                <button className="secondary" onClick={close}>
                  Vazgeç
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    history.replaceState({ panels: ['report'] }, '')
                    setPanels(['report'])
                  }}
                >
                  Taslağı aç
                </button>
              </div>
            </>
          )}
          {(panel === 'confirm' || panel === 'typo') && (
            <>
              <p>{message}</p>
              <div className="two">
                <button className="secondary" onClick={close}>
                  Vazgeç
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    task.current()
                    dismiss()
                  }}
                >
                  {panel === 'typo' ? 'Evet, kaydet' : 'Onayla'}
                </button>
              </div>
            </>
          )}
        </Sheet>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
function rangeInline(p: Product) {
  return tl(p.lo) + ' – ' + tl(p.hi)
}
