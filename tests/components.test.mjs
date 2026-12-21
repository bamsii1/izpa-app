import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
registerHooks({
  resolve(specifier, ctx, next) {
    if (
      specifier.startsWith('.') &&
      !specifier.endsWith('.ts') &&
      !specifier.endsWith('.tsx') &&
      ctx.parentURL?.includes('/src/')
    ) {
      for (const suffix of ['.ts', '.tsx']) {
        try {
          return next(specifier + suffix, ctx)
        } catch {}
      }
    }
    return next(specifier, ctx)
  },
  load(url, ctx, next) {
    if (!url.endsWith('.tsx')) return next(url, ctx)
    const result = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
      fileName: 'view.tsx',
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
      },
    })
    return { format: 'module', source: result.outputText, shortCircuit: true }
  },
})
const { App } = await import('../src/main.tsx')
const { initial } = await import('../src/model.ts')
const { Markets, Audit, Comparison } = await import('../src/UI.tsx')
const { Report, Settings,  CameraPanel } = await import('../src/Panels.tsx')
const e = { p: initial.products[0], m: initial.markets[0], id: 'test', price: 200, at: Date.now() }
const d = { ...initial, entries: [e] }
const render = (c, props = {}) => renderToStaticMarkup(createElement(c, props))
test('Ana ekranda ilçe kapsamı', () => {
  const html = render(App)
  for (const word of [
    'Kontrol',
    'Pazarlar',
    'Denetim',
    'Tüm ilçeler',
    'Fotoğraf Ekle','Başvurularım',
    'Domates Salkım',
    'Fiyatı Karşılaştır',
  ])
    assert.ok(html.includes(word), word)
})
test('Pazar kartları, kayıt olmayan ve dolu denetim', () => {
  assert.match(render(Markets, { d }), /Yol Tarifi/)
  assert.match(render(Audit, { d: initial }), /Henüz pazar bildirimi girilmedi/)
  assert.match(render(Audit, { d }), /Kayıt geçmişi/)
  assert.match(render(Comparison, { d, e }), /Zabıta Dilekçesi Hazırla/)
})
test('Vatandaş ve denetim çıktıları', () => {
  const text = render(Report, { d, entry: e })
  for (const word of [
    'Konak Belediyesi Zabıta',
    '[AD_SOYAD]',
    '[TELEFON]',
    '[ADRES]',
    '200,00',
    'Hatay Pazarı',
  ])
    assert.ok(text.includes(word), word)
  assert.match(render(Report, { d }), /DENETİM ÖNCELİK RAPORU/)
})
test('HİM, ayarlar, kamera ve galeri', () => {
  assert.match(render(Settings, { d }), /Yerel Motor/)
  assert.match(render(Report,{d,entry:e}),/Dilekçeyle başvuru hazırla/)
  assert.match(render(CameraPanel, { products: d.products }), /capture="environment"/)
})

test('Sebzeler için ürüne özel çizimler ve dört sekme',async()=>{
 const {Produce}=await import('../src/Produce.tsx')
 const drawings=initial.products.filter(p=>p.group==='Sebze').map(p=>render(Produce,{p}))
 assert.ok(drawings.every(html=>html.includes('<svg')&&!html.includes('lucide-leaf')))
 const html=render(App)
 assert.equal(html.split('<nav')[1].split('</nav>')[0].match(/<button/g).length,4)
 assert.ok(!html.includes('Etiket Tara'))
})
test('Fotoğraf kayıttan dilekçeye geçer ve geçmiş aşaması gösterilir',async()=>{
 const {Complaints}=await import('../src/Complaints.tsx')
 globalThis.localStorage={getItem:()=>JSON.stringify([{id:'1',text:'Pazar',at:1,number:'123',events:[{at:2,status:'İşleniyor',body:'Kontrol'}]}])}
 try{assert.match(render(Complaints,{}),/İşleniyor/);assert.match(render(Report,{d,entry:{...e,photo:'entry:a'}}),/Başvurularım/)}finally{delete globalThis.localStorage}
})

test('İZPA başlığı ve yedi ayrı meyve fotoğrafı',async()=>{
 const {Produce}=await import('../src/Produce.tsx')
 const photos=initial.products.filter(p=>p.group==='Meyve').map(p=>render(Produce,{p}))
 assert.equal(photos.length,7)
 assert.equal(new Set(photos.map(s=>s.match(/background-position:([^"]+)/)[1])).size,7)
 assert.match(render(App),/<h1>İZPA<\/h1>/)
})

test('İlçe filtresi ve Ayarlar',async()=>{
const {marketSort}=await import('../src/UI.tsx')
const {districts,restore}=await import('../src/model.ts')
assert.equal(new Set(districts).size,30)
assert.equal(marketSort(d.markets,{...d,district:'Tümü'}).length,d.markets.length)
assert.ok(marketSort(d.markets,{...d,district:'Konak'}).every(x=>x.district==='Konak'))
assert.equal(restore(JSON.stringify({...d,district:'Tümü'})).district,'Tümü')
assert.doesNotMatch(render(App),/API durumunu gör|Başlangıç referansı/)
assert.match(render(Settings,{d}),/Başlangıç referansı kullanılıyor/)
})
