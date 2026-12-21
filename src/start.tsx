import { createRoot } from 'react-dom/client'
import { App } from './main'
import { native } from './platform'
import './style.css'
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && !native && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
