import { type Reminder } from './logic'
import { getDevice, isTauri, tauriInvoke } from './platform'

const MAX = 120
export const goSection = (section: string) => { if (section) window.location.hash = '#/' + section }

export async function askPermission(): Promise<boolean> {
  try {
    if (isTauri) {
      const n = await import('@tauri-apps/plugin-notification')
      return (await n.isPermissionGranted()) || (await n.requestPermission()) === 'granted'
    }
    if (!('Notification' in window)) return false
    return Notification.permission === 'granted' || (await Notification.requestPermission()) === 'granted'
  } catch (e) { console.error(e); return false }
}

let webList: Reminder[] = []
let webTimer: ReturnType<typeof setInterval> | null = null
const webFired = new Set<string>()
function webTick() {
  const now = Date.now()
  for (const r of webList) {
    const t = r.at.getTime()
    if (t > now || now - t > 10 * 60000 || webFired.has(r.key)) continue
    webFired.add(r.key)
    try {
      const n = new Notification(r.title, { body: r.body, tag: r.key })
      n.onclick = () => { window.focus(); goSection(r.section) }
    } catch { /* sin permiso */ }
  }
}

export async function syncReminders(list: Reminder[]): Promise<void> {
  const on = getDevice().notify
  const items = on ? list.slice(0, MAX) : []
  try {
    if (isTauri) {
      await tauriInvoke('set_reminders', { items: items.map((r) => ({ key: r.key, at: r.at.getTime(), title: r.title, body: r.body, section: r.section })) })
    } else {
      webList = items
      if (items.length && !webTimer) webTimer = setInterval(webTick, 30000)
      webTick()
    }
  } catch (e) { console.error('avisos', e) }
}

export async function testNotification(): Promise<void> {
  const title = '🔔 Aviso de prueba', body = 'Así te va a avisar Raphael OS'
  try {
    if (isTauri) {
      const n = await import('@tauri-apps/plugin-notification')
      n.sendNotification({ title, body })
    } else if ('Notification' in window) {
      new Notification(title, { body })
    }
  } catch (e) { console.error('aviso de prueba', e) }
}

export async function listenNotificationTaps(): Promise<() => void> {
  try {
    if (isTauri) {
      const { listen } = await import('@tauri-apps/api/event')
      const un = await listen<string>('navigate', (e) => goSection(e.payload))
      const pendingSection = await tauriInvoke<string | null>('take_pending_section')
      if (pendingSection) goSection(pendingSection)
      return un
    }
  } catch (e) { console.error(e) }
  return () => {}
}
