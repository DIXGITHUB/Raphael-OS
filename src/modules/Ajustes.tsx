import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../lib/store'
import { ACCENTS, HOME_CARDS, homeCardLabel, mergeToggles, sectionLabel, SECTIONS } from '../lib/defaults'
import { TABLES } from '../lib/types'
import { today } from '../lib/dates'
import { getDevice, isIOS, isStandalone, isTauri, platformName, saveTextFile, setDevice } from '../lib/platform'
import { askPermission, syncReminders, testNotification } from '../lib/notify'
import { Field, Head, In, Reorder, Switch, useConfirm } from '../ui'
import { useAvatar } from '../App'

const csvCell = (v: unknown) => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
const NAMES: Record<string, string> = { ros_tasks: 'Tareas', ros_habits: 'Hábitos', ros_habit_logs: 'Registro de hábitos', ros_goals: 'Metas', ros_money: 'Plata', ros_saving_goals: 'Metas de ahorro', ros_books: 'Lectura', ros_notes: 'Notas y diario' }

export default function Ajustes() {
  const st = useStore()
  const { data, setSettings } = st
  const s = data.settings
  const confirm = useConfirm()
  const avatar = useAvatar()
  const [device, setDev] = useState(getDevice)
  const [auto, setAuto] = useState<boolean | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => { if (isTauri) void import('@tauri-apps/plugin-autostart').then((a) => a.isEnabled()).then(setAuto).catch(() => setAuto(null)) }, [])
  const say = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 5000) }

  const setNotify = async (on: boolean) => {
    if (on && !(await askPermission())) { say('Tu aparato tiene bloqueados los avisos de Raphael OS.'); setDevice({ notify: false, askedNotify: true }); setDev(getDevice()); return }
    setDevice({ notify: on, askedNotify: true }); setDev(getDevice())
  }
  const testNotify = async () => {
    if (!(await askPermission())) { say('Los avisos están bloqueados en este aparato.'); return }
    await testNotification()
    say('Te va a llegar un aviso de prueba en unos segundos.')
  }
  const setAutostart = async (on: boolean) => {
    try { const a = await import('@tauri-apps/plugin-autostart'); await (on ? a.enable() : a.disable()); setAuto(await a.isEnabled()) } catch { say('No se pudo cambiar el inicio automático.') }
  }
  const exportJson = async () => {
    const out = { app: 'Raphael OS', exportado: new Date().toISOString(), cuenta: st.email, ...data }
    say(await saveTextFile(`raphael-os-${today()}.json`, JSON.stringify(out, null, 2), 'application/json'))
  }
  const exportCsv = async () => {
    const parts: string[] = []
    for (const t of TABLES) {
      const rows = data[t] as unknown as Record<string, unknown>[]
      if (!rows.length) continue
      const cols = Object.keys(rows[0]).filter((c) => c !== 'user_id')
      parts.push(`# ${NAMES[t]}`, cols.join(','), ...rows.map((row) => cols.map((c) => csvCell(row[c])).join(',')), '')
    }
    say(await saveTextFile(`raphael-os-${today()}.csv`, '\ufeff' + (parts.join('\n') || 'Sin datos todavía'), 'text/csv'))
  }
  const logout = async () => {
    if (!(await confirm({ title: '¿Cerrar sesión?', text: 'Tus datos quedan guardados en la nube.', ok: 'Cerrar sesión' }))) return
    await syncReminders([])
    await supabase.auth.signOut()
  }
  const numIn = (v: string, min: number, max: number, fallback: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback }

  return (
    <>
      <Head title="Ajustes" sub="Deja Raphael OS a tu gusto" />
      <div className="col">
        {msg && <div className="msg" role="status">{msg}</div>}
        <div className="grid g2" style={{ alignItems: 'start' }}>
          <section className="card col">
            <h2>Tu perfil</h2>
            <div className="row nw" style={{ gap: 14 }}>
              <img className="avatar" src={avatar} width={72} height={72} alt="Raphael OS" />
              <div className="col" style={{ gap: 4 }}>
                <b>Raphael OS</b>
                <span className="muted small">{st.email}</span>
              </div>
            </div>
            <Field label="Tu nombre"><In value={s.name} label="Tu nombre" id="set-name" onCommit={(v) => void setSettings({ name: v.trim() || 'Raphael' })} /></Field>
            <Field label="Color de la app">
              <div className="chips">{ACCENTS.map((c) => <button key={c} className={'dot' + (s.accent === c ? ' on' : '')} style={{ background: c }} aria-label={`Color ${c}`} aria-pressed={s.accent === c} onClick={() => void setSettings({ accent: c })} />)}</div>
            </Field>
          </section>

          <section className="card col">
            <h2>Avisos en este {platformName}</h2>
            <div className="row between nw"><div><b>Recibir avisos aquí</b><div className="muted small">Tareas y hábitos con hora.</div></div><Switch on={device.notify} onChange={(v) => void setNotify(v)} label="Recibir avisos" /></div>
            <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => void testNotify()}>Probar un aviso</button>
            {isTauri && auto != null && <div className="row between nw"><div><b>Abrir al prender el computador</b><div className="muted small">Queda escondido al lado del reloj.</div></div><Switch on={auto} onChange={(v) => void setAutostart(v)} label="Abrir al prender" /></div>}
            {isIOS && !isStandalone && (
              <p className="small" style={{ background: '#fef3c7', color: '#92400e', padding: '10px 12px', borderRadius: 12 }}>
                📱 Para usarla como app nativa en iPhone: toca <b>Compartir</b> en Safari y elige <b>Agregar a inicio</b>.
              </p>
            )}
            <Field label="Avisar cuántos minutos antes"><In type="number" min={0} max={120} value={s.lead_minutes} label="Minutos antes" onCommit={(v) => void setSettings({ lead_minutes: numIn(v, 0, 120, 10) })} /></Field>
          </section>

          <section className="card col">
            <h2>Menú y secciones</h2>
            <p className="muted small">Arrastra para ordenar o apaga lo que no uses.</p>
            <Reorder items={mergeToggles(s.sections, SECTIONS, 'inicio')} label={sectionLabel} locked="inicio" onChange={(sections) => void setSettings({ sections })} />
          </section>

          <section className="card col">
            <h2>Tarjetas del Inicio</h2>
            <p className="muted small">Elige qué se ve primero al abrir la app.</p>
            <Reorder items={mergeToggles(s.home_cards, HOME_CARDS)} label={homeCardLabel} onChange={(home_cards) => void setSettings({ home_cards })} />
          </section>

          <section className="card col">
            <h2>Respaldo y cuenta</h2>
            <div className="row">
              <button className="btn ghost sm" onClick={() => void exportJson()}>Bajar respaldo JSON</button>
              <button className="btn ghost sm" onClick={() => void exportCsv()}>Bajar tablas CSV</button>
            </div>
            <button className="btn ghost danger sm" style={{ alignSelf: 'flex-start' }} onClick={() => void logout()}>Cerrar sesión</button>
          </section>
        </div>
      </div>
    </>
  )
}
