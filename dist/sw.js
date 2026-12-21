
const base='hal-pazar-'+self.registration.scope, cache=base+'-42237c1084fc06';
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(["./","./assets/index-BM5_YUzr.js","./assets/index-C9n_98F4.css","./assets/web-CLYyOxV5.js","./coast.svg","./fruits.png","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./ocr/tesseract-core-lstm.js","./ocr/tesseract-core-lstm.wasm","./ocr/tesseract.min.js","./ocr/tesseract.min.js.LICENSE.txt","./ocr/worker.min.js","./ocr/worker.min.js.LICENSE.txt"]))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(base+'-')&&k!==cache)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||r.url.includes('/data/')||r.url.includes('/izmir-api/'))return;
 e.respondWith((async()=>{const c=await caches.open(cache);return (await c.match(r.mode==='navigate'?'./index.html':r))||fetch(r)})())
})
