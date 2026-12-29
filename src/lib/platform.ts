export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
export const isTauri = '__TAURI_INTERNALS__' in window
export const platformName = isIOS ? 'iPhone' : isTauri ? 'computador' : 'navegador'

export interface DevicePrefs { notify: boolean; askedNotify: boolean; autostartSet: boolean }
const KEY = 'raphael-os-device'
export const getDevice = (): DevicePrefs => {
  try { return { notify: true, askedNotify: false, autostartSet: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { notify: true, askedNotify: false, autostartSet: false } }
}
export const setDevice = (p: Partial<DevicePrefs>) => {
  localStorage.setItem(KEY, JSON.stringify({ ...getDevice(), ...p }))
  window.dispatchEvent(new Event('raphael-device'))
}

export async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri) return null
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<T>(cmd, args)
}

export async function saveTextFile(name: string, text: string, mime: string): Promise<string> {
  if (isTauri) {
    const path = await tauriInvoke<string>('save_file', { name, contents: text })
    return `Guardado en ${path}`
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: mime }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  return 'Archivo descargado'
}

export async function openLink(url: string) {
  try {
    if (isTauri) { const { openUrl } = await import('@tauri-apps/plugin-opener'); await openUrl(url); return }
  } catch (e) { console.error(e) }
  window.open(url, '_blank', 'noopener')
}
