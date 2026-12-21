export async function proxy(req, res, next) {
  const path = (req.url || '').split('?')[0].replace(/^\//, '')
  if (
    req.method !== 'GET' ||
    !/^(cbs\/pazaryerleri|halfiyatlari\/(sebzemeyve|balik)\/\d{4}-\d{2}-\d{2})$/.test(path)
  )
    return res.writeHead(404).end()
  try {
    const r = await fetch('https://openapi.izmir.bel.tr/api/ibb/' + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok || r.status === 204) return res.writeHead(r.status).end()
    const data = await r.json()
    res
      .writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(data))
  } catch {
    res.writeHead(502).end()
  }
}
