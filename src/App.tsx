import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import { mergeToggles, SECTIONS, SETTINGS_ICON } from './lib/defaults'
import { computeReminders } from './lib/logic'
import { askPermission, listenNotificationTaps, syncReminders } from './lib/notify'
import { getDevice, isTauri, setDevice, tauriInvoke } from './lib/platform'
import { ConfirmProvider, Icon, IC } from './ui'
import Auth from './modules/Auth'
import Inicio from './modules/Inicio'

const PAGES: Record<string, ReturnType<typeof lazy>> = {
  lucius: lazy(() => import('./modules/Lucius')),
  lectura: lazy(() => import('./modules/Lectura')),
  tareas: lazy(() => import('./modules/Tareas')),
  metas: lazy(() => import('./modules/Metas')),
  plata: lazy(() => import('./modules/Plata')),
  notas: lazy(() => import('./modules/Notas')),
  ajustes: lazy(() => import('./modules/Ajustes')),
}
const readHash = () => {
  const h = window.location.hash.replace(/^#\/?/, '').split('/')[0] || 'inicio'
  return h === 'habitos' ? 'lucius' : h
}
export const go = (id: string) => { window.location.hash = '#/' + id }

export function useAvatar() {
  return './avatar.jpg'
}

function Shell() {
  const st = useStore()
  const { data } = st
  const [page, setPage] = useState(readHash)
  const [more, setMore] = useState(false)
  const [device, setDev] = useState(getDevice)
  const avatar = useAvatar()

  useEffect(() => {
    const h = () => { setPage(readHash()); setMore(false); window.scrollTo(0, 0) }
    const d = () => setDev(getDevice())
    window.addEventListener('hashchange', h)
    window.addEventListener('raphael-device', d)
    return () => { window.removeEventListener('hashchange', h); window.removeEventListener('raphael-device', d) }
  }, [])
  useEffect(() => { document.documentElement.style.setProperty('--accent', data.settings.accent || '#4f46e5') }, [data.settings.accent])

  // Avisos: se piden permisos una vez, se escuchan los toques y se reprograma todo cuando cambian los datos.
  useEffect(() => {
    let off = () => {}
    void listenNotificationTaps().then((f) => { off = f })
    if (!getDevice().askedNotify && isTauri) void askPermission().then((ok) => setDevice({ askedNotify: true, notify: ok }))
    if (isTauri && !getDevice().autostartSet) {
      void import('@tauri-apps/plugin-autostart').then((a) => a.enable()).catch(() => {}).finally(() => setDevice({ autostartSet: true }))
    }
    return () => off()
  }, [])
  const s = data.settings
  const reminders = useMemo(() => computeReminders(data, new Date()), [data])
  useEffect(() => {
    if (st.loading) return
    const t = setTimeout(() => void syncReminders(reminders), 600)
    return () => clearTimeout(t)
  }, [reminders, st.loading, device.notify])
  // Al volver a la app (o cada 6 horas abierta) se recalculan los avisos de los próximos días.
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') void st.reload() }
    document.addEventListener('visibilitychange', again)
    const t = setInterval(() => void st.reload(), 6 * 3600 * 1000)
    return () => { document.removeEventListener('visibilitychange', again); clearInterval(t) }
  }, [st.reload]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void tauriInvoke('set_user_name', { name: s.name }) }, [s.name])

  const nav = useMemo(() => {
    const on = mergeToggles(s.sections, SECTIONS, 'inicio').filter((t) => t.on).map((t) => SECTIONS.find((x) => x.id === t.id)!)
    return [...on, { id: 'ajustes', label: 'Ajustes', icon: SETTINGS_ICON }]
  }, [s.sections])
  const cur = nav.some((n) => n.id === page) ? page : 'inicio'
  const Page = PAGES[cur]
  const main = nav.slice(0, 4), rest = nav.slice(4)
  const item = (n: { id: string; label: string; icon: string }, cls: string) => (
    <button key={n.id} className={cls + (cur === n.id ? ' on' : '')} data-nav={n.id} aria-current={cur === n.id ? 'page' : undefined} onClick={() => { go(n.id); setMore(false) }}>
      <Icon d={n.icon} /><span>{n.label}</span>
    </button>
  )
  return (
    <div className="app">
      <aside className="side" aria-label="Menú">
        <div className="brand"><img className="avatar" src={avatar} width={38} height={38} alt="" /><span>{s.name || 'Raphael'} OS</span></div>
        {nav.slice(0, -1).map((n) => item(n, 'nav'))}
        <div className="spacer" />
        <div className="sync" aria-live="polite">{!st.online ? 'Sin internet' : st.pending ? 'Guardando…' : st.loading ? 'Cargando…' : 'Todo guardado ✓'}</div>
        {item(nav[nav.length - 1], 'nav')}
      </aside>
      <main className="main" key={cur}>
        {!st.online && <div className="banner" role="status">Estás sin internet. Ves lo último que se guardó; para hacer cambios, conéctate.</div>}
        <Suspense fallback={<div className="muted">Cargando…</div>}>{cur === 'inicio' || !Page ? <Inicio /> : <Page />}</Suspense>
      </main>
      <nav className="tabbar" aria-label="Menú">
        {main.map((n) => item(n, 'tab'))}
        <button className={'tab' + (rest.some((n) => n.id === cur) ? ' on' : '')} data-nav="mas" onClick={() => setMore(true)}><Icon d={IC.more} /><span>Más</span></button>
      </nav>
      {more && <div className="sheet" onClick={() => setMore(false)}><div onClick={(e) => e.stopPropagation()}>{rest.map((n) => item(n, 'nav'))}</div></div>}
      {st.error && <div className="toast" role="alert"><span>{st.error}</span><button onClick={st.clearError} aria-label="Cerrar aviso"><Icon d={IC.x} size={16} /></button></div>}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="splash"><img src="./avatar.jpg" width={72} height={72} alt="Cargando" /></div>
  if (!session) return <Auth />
  return (
    <StoreProvider key={session.user.id} uid={session.user.id} email={session.user.email ?? ''}>
      <ConfirmProvider><Shell /></ConfirmProvider>
    </StoreProvider>
  )
}
