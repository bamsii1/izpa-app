import { test } from 'node:test'
import assert from 'node:assert/strict'
import {prices,markets,latest,apply} from '../src/api.ts'
import {
  initial,
  match,
  basketTotals,
  restore,
  iso,
  pid,
  mid,
  diff,
  stats,
  level,
  outlier,
  updatePrices,
  readStore,
  saveStore,
} from '../src/model.ts'
const p = initial.products[0],
  m = initial.markets[0],
  e = { p, m, id: 'a', at: Date.now(), price: 135 }

test('Başlangıçta bildirim, favori ve sepet boş', () => {
  assert.equal(initial.entries.length, 0)
  assert.deepEqual(initial.favorites, [])
  assert.equal(basketTotals(initial).count, 0)
  assert.ok(initial.products.every((p) => p.source === 'Referans'))
})
test('API ve önceki gün',async()=>{const row={MalAdi:'Domates',Birim:'KG',AsgariUcret:'20,50',AzamiUcret:40,MalTipAdi:'Sebze'};let calls=0;const ps=await latest(false,async()=>calls++?{HalFiyatlari:[row]}:[]);assert.equal(ps[0].lo,20.5);assert.equal(calls,2);assert.equal(ps[0].date,iso(Date.now()-86400000));assert.equal(prices([{...row,AzamiUcret:1}],iso(),false).length,0)})
test('Pazarlar ve kesinti',()=>{assert.deepEqual(markets([{Adi:'Yelki',Ilce:'GÜZELBAHÇE',Aciklama:'Cumartesi'}])[0].days,[6]);assert.deepEqual(apply(initial,{veg:[],fish:[],places:[]}).products,initial.products)})
test('Eşik sınırları ve yazım uyarısı', () => {
  assert.equal(diff(e), 50)
  assert.equal(level(e, 50), 1)
  assert.equal(level(e, 49), 2)
  assert.equal(level({ ...e, price: p.hi }, 20), 0)
  assert.equal(outlier(p, 450), false)
  assert.equal(outlier(p, 451), true)
  assert.equal(outlier(p, 7), true)
  assert.equal(stats([e], 30).high, 1)
  assert.equal(stats([e], 70).high, 0)
})
test('Türkçe ürün eşleştirme', () => {
  assert.equal(match(initial.products, 'salkım domates')[0].name, 'Domates Salkım')
  assert.equal(match(initial.products, 'taze hamsi')[0].group, 'Balık')
})
test('Yedek doğrulaması ve değişmeyen geçmiş', () => {
  const d = { ...initial, entries: [e], favorites: [mid(m)], basket: { [pid(p)]: 0.5 } }
  assert.deepEqual(restore(JSON.stringify(d)), d)
  assert.throws(() => restore(JSON.stringify({ ...d, entries: [{ ...e, price: -1 }] })))
  const n = updatePrices(d, [{ ...p, source: 'API', hi: 120 }])
  assert.equal(n.entries[0].p.hi, 90)
})
test('Son yedi gün, aynı ilçe ve eksik üründe yalnızca bilinen ara toplam', () => {
  const d = {
    ...initial,
    entries: [
      e,
      { ...e, price: 145 },
      { ...e, price: 700, at: e.at - 8 * 86400000 },
      { ...e, price: 500, m: { ...m, district: 'Urla' } },
    ],
    basket: { [pid(p)]: 0.5, [pid(initial.products[1])]: 1 },
  }
  assert.equal(basketTotals({...d,district:'Tümü'}).price,130);const b = basketTotals({...d,district:m.district})
  assert.equal(b.missing, 1)
  assert.equal(b.price, 70)
  assert.equal(b.covered, 45)
  assert.equal(b.limit, 187.5)
})
test('Depolama engellendiğinde uygulama çalışır', () => {
  assert.equal(saveStore(initial), false)
  assert.equal(readStore().v, 1)
})
test('İzmir gün sınırı', () => assert.equal(iso(Date.parse('2025-01-01T21:00:00Z')), '2025-01-02'))
