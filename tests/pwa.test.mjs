import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { existsSync, readFileSync } from 'node:fs'
test(
  'Üretim paketi, çevrimdışı gezinme, dinamik fiyat güncelleme ve önbellek sınırı',
  { skip: !existsSync('dist/sw.js') },
  async () => {
    const handlers = {},
      cached = new Set(),
      scope = 'https://example.org/izmir/'
    const bucket = {
      addAll(paths) {
        for (const p of paths) {
          assert.ok(existsSync('dist/' + p), p)
          cached.add(p)
        }
      },
      match(item) {
        return cached.has(item) ? 'ok' : null
      },
    }
    const worker = {
      registration: { scope },
      addEventListener(name, handler) {
        handlers[name] = handler
      },
    }
    vm.runInNewContext(readFileSync('dist/sw.js', 'utf8'), {
      self: worker,
      caches: { open: async () => bucket },
    })
    let job
    handlers.install({
      waitUntil(p) {
        job = p
      },
    })
    await job
    assert.ok(
      cached.has('./manifest.webmanifest') &&
        cached.has('./icon-512.png') &&
        cached.has('./ocr/worker.min.js'),
    )
    let result
    const request = (url, mode = 'navigate') =>
      handlers.fetch({
        request: { url, mode, method: 'GET' },
        respondWith(p) {
          result = p
        },
      })
    request(scope + 'data/hal_fiyatlari.json', 'cors')
    assert.equal(result, undefined)
    request('https://example.net/')
    assert.equal(result, undefined)
    request(scope + 'offline')
    assert.equal(await result, 'ok')
  },
)
