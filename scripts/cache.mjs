import { readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== 'sw.js')
  .map((x) => './' + (x.parentPath + '/' + x.name).replaceAll('\\', '/').slice(5))
  .sort()
const hash = createHash('sha256')
for (const p of paths) hash.update(p).update(readFileSync('dist/' + p))
const precache = ['./', ...paths.filter((p) => !p.startsWith('./data/') && !p.endsWith('/LICENSE'))]
writeFileSync(
  'dist/sw.js',
  `
const base='hal-pazar-'+self.registration.scope, cache=base+'-${hash.digest('hex').slice(0, 14)}';
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(${JSON.stringify(precache)}))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(base+'-')&&k!==cache)await caches.delete(k);await clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||r.url.includes('/data/')||r.url.includes('/izmir-api/'))return;
 e.respondWith((async()=>{const c=await caches.open(cache);return (await c.match(r.mode==='navigate'?'./index.html':r))||fetch(r)})())
})
`,
)
