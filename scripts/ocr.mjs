import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
const dst = 'public/ocr/'
mkdirSync(dst, { recursive: true })
function copy(source, name) {
  copyFileSync('node_modules/' + source, dst + name)
}
for (const name of [
  'worker.min.js',
  'tesseract.min.js',
  'worker.min.js.LICENSE.txt',
  'tesseract.min.js.LICENSE.txt',
])
  copy('tesseract.js/dist/' + name, name)
for (const name of ['tesseract-core-lstm.js', 'tesseract-core-lstm.wasm', 'LICENSE'])
  copy('tesseract.js-core/' + name, name)
const data = '@tesseract.js-data/tur/'
if (existsSync('node_modules/' + data)) {
  const file = readdirSync('node_modules/' + data, { recursive: true }).find((f) =>
    f.endsWith('tur.traineddata.gz'),
  )
  if (!file) throw Error('Türkçe OCR modeli bulunamadı')
  copy(data + file, 'tur.traineddata.gz')
} else console.warn('Türkçe dil paketi eksik. İlk tarama internet gerektirebilir.')
