import { bridges } from './bridge.ts'
declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean
      Plugins?: Record<string, any>
      registerPlugin?: (name: string) => any
    }
  }
}
export const native = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.()
export function plugin(name: string) {
  const cap = window.Capacitor
  return bridges[name] ?? cap?.Plugins?.[name] ?? cap?.registerPlugin?.(name)
}
export async function download(name: string, content: string, type = 'text/plain') {
  if (native) {
    await plugin('Documents').save({ name, content, type })
    return
  }
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 15000)
}
export function printText(content: string) {
  if (native) return plugin('Documents').print({ content })
  const output = document.createElement('pre')
  output.id = 'print'
  output.textContent = content
  document.body.append(output)
  const remove = () => output.remove()
  window.addEventListener('afterprint', remove, { once: true })
  try {
    window.print()
  } finally {
    setTimeout(remove, 60000)
  }
}
export async function share(content: string) {
  if (navigator.share) await navigator.share({ title: 'İZPA', text: content })
  else if (native) await plugin('Documents').share({ content })
}
export async function copy(content: string) {
  try {
    await navigator.clipboard.writeText(content)
  } catch {
    const field = document.createElement('textarea')
    field.value = content
    document.body.append(field)
    field.select()
    const copied = document.execCommand('copy')
    field.remove()
    if (!copied) throw Error()
  }
}
