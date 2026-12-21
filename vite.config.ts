import { defineConfig, loadEnv } from 'vite'
import {proxy} from './scripts/proxy.mjs'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const key = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY
  return {
    base: './',
    envPrefix: 'IZMIR_PUBLIC_',
    plugins: [
      tailwindcss(),{name:'izmir-api',configureServer(s){s.middlewares.use('/izmir-api',proxy)},configurePreviewServer(s){s.middlewares.use('/izmir-api',proxy)}},
      {
        name: 'local-ai',
        configureServer(server) {
          server.middlewares.use('/yerel-yz', async (req, res) => {
            const { origin, host } = req.headers
            if (
              !key ||
              !host ||
              !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
              origin !== 'http://' + host ||
              req.method !== 'POST' ||
              req.headers['content-type'] !== 'application/json'
            ) {
              res.writeHead(403).end()
              return
            }
            try {
              let body = ''
              for await (const chunk of req) {
                body += chunk
                if (body.length > 5e6) throw Error()
              }
              const { contents } = JSON.parse(body)
              const { GoogleGenAI } = await import('@google/genai')
              const r = await new GoogleGenAI({ apiKey: key }).models.generateContent({
                model: 'gemini-flash-latest',
                contents,
                config: { temperature: 0.1, responseMimeType: 'application/json' },
              })
              res.setHeader('Content-Type', 'application/json')
              res.end(r.text)
            } catch {
              res.writeHead(503).end()
            }
          })
        },
      },
    ],
    define: { __LOCAL_AI__: JSON.stringify(mode === 'development' && !!key) },
    build: { target: 'es2022', chunkSizeWarningLimit: 850 },
  }
})
