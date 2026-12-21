import { Picker, Attachment, picture } from './Photo'
import { useState, useMemo, useRef, type ReactNode } from 'react'
import {
  Upload,
  Download,
  Sun,
  Moon,
  Trash2,
  Database,
  ChevronRight,
  ShieldCheck,
  Copy,
  Printer,
  Share2,
  Check,
  Camera,
  Image,
  LockKeyhole,
  ExternalLink,
} from 'lucide-react'
import {
  type Data,
  type Entry,
  type Product,
  restore,
  stats,
  diff,
  pct,
  range,
  iso,
  dateText,
  tl,
  level,
  labels,
  updatePrices,
  groups,
  type Group,
  validPrice,
} from './model.ts'
import { Complaints } from './Complaints'
import { sessionKey, setKey, generate, enabled, scan } from './engine'
import { native, download, share, copy, printText } from './platform'
import { Choices, type Change, type Notify } from './UI'
export const portal = 'https://acikveri.bizizmir.com/tr/dataset/'
function FileButton({
  children,
  accept,
  camera = false,
  run,
  disabled = false,
}: {
  children: ReactNode
  accept: string
  camera?: boolean
  run: (f: File) => void
  disabled?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button className="secondary" disabled={disabled} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        hidden
        type="file"
        ref={input}
        accept={accept}
        capture={camera ? 'environment' : undefined}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) run(f)
          e.target.value = ''
        }}
      />
    </>
  )
}
export function CameraPanel({ fill }: { fill: (src: string) => void }) {
  return (
    <>
      <p>
        Ürünü ve tezgâh fiyatını gösteren bir fotoğraf ekle. Kişileri ve özel bilgileri kadraja alma.
      </p>
      <Picker onPick={fill} />
      <p>
        Fotoğraf bildirimle birlikte bu cihazda saklanır. Kamera izni yoksa galeriden seçim yapabilirsin.
        HİM’e göndermek için resmî forma ayrıca ekle.
      </p>
    </>
  )
}
export function Sources() {
  return (
    <>
      <h3>Fark nasıl okunur?</h3>
      <p>
        Fark, tezgâh fiyatının hal tavanına göre yüzde değişimidir. Tavanı aşmayan fiyat normal, tavanla
        seçilen üst sınır arasındaki fiyat sınırda, üstünü aşan fiyat denetim önceliğidir. Makul üst
        sınır, hal tavanına seçilen yüzde eklenerek bulunur.
      </p>
      <p>
        Hal fiyatı toptandır. Fire, nakliye, kalite, birim ve perakende giderleri fark yaratabilir. Eşik
        kişisel bir değerlendirme aracıdır. Bir ihlali kanıtlamaz. Dilekçede aynı tarih, çeşit ve birimi
        doğrulayın.
      </p>
      <h3>Veri kaynakları</h3>
      <p>
        Bağımsız uygulamadır. Perakende fiyatlarını yalnızca siz girersiniz. Başlangıç listesi sınırlıdır
        ve API bağlantısı kurulunca yenilenir. Fiyatın yanındaki bülten tarihini kontrol edin. Tarihsiz
        fiyatlar ayrıca belirtilir.
      </p>
      {[
        [portal + 'sebze-ve-meyve-hal-fiyatlari', 'Sebze ve meyve hal verileri'],
        [portal + 'balik-hal-fiyatlari', 'Balık hal verileri'],
        [portal + 'semt-pazar-yerleri', 'Semt pazar yerleri'],
        [
          'https://www.izmir.bel.tr/tr/acrdicerik/3206/29',
          'İzmir Büyükşehir Belediyesi · Pazar takvimi',
        ],
        ['https://www.tarlatapan.tr/hal-fiyatlari/izmir', 'Tarlatapan · 21.12.2026 sebze ve meyve'],
        [
          'https://izmir.bel.tr/tr/SeffafIzmir/HalFiyatlari/balik?tarih=2026-11-13',
          'İzmir Büyükşehir Belediyesi · 13.11.2026 balık',
        ],
      ].map(([url, title]) => (
        <a key={url} className="link" href={url} target="_blank" rel="noreferrer">
          {title}
          <ExternalLink size={16} />
        </a>
      ))}
      <h3>Gizlilik</h3>
      <p>
        Fiyat kayıtları, başvurular ve fotoğraflar bu cihazda kalır. Fotoğraflar ve başvuru geçmişi JSON
        yedeğine dahil edilmez. Gemini yalnızca ürün eşleştirmesi ve isteğe bağlı metin düzenlemesi için
        kullanılır.
      </p>
    </>
  )
}
export function Settings({
  d,
  change,
  go,
  notify,
  ask,
}: {
  d: Data
  change: Change
  go: (s: string) => void
  notify: Notify
  ask: (text: string, run: () => void) => void
}) {
  const [key, set] = useState(sessionKey),
    [ai, setAi] = useState(enabled)
  async function load(file: File) {
    try {
      if (file.size > 12e6) throw Error()
      const next = restore(await file.text())
      ask(
        'Yedekteki ' +
          next.entries.length +
          ' bildirim ve diğer veriler bu cihazdaki listenin yerini alacak. Devam edilsin mi?',
        () => change(next),
      )
    } catch {
      notify('Yedek okunamadı. Geçerli bir uygulama yedeği seçin.')
    }
  }
  return (
    <>
      <h3>Veri Yönetimi</h3>
      <div className="list">
        {[['hal', 'API durumu ve güncelleme']].map(([key, label]) => (
          <button className="row" key={key} onClick={() => go(key)}>
            <Database size={18} />
            <span className="grow">{label}<small className="block">{d.products.some(x=>x.source==='Referans')?'Başlangıç referansı kullanılıyor':'Kayıtlı hal verileri'}</small></span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
      <div className="two">
        <button
          className="secondary"
          onClick={() =>
            download(
              'izmir-' + iso() + '.json',
              JSON.stringify(d, (k, v) => (k === 'photo' ? undefined : v)),
              'application/json',
            ).catch(() => notify('Yedek kaydedilmedi.'))
          }
        >
          <Download />
          JSON Dışa Aktar
        </button>
        <FileButton accept=".json,application/json" run={load}>
          <Upload />
          JSON İçe Aktar
        </FileButton>
      </div>
      <button
        className="danger"
        disabled={!d.entries.length}
        onClick={() =>
          ask('Bildirimler ve bağlı fotoğraflar silinsin mi? Başvuru kopyaları korunur.', () => {
            for (const e of d.entries)
              if (e.photo) void picture(e.photo, null).catch(() => notify('Fotoğraf silinemedi.'))
            change({ entries: [] })
          })
        }
      >
        <Trash2 />
        Bildirimleri Temizle ({d.entries.length})
      </button>
      <h3>Görünüm</h3>
      <button
        role="switch"
        aria-checked={d.dark}
        className="row field"
        onClick={() => change({ dark: !d.dark })}
      >
        {d.dark ? <Moon /> : <Sun />}
        <span className="grow">{d.dark ? 'Gece Modu' : 'Aydınlık Kurumsal'}</span>
        <span className="switch" />
      </button>
      <div className="between">
        <h3>YZ Ayarları</h3>
        <span className="badge">{ai ? 'Gemini YZ' : 'Yerel Motor'}</span>
      </div>
      <p>
        Anahtar bu oturumda saklanır. Gemini açıkken ürün sorgusu veya metin için özet bilgiler Google’a
        gönderilebilir. Eklenen fotoğraflar gönderilmez.
      </p>
      <input
        className="field"
        type="password"
        aria-label="Gemini API anahtarı"
        placeholder="Gemini API anahtarı"
        autoComplete="off"
        value={key}
        onChange={(e) => set(e.target.value)}
      />
      <div className="two">
        <button
          className="secondary"
          onClick={() => {
            if (!setKey('')) return notify('Oturum belleğine erişilemedi.')
            set('')
            setAi(enabled())
            notify('Oturum anahtarı kaldırıldı.')
          }}
        >
          Anahtarı Kaldır
        </button>
        <button
          className="primary"
          disabled={!key.trim()}
          onClick={() => {
            if (!setKey(key.trim())) return notify('Oturum belleğine erişilemedi.')
            setAi(enabled())
            notify('Anahtar oturuma kaydedildi.')
          }}
        >
          Kaydet
        </button>
      </div>
      <button className="row field" onClick={() => go('info')}>
        <ShieldCheck />
        <span className="grow">Kaynaklar ve Gizlilik</span>
        <ChevronRight />
      </button>
      <p>
        acikveri.bizizmir.com toptan fiyatları yayımlar. Tezgâh bildirimleri ve favoriler cihazınızda
        saklanır.
      </p>
    </>
  )
}

export function Report({ d, entry, notify }: { d: Data; entry?: Entry; notify: Notify }) {
  const [tab, setTab] = useState(entry ? 'Vatandaş' : 'Zabıta'),
    [personal, setPersonal] = useState(['', '', '']),
    [extra, setExtra] = useState(''),
    [busy, setBusy] = useState(false)
  const e = entry ?? d.entries[0],
    s = stats(d.entries, d.threshold)
  const citizen = tab === 'Vatandaş',
    date = dateText(iso())
  const relevant = [...d.entries]
  if (entry && !relevant.some((x) => x.id === entry.id)) relevant.unshift(entry)
  const a = stats(relevant, d.threshold)
  const note =
    'Toptan ve perakende satış koşulları farklıdır. Bu karşılaştırma tek başına ihlal tespiti değildir.'
  const local = citizen
    ? 'Ürün çeşidi, satış birimi, nakliye, fire ve satış koşulları gözetilerek fiyat etiketinin ve uygulanan fiyatın incelenmesini, sonucundan tarafıma bilgi verilmesini talep ederim.'
    : 'Öncelikli kayıtlarda önce aynı günün hal bülteni, ürün niteliği ve satış birimi doğrulanmalı, ardından tezgâh etiketi ve satış fiyatı yerinde karşılaştırılmalıdır.'
  const text = citizen
    ? `Tarih: ${date}
${e.m.district} Belediyesi Zabıta Müdürlüğüne

Konu: Semt pazarında fiyat inceleme talebi

${new Date(e.at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })} tarihinde ${e.m.name} içinde ${e.p.name} için gözlemlediğim fiyat ${tl(e.price)}/${e.p.unit} idi.
Hal aralığı: ${range(e.p)} / ${e.p.unit}
Hal verisi: ${e.p.source} · ${dateText(e.p.date)}
Hal tavanına göre fark: ${pct(diff(e))}

Gerekçe ve talep
${note} ${e.p.source === 'Referans' || e.p.date !== iso(e.at) ? 'Hal verisinin gözlem günü için ayrıca doğrulanması gerekir. ' : ''}${extra || local}

Gereğini arz ederim.

Ad Soyad: [AD_SOYAD]
Telefon: [TELEFON]
Adres: [ADRES]
İmza:
Ekler: Varsa etiket fotoğrafı ve hal bülteni.`
    : `DENETİM ÖNCELİK RAPORU   |   ${date}
İzmir semt pazarları · Kullanıcı gözlemleri

${a.total} bildirim · ${a.high} öncelikli kayıt · Ortalama fark ${pct(a.gap)}
Ölçüt: Hal tavanının %${d.threshold} üzerini aşan fiyatlar.
${relevant.filter((x) => x.p.source === 'Referans' || x.p.date !== iso(x.at)).length} kayıtta referans veya gözlem günüyle eşleşmeyen hal verisi var.${a.total !== s.total ? ' Kaydedilmemiş güncel gözlem dahildir.' : ''}

Ortalama farkı en yüksek pazarlar
${a.byMarket
  .slice(0, 5)
  .map(
    (m) =>
      m.name.slice(0, 40) +
      ' (' +
      m.district.slice(0, 24) +
      ') · ' +
      pct(m.gap) +
      ' · ' +
      m.count +
      ' öncelikli',
  )
  .join('\n')}

Ortalama farkı en yüksek ürünler
${a.byProduct
  .slice(0, 5)
  .map(
    (p) => p.name.slice(0, 40) + ' · ' + pct(p.gap) + ' · Hal ' + tl(p.hal) + ' / Tezgâh ' + tl(p.price),
  )
  .join('\n')}

${extra || local}
${note}`
  async function improve() {
    setBusy(true)
    const r = await generate(
      'Tek paragrafta en fazla iki cümlelik, sakin, resmi Türkçe ' +
        (citizen ? 'birinci şahıs inceleme talebi' : 'denetim önerisi') +
        ' yaz. Sayı, kişi bilgisi, itham, mevzuat atfı, başlık ve imza ekleme. JSON {"metin":"..."} döndür. ' +
        JSON.stringify(
          citizen
            ? { durum: labels[level(e, d.threshold)], fark: pct(diff(e)) }
            : { toplam: a.total, oncelik: a.high, esik: d.threshold },
        ),
    )
    setBusy(false)
    if (typeof r?.metin === 'string' && r.metin.length < 420 && !/[0-9@<>]/.test(r.metin))
      setExtra(r.metin)
    else notify('Yerel metin hazır.')
  }
  async function exportDoc(action: string) {
    const content = text.replace(
      /\[(AD_SOYAD|TELEFON|ADRES)\]/g,
      (placeholder, k) => personal[['AD_SOYAD', 'TELEFON', 'ADRES'].indexOf(k)].trim() || placeholder,
    )
    try {
      if (action === 'copy') {
        await copy(content)
        notify('Panoya kopyalandı.')
      } else if (action === 'share') await share(content)
      else if (action === 'print') await printText(content)
      else await download(citizen ? 'dilekce.txt' : 'denetim.txt', content)
    } catch {
      notify('İşlem tamamlanmadı. Farklı bir çıktı yolu deneyin.')
    }
  }
  return (
    <>
      <Choices
        segment
        items={['Vatandaş', 'Zabıta']}
        value={tab}
        set={(x) => {
          if (!busy) {
            setTab(x)
            setExtra('')
          }
        }}
      />
      <h3>{citizen ? 'Zabıta / CİMER şikâyet dilekçesi' : 'Denetim öncelik raporu'}</h3>
      {citizen && (e.p.source === 'Referans' || e.p.date !== iso(e.at)) && (
        <p className="warn">Dilekçeyi kullanmadan önce gözlem tarihine ait hal bülteniyle doğrulayın.</p>
      )}
      <pre className="document">{text}</pre>
      {citizen && (
        <>
          <Attachment photo={e.photo} />
          <Complaints notify={notify} seedPhoto={e.photo} seed={text.split('Ad Soyad:')[0].trim()} />
        </>
      )}
      {enabled() && (
        <button className="secondary" disabled={busy} onClick={extra ? () => setExtra('') : improve}>
          {busy ? 'Hazırlanıyor…' : extra ? 'Yerel metne dön' : 'Gemini ile metni düzenle'}
        </button>
      )}
      {citizen && (
        <>
          <p>
            <LockKeyhole className="inline" size={15} /> İsteğe bağlı bilgiler yalnızca çıktıya eklenir.
            Cihazda saklanmaz ve yapay zekâya iletilmez.
          </p>
          {['Ad soyad', 'Telefon', 'Adres'].map((label, i) => (
            <input
              key={label}
              className="field"
              type={i === 1 ? 'tel' : 'text'}
              maxLength={i === 2 ? 240 : 80}
              placeholder={label}
              aria-label={label}
              autoComplete="off"
              value={personal[i]}
              onChange={(e) => setPersonal(personal.map((v, j) => (i === j ? e.target.value : v)))}
            />
          ))}
        </>
      )}
      <div className="two">
        <button className="secondary" onClick={() => exportDoc('copy')}>
          <Copy />
          Kopyala
        </button>
        {(native || typeof navigator.share === 'function') && (
          <button className="secondary" onClick={() => exportDoc('share')}>
            <Share2 />
            Paylaş
          </button>
        )}
        <button className="secondary" onClick={() => exportDoc('txt')}>
          <Download />
          .txt İndir
        </button>
        <button className="secondary" onClick={() => exportDoc('print')}>
          <Printer />
          Yazdır / PDF Kaydet
        </button>
      </div>
      <p>Bu bir taslaktır. Otomatik başvuru yapılmaz.</p>
    </>
  )
}
