import { Attachment, Picker, picture } from './Photo'
import { useState } from 'react'
import { MessageCircle, ExternalLink, Trash2 } from 'lucide-react'
import { copy } from './platform'
import { type Notify } from './UI'
type Case = {
  photo?: string
  id: string
  text: string
  number: string
  at: number
  events: { at: number; status: string; body: string }[]
}
const key = 'izmir.him.v1'
const base = 'https://www.bizizmir.com/tr/Him/'
function load(): Case[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(items)
      ? items.filter((c) => typeof c?.text === 'string' && Array.isArray(c.events))
      : []
  } catch {
    return []
  }
}
export function Complaints({
  seed = '',
  seedPhoto,
  notify,
}: {
  seed?: string
  seedPhoto?: string
  notify: Notify
}) {
  const [photo, attach] = useState(seedPhoto),
    [busy, wait] = useState(false)
  const [all, set] = useState(load),
    [id, select] = useState(''),
    [text, edit] = useState(seed),
    [number, num] = useState(''),
    [status, stage] = useState('İşleniyor'),
    [body, reply] = useState(''),
    [del, remove] = useState(false)
  const c = all.find((x) => x.id === id)
  function save(list: Case[]) {
    try {
      localStorage.setItem(key, JSON.stringify(list))
      set(list)
      return true
    } catch {
      notify('Cihazda yer açılamadı. Kayıt saklanamadı.')
      return false
    }
  }
  function show(next: string) {
    select(next)
    attach(seedPhoto)
    edit(seed)
    num('')
    reply('')
    stage('İşleniyor')
    remove(false)
  }
  async function create() {
    wait(true)
    try {
      const id = String(Date.now())
      const item: Case = {
        id,
        photo: photo ? 'case:' + id : undefined,
        text: text.trim(),
        number: '',
        at: Date.now(),
        events: [],
      }
      if (photo && item.photo) {
        const data = await picture(photo)
        if (!data) throw Error()
        await picture(item.photo, data)
      }
      if (save([item, ...all])) show(item.id)
      else if (item.photo) await picture(item.photo, null)
    } catch {
      notify('Fotoğraf kaydedilemedi. Tekrar seçin.')
    } finally {
      wait(false)
    }
  }
  const date = (n: number) => new Date(n).toLocaleString('tr-TR')
  return (
    <div className="card pad stack">
      <h3 className="flex gap-2 items-center">
        <MessageCircle size={21} className="blue" />
        Başvurularım
      </h3>
      {!id ? (
        <>
          <a href={base + 'BasvuruSorgula'} className="secondary" target="_blank" rel="noreferrer">
            HİM başvurumu sorgula <ExternalLink />
          </a>
          <p>
            Başvurunu İzmir Büyükşehir Belediyesi HİM üzerinden gönder. Takip numaranı ve yanıtları
            burada saklayabilirsin.
          </p>
          <button className="primary" onClick={() => show('new')}>
            {seed ? 'Dilekçeyle başvuru hazırla' : 'Yeni şikâyet hazırla'}
          </button>
          {!all.length && (
            <p>
              Henüz başvurun yok. Taslaklarını ve HİM’den aktardığın gelişmeleri burada görebilirsin.
            </p>
          )}
          {[...all]
            .sort((a, b) => (b.events.at(-1)?.at || b.at) - (a.events.at(-1)?.at || a.at))
            .map((item) => (
              <button key={item.id} className="row" onClick={() => show(item.id)}>
                <span className="grow truncate">
                  {(item.text.split('tarihinde ')[1] || item.text).slice(0, 60)}
                  <small className="block">{date(item.events.at(-1)?.at || item.at)}</small>
                </span>
                <span className="badge">
                  {item.events.at(-1)?.status || (item.number ? 'Başvuruldu' : 'Taslak')}
                </span>
              </button>
            ))}
          {all.length > 0 && <small>Durumlar senin kayıtların. Resmî durumu HİM’den doğrula.</small>}
        </>
      ) : (
        <>
          <button className="blue" onClick={() => show('')}>
            Şikâyet listesine dön
          </button>
          {!c ? (
            <>
              <textarea
                rows={6}
                style={{ height: 'auto', padding: 12 }}
                className="field"
                maxLength={5000}
                placeholder="Pazar, tarih, ürün ve şikâyetini yaz…"
                value={text}
                onChange={(e) => edit(e.target.value)}
              />
              <p>
                Metni gözden geçir. Kişisel bilgilerini sadece resmî formda doldur. Taslaklar ve takip
                notları bu cihazda saklanır, JSON yedeğine eklenmez.
              </p>
              {photo ? (
                <Attachment photo={photo} clear={() => attach(undefined)} />
              ) : (
                <Picker onPick={attach} />
              )}
              <button className="primary" disabled={!text.trim() || busy} onClick={create}>
                Taslağı kaydet ve devam et
              </button>
            </>
          ) : (
            <>
              <div className="bubble mine">
                <small>Sen · {date(c.at)}</small>
                {c.text}
              </div>
              <Attachment photo={c.photo} />
              {c.photo && (
                <p>
                  Fotoğrafı indirip HİM formuna ayrıca ekle. Buradaki kopya yalnızca cihazında kalır.
                </p>
              )}
              <div className="badge">
                Kendi kaydın · {c.events.at(-1)?.status || (c.number ? 'Başvuruldu' : 'Taslak')}
              </div>
              {!c.number && (
                <>
                  <p>
                    Henüz gönderim doğrulanmadı. Metni kopyala, HİM formuna yapıştır ve başvurunu orada
                    tamamla.
                  </p>
                  <button
                    className="secondary"
                    onClick={() =>
                      copy(c.text)
                        .then(() => notify('Şikâyet metni kopyalandı.'))
                        .catch(() => notify('Metni seçip kopyalayabilirsin.'))
                    }
                  >
                    Şikâyeti kopyala
                  </button>
                  <a className="primary" href={base + 'YeniBasvuru'} target="_blank" rel="noreferrer">
                    HİM başvuru formunu aç <ExternalLink />
                  </a>
                </>
              )}
              {c.events.map((event, i) => (
                <div key={i} className="bubble">
                  <small>Senin aktardığın bilgi · {date(event.at)}</small>
                  <strong>{event.status}</strong>
                  {event.body}
                </div>
              ))}
              <p>
                Resmî yanıtlar otomatik gelmez. HİM’de gördüğün durum ve yanıtı buraya aktarabilirsin.
              </p>
              {c.number ? (
                <>
                  <strong>Takip no · {c.number}</strong>
                  <button
                    className="blue"
                    onClick={() =>
                      copy(c.number)
                        .then(() => notify('Numara kopyalandı.'))
                        .catch(() => notify('Numarayı elle kopyala.'))
                    }
                  >
                    Numarayı kopyala
                  </button>
                </>
              ) : (
                <>
                  <input
                    className="field"
                    placeholder="HİM’in verdiği takip numarası"
                    value={number}
                    maxLength={70}
                    onChange={(e) => num(e.target.value)}
                  />
                  <button
                    className="secondary"
                    disabled={!number.trim()}
                    onClick={() =>
                      save(
                        all.map((x) =>
                          x === c
                            ? {
                                ...c,
                                number: number.trim(),
                                events: [
                                  ...c.events,
                                  {
                                    at: Date.now(),
                                    status: 'Başvuruldu',
                                    body: 'Takip numarasını kaydettin.',
                                  },
                                ],
                              }
                            : x,
                        ),
                      )
                    }
                  >
                    Takip numarasını sakla
                  </button>
                </>
              )}
              <a className="primary" href={base + 'BasvuruSorgula'} target="_blank" rel="noreferrer">
                HİM’den durum sorgula <ExternalLink />
              </a>
              {c.number && (
                <>
                  <label>
                    HİM’de gördüğün aşama
                    <select
                      className="field full"
                      value={status}
                      onChange={(e) => stage(e.target.value)}
                    >
                      {[
                        'İşleniyor',
                        'İlgili birime iletildi',
                        'İnceleniyor',
                        'Yanıt geldi',
                        'Sonuçlandı',
                        'Diğer',
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <textarea
                    className="field"
                    style={{ height: 96, padding: 10 }}
                    value={body}
                    maxLength={5000}
                    onChange={(e) => reply(e.target.value)}
                    placeholder="Kurumun yanıtını veya durum bilgisini yapıştır"
                  />
                  <button
                    className="secondary"
                    disabled={!body.trim() && ['Yanıt geldi', 'Diğer'].includes(status)}
                    onClick={() => {
                      if (
                        save(
                          all.map((x) =>
                            x === c
                              ? {
                                  ...x,
                                  events: [...x.events, { at: Date.now(), status, body: body.trim() }],
                                }
                              : x,
                          ),
                        )
                      )
                        reply('')
                    }}
                  >
                    Geçmişe ekle
                  </button>
                </>
              )}
              <button
                className="danger"
                onClick={() => {
                  if (!del) return remove(true)
                  if (save(all.filter((x) => x !== c))) {
                    if (c.photo) void picture(c.photo, null).catch(() => notify('Fotoğraf silinemedi.'))
                    show('')
                  }
                }}
              >
                <Trash2 />
                {del ? 'Onayla · Yalnızca cihazdan sil' : 'Yerel kaydı sil'}
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}
