// Local static server for the prebuilt PWA. Does not expose source or environment files.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const base = fileURLToPath(new URL('../dist/', import.meta.url))
const media = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.gz': 'application/gzip',
}
import {proxy} from './proxy.mjs'
createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if(name.startsWith('/izmir-api/')){req.url=name.slice(11);return proxy(req,res)}
    const file = resolve(base, '.' + (name === '/' ? '/index.html' : name))
    if (!file.startsWith(resolve(base) + sep) || !['GET', 'HEAD'].includes(req.method)) throw Error()
    const data = await readFile(file)
    res.writeHead(200, {
      'Content-Type': media[extname(file)] || 'text/plain',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch {
    res.writeHead(404)
    res.end()
  }
}).listen(4173, '127.0.0.1', () => console.log('İZPA   http://127.0.0.1:4173/'))
