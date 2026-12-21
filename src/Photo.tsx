import { useEffect, useState } from 'react'
import { Camera, ImagePlus, Download } from 'lucide-react'
import { native, plugin } from './platform'
export async function picture(key: string, data?: string | null): Promise<string> {
  if (key.startsWith('data:image/jpeg;base64,')) return key
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('izmir-photos', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('files')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result,
        t = db.transaction('files', data === undefined ? 'readonly' : 'readwrite'),
        s = t.objectStore('files')
      const q = data === undefined ? s.get(key) : data === null ? s.delete(key) : s.put(data, key)
      t.oncomplete = () => {
        db.close()
        resolve(q.result || '')
      }
      t.onabort = () => {
        db.close()
        reject(t.error)
      }
    }
  })
}
export function Attachment({ photo, clear }: { photo?: string; clear?: () => void }) {
  const [src, set] = useState(''),
    [err, error] = useState('')
  useEffect(() => {
    let ok = true
    set('')
    error('')
    if (photo)
      picture(photo)
        .then((x) => {
          if (ok) {
            set(x)
            if (!x) error('Fotoğraf bu cihazda bulunamadı.')
          }
        })
        .catch(() => {
          if (ok) error('Fotoğraf açılamadı.')
        })
    return () => {
      ok = false
    }
  }, [photo])
  if (!photo) return null
  async function save() {
    try {
      if (native)
        await plugin('Documents').save({
          name: 'pazar.jpg',
          type: 'image/jpeg',
          content: src.split(',')[1],
        })
      else {
        const a = document.createElement('a')
        a.download = 'pazar.jpg'
        a.href = src
        a.click()
      }
    } catch {
      error('Fotoğraf indirilemedi.')
    }
  }
  return (
    <div>
      {src && (
        <>
          <img className="evidence" src={src} alt="Tezgâh fiyatına ait fotoğraf" />
          <div className="between">
            <button className="blue" onClick={save}>
              <Download size={16} />
              Fotoğrafı indir
            </button>
            {clear && (
              <button className="red" onClick={clear}>
                Kaldır
              </button>
            )}
          </div>
        </>
      )}
      {err && <p>{err}</p>}
    </div>
  )
}
export function Picker({ onPick }: { onPick: (photo: string) => void }) {
  const [err, error] = useState(''),
    [busy, set] = useState(false)
  async function read(file: File) {
    set(true)
    error('')
    try {
      const img = await createImageBitmap(file)
      const ratio = Math.min(1, 1800 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = img.width * ratio
      canvas.height = img.height * ratio
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      img.close()
      const jpeg = canvas.toDataURL('image/jpeg', 0.9)
      if (!jpeg.startsWith('data:image/jpeg;base64,')) throw Error()
      onPick(jpeg)
    } catch {
      error('Fotoğraf açılamadı. JPG veya PNG deneyin.')
    } finally {
      set(false)
    }
  }
  return (
    <>
      <div className="two">
        {[true, false].map((camera) => (
          <label key={String(camera)} className="secondary pick">
            {camera ? <Camera /> : <ImagePlus />}
            {camera ? 'Fotoğraf çek' : 'Galeriden seç'}
            <input
              type="file"
              disabled={busy}
              hidden
              accept="image/*"
              capture={camera ? 'environment' : undefined}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void read(f)
                e.target.value = ''
              }}
            />
          </label>
        ))}
      </div>
      {busy && <p>Fotoğraf hazırlanıyor…</p>}
      {err && <p>{err}</p>}
    </>
  )
}
