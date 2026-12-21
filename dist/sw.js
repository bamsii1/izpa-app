
const base='hal-pazar-'+self.registration.scope, cache=base+'-54a250797c90c8';
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(["./","./assets/index-D1YIYyyK.js","./assets/index-DobrScsu.css","./assets/web-Bsrwfa5d.js","./coast.svg","./fruits.png","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./ocr/tesseract-core-lstm.js","./ocr/tesseract-core-lstm.wasm","./ocr/tesseract.min.js","./ocr/tesseract.min.js.LICENSE.txt","./ocr/worker.min.js","./ocr/worker.min.js.LICENSE.txt"]))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(base+'-')&&k!==cache)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||r.url.includes('/data/')||r.url.includes('/izmir-api/'))return;
 e.respondWith((async()=>{const c=await caches.open(cache);return (await c.match(r.mode==='navigate'?'./index.html':r))||fetch(r)})())
})
