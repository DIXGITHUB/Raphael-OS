import { useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import type { Habit, LuciusAccessory, LuciusRoom, LuciusState, LuciusTone } from '../lib/types'
import { addDays, DAYS_SHORT, fmtLong, today } from '../lib/dates'
import {
  habitAmount, habitDone, habitGoal, habitRate, habitScheduled, habitStreaks, habitTrend,
  habitWeekCount, habitWeekDone, isWeeklyHabit, type Trend,
} from '../lib/logic'
import { HABIT_COLORS, HABIT_EMOJIS } from '../lib/defaults'
import {
  availableCarrots, challengeProgress, earnedCarrots, hardDayUsedThisWeek, mergeLuciusState,
  pickDialogue, playCozySound, PULITAS_ACCESSORIES, PULITAS_ROOMS, roomLabel, SNACK_COST, type BunnyMood,
} from '../lib/lucius'
import { LuciusCat, LuciusHouse, YearHeatmap } from '../components/LuciusArt'
import { Bar, Confetti, Empty, Field, Head, Heatmap, Icon, IC, Modal, Pill, Ring, Seg, useConfirm } from '../ui'

const TREND: Record<Trend, { icon: string; text: string }> = {
  up: { icon: '↗', text: 'Vas mejorando' }, down: { icon: '↘', text: 'Vas bajando' },
  flat: { icon: '→', text: 'Te mantienes' }, new: { icon: '•', text: 'Recién empezando' },
}

/** Suma (o resta) al registro del día. Para hábitos de sí/no, alterna entre hecho y no hecho. */
export function useHabitLog() {
  const { data, insert, update, remove } = useStore()
  return (h: Habit, date: string, amount: number) => {
    const log = data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === date)
    const v = Math.max(0, amount)
    if (log) return v === 0 ? remove('ros_habit_logs', log.id) : update('ros_habit_logs', log.id, { amount: v })
    if (v > 0) return insert('ros_habit_logs', { habit_id: h.id, date, amount: v })
  }
}

/** Tarjeta protagonista para hábitos especiales semanales (ej. Hacer ejercicio 3×/semana). */
export function SpecialHabitCard({
  h, date, onEdit, onComplete,
}: {
  h: Habit
  date: string
  onEdit?: (h: Habit) => void
  onComplete?: (h: Habit) => void
}) {
  const { data } = useStore()
  const log = useHabitLog()
  const [burst, setBurst] = useState(0)
  const target = h.weekly_target ?? 3
  const weekCount = habitWeekCount(h, data.ros_habit_logs, date)
  const weekComplete = habitWeekDone(h, data.ros_habit_logs, date)
  const doneToday = habitDone(h, habitAmount(data.ros_habit_logs, h.id, date))
  const streak = habitStreaks(h, data.ros_habit_logs, today()).current

  const tap = () => {
    const next = doneToday ? 0 : 1
    if (!doneToday) {
      setBurst((b) => b + 1)
      onComplete?.(h)
    }
    void log(h, date, next)
  }

  return (
    <div className={`special-habit${weekComplete ? ' week-done' : ''}${doneToday ? ' today-done' : ''}`} data-testid="special-habit-card">
      <div className="special-top">
        <div className="row nw" style={{ gap: 10 }}>
          <span className="special-ic" aria-hidden="true">{h.emoji}</span>
          <div className="grow">
            <div className="row" style={{ gap: 6 }}>
              <span className="special-badge">⭐ HÁBITO ESTRELLA</span>
              <span className="special-carrot">+3 🐟</span>
            </div>
            <h3 className="special-title">{h.name}</h3>
            <div className="small muted">{h.subtitle || `${target} veces por semana`}</div>
          </div>
        </div>
        {onEdit && <button type="button" className="btn ghost icon" onClick={() => onEdit(h)} aria-label={`Editar ${h.name}`}><Icon d={IC.edit} size={16} /></button>}
      </div>

      <div className="special-progress">
        <div className="special-dots" aria-label={`${weekCount} de ${target} esta semana`}>
          {Array.from({ length: target }, (_, i) => (
            <div key={i} className={`special-dot${i < weekCount ? ' on' : ''}`}>
              {i < weekCount ? '🔥' : i + 1}
            </div>
          ))}
        </div>
        <div className="special-meta">
          <b>{weekCount} de {target} esta semana</b>
          <span className="small muted">
            {weekComplete ? '¡Meta semanal cumplida! 🏆' : `Te ${target - weekCount === 1 ? 'falta 1 sesión' : `faltan ${target - weekCount} sesiones`}`}
            {streak > 0 ? ` · 🔥 ${streak} ${streak === 1 ? 'semana' : 'semanas'} seguidas` : ''}
          </span>
        </div>
      </div>

      <div className="special-actions">
        <button type="button" className={`btn special-btn${doneToday ? ' done' : ''}`} onClick={tap} data-testid="habit-tap">
          {doneToday ? '✓ ¡Entrenamiento de hoy listo!' : `⚡ Marcar ${h.name} hoy`}
          {burst > 0 && doneToday && <Confetti key={burst} color="#f59e0b" />}
        </button>
      </div>
    </div>
  )
}

/** Tarjeta rápida de hábito diario (1 toque, sin fotos). */
export function HabitCard({
  h, date, onEdit, onComplete,
}: {
  h: Habit
  date: string
  onEdit?: (h: Habit) => void
  onComplete?: (h: Habit) => void
}) {
  const { data } = useStore()
  const log = useHabitLog()
  const [burst, setBurst] = useState(0)
  const amount = habitAmount(data.ros_habit_logs, h.id, date)
  const goal = habitGoal(h)
  const done = habitDone(h, amount)
  const streak = habitStreaks(h, data.ros_habit_logs, today()).current
  const tap = () => {
    const next = h.goal_type === 'count' ? (done ? 0 : amount + 1) : done ? 0 : 1
    if (!done && next >= goal) {
      setBurst((b) => b + 1)
      onComplete?.(h)
    }
    void log(h, date, next)
  }
  return (
    <div className={'habit' + (done ? ' done' : '')} style={{ ['--c' as string]: h.color }} data-testid="habit-card">
      <button type="button" onClick={tap} aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${h.name}`} aria-pressed={done} style={{ background: 'none', border: 0, padding: 0, position: 'relative' }} data-testid="habit-tap">
        <Ring value={amount / goal} color={h.color} size={62}>{done ? '✓' : h.emoji}</Ring>
        {burst > 0 && done && <Confetti key={burst} color={h.color} />}
      </button>
      <div className="grow" role={onEdit ? 'button' : undefined} tabIndex={onEdit ? 0 : undefined} onClick={() => onEdit?.(h)} style={{ cursor: onEdit ? 'pointer' : undefined }}>
        <b>{h.name}</b>
        <div className="s">
          {h.goal_type === 'count'
            ? `${amount} de ${goal} ${h.unit}`
            : done
              ? '¡Listo por hoy! +1 🐟'
              : h.subtitle || 'Toca el círculo para marcarlo'}
          {h.time ? ` · 🔔 ${h.time.slice(0, 5)}` : ''}
        </div>
        {streak > 0 && <div className="s" style={{ color: h.color, fontWeight: 600 }}>🔥 {streak} {streak === 1 ? 'día' : 'días'} seguidos</div>}
      </div>
      {h.goal_type === 'count' && amount > 0 && <button type="button" className="btn ghost sm" onClick={() => void log(h, date, amount - 1)} aria-label={`Restar uno a ${h.name}`}>−1</button>}
    </div>
  )
}

function HabitForm({ habit, onClose }: { habit: Partial<Habit>; onClose: () => void }) {
  const { insert, update, remove, data } = useStore()
  const confirm = useConfirm()
  const [f, setF] = useState<Partial<Habit>>({
    name: '', emoji: '✅', color: HABIT_COLORS[0], days: [0, 1, 2, 3, 4, 5, 6], time: null,
    goal_type: 'bool', goal_amount: 1, unit: 'veces', room: 'estudio', weekly_target: null, special: false, subtitle: '',
    ...habit,
  })
  const set = (p: Partial<Habit>) => setF((x) => ({ ...x, ...p }))
  const isWeekly = !!(f.weekly_target && f.weekly_target > 0)
  const ok = !!(f.name || '').trim() && (isWeekly || (f.days ?? []).length > 0)
  const save = () => {
    if (!ok) return
    const row = {
      name: f.name!.trim(),
      emoji: f.emoji!,
      color: f.color!,
      days: isWeekly ? [0, 1, 2, 3, 4, 5, 6] : f.days!,
      time: f.time || null,
      goal_type: isWeekly ? ('bool' as const) : f.goal_type!,
      goal_amount: !isWeekly && f.goal_type === 'count' ? Math.max(1, Number(f.goal_amount) || 1) : 1,
      unit: (f.unit || 'veces').trim(),
      room: f.room || 'estudio',
      weekly_target: isWeekly ? Math.max(1, Math.min(7, Number(f.weekly_target) || 3)) : null,
      special: Boolean(f.special),
      subtitle: (f.subtitle || '').trim(),
    }
    if (habit.id) void update('ros_habits', habit.id, row)
    else void insert('ros_habits', { ...row, archived: false, sort: Math.max(0, ...data.ros_habits.map((h) => h.sort)) + 1 })
    onClose()
  }
  return (
    <Modal title={habit.id ? 'Editar hábito' : 'Nuevo hábito'} onClose={onClose}>
      <div className="form">
        <Field label="Nombre" full><input className="in" data-testid="habit-name" autoFocus value={f.name || ''} onChange={(e) => set({ name: e.target.value })} placeholder="Ej: Leer, Tomar agua, Hacer ejercicio" /></Field>
        <Field label="Detalle corto (opcional)" full><input className="in" value={f.subtitle || ''} onChange={(e) => set({ subtitle: e.target.value })} placeholder="Ej: 10 páginas, 1 video y 3 líneas de notas…" /></Field>
        <Field label="Cuarto de la casa" full>
          <div className="chips">
            {PULITAS_ROOMS.map((r) => (
              <button key={r.id} type="button" className={'chip' + (f.room === r.id ? ' on' : '')} onClick={() => set({ room: r.id })}>{r.emoji} {r.name}</button>
            ))}
          </div>
        </Field>
        <Field label="Frecuencia" full>
          <Seg
            value={isWeekly ? 'weekly' : 'daily'}
            onChange={(v) => set(v === 'weekly' ? { weekly_target: 3, special: true } : { weekly_target: null, special: false })}
            options={[{ id: 'daily', label: 'Diario / por días' }, { id: 'weekly', label: '⭐ Veces por semana' }]}
          />
        </Field>
        {isWeekly ? (
          <Field label="¿Cuántas veces por semana?" full>
            <input className="in" type="number" min={1} max={7} inputMode="numeric" value={f.weekly_target ?? 3} onChange={(e) => set({ weekly_target: Math.max(1, Math.min(7, Number(e.target.value) || 1)) })} />
          </Field>
        ) : (
          <>
            <Field label="¿Qué días toca?" full>
              <div className="chips">{DAYS_SHORT.map((d, i) => {
                const on = (f.days ?? []).includes(i)
                return <button key={i} type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => set({ days: on ? f.days!.filter((x) => x !== i) : [...(f.days ?? []), i].sort() })}>{d}</button>
              })}</div>
            </Field>
            <Field label="Meta del día" full><Seg value={f.goal_type!} onChange={(v) => set({ goal_type: v })} options={[{ id: 'bool', label: 'Sí o no' }, { id: 'count', label: 'Cantidad' }]} /></Field>
            {f.goal_type === 'count' && <>
              <Field label="¿Cuánto?"><input className="in" type="number" min={1} inputMode="numeric" value={f.goal_amount ?? 1} onChange={(e) => set({ goal_amount: Number(e.target.value) })} /></Field>
              <Field label="¿De qué?"><input className="in" value={f.unit || ''} onChange={(e) => set({ unit: e.target.value })} placeholder="veces, litros, páginas…" /></Field>
            </>}
          </>
        )}
        <Field label="Ícono" full><div className="chips">{HABIT_EMOJIS.map((e) => <button key={e} type="button" className={'dot' + (f.emoji === e ? ' on' : '')} aria-pressed={f.emoji === e} onClick={() => set({ emoji: e })}>{e}</button>)}</div></Field>
        <Field label="Color" full><div className="chips">{HABIT_COLORS.map((c) => <button key={c} type="button" className={'dot' + (f.color === c ? ' on' : '')} aria-pressed={f.color === c} style={{ background: c }} onClick={() => set({ color: c })} />)}</div></Field>
        <Field label="Hora (opcional)" hint="Si le pones hora, te avisa antes."><input className="in" type="time" value={f.time || ''} onChange={(e) => set({ time: e.target.value || null })} /></Field>
      </div>
      <div className="row between" style={{ marginTop: 14 }}>
        {habit.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: '¿Borrar este hábito?', text: 'Se borra también todo su historial.' })) { void remove('ros_habits', habit.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="habit-save" disabled={!ok} onClick={save}>Guardar</button></div>
      </div>
    </Modal>
  )
}

function AnnualProgress({ habits, onEdit }: { habits: Habit[]; onEdit: (h: Habit) => void }) {
  const { data } = useStore()
  const logs = data.ros_habit_logs
  const day = today()
  const yearStart = `${day.slice(0, 4)}-01-01`

  const dailyHabits = useMemo(() => habits.filter((h) => !isWeeklyHabit(h)), [habits])
  const specialHabits = useMemo(() => habits.filter((h) => isWeeklyHabit(h)), [habits])

  const dayStats = useMemo(() => {
    const byDate = new Map<string, { count: number; special: boolean }>()
    const byId = new Map(habits.map((h) => [h.id, h]))
    for (const l of logs) {
      const h = byId.get(l.habit_id)
      if (!h || !habitDone(h, l.amount)) continue
      const cur = byDate.get(l.date) ?? { count: 0, special: false }
      cur.count += 1
      if (h.special) cur.special = true
      byDate.set(l.date, cur)
    }
    return byDate
  }, [habits, logs])

  const yearActiveDays = useMemo(() => [...dayStats.keys()].filter((d) => d >= yearStart && d <= day).length, [dayStats, yearStart, day])
  const totalCheckins = useMemo(() => [...dayStats.values()].reduce((a, b) => a + b.count, 0), [dayStats])
  const specialTotal = useMemo(() => logs.filter((l) => specialHabits.some((h) => h.id === l.habit_id && habitDone(h, l.amount))).length, [logs, specialHabits])

  const allLevel = (d: string) => {
    const st = dayStats.get(d)
    if (!st) return 0
    const denom = Math.max(1, dailyHabits.length || habits.length)
    return Math.min(1, st.count / denom)
  }

  const dayDetail = (d: string) => {
    const st = dayStats.get(d)
    if (!st) return 'Sin hábitos registrados ese día'
    return `${st.count} ${st.count === 1 ? 'hábito cumplido' : 'hábitos cumplidos'}${st.special ? ' · 💪 Entrenamiento' : ''}`
  }

  return (
    <div className="col">
      <div className="card col">
        <div className="card-h">
          <h2>Diagrama del año</h2>
          <span className="muted small">Estilo GitHub · 52 semanas</span>
        </div>
        <div className="grid g3" style={{ gap: 10 }}>
          <div className="kpi"><span>Días activos</span><b>{yearActiveDays}</b></div>
          <div className="kpi"><span>Hábitos cumplidos</span><b>{totalCheckins}</b></div>
          <div className="kpi"><span>Entrenamientos 💪</span><b>{specialTotal}</b></div>
        </div>
        <YearHeatmap end={day} level={allLevel} detail={dayDetail} color="#059669" />
      </div>

      <div className="grid g2">
        {habits.map((h) => {
          const st = habitStreaks(h, logs, day)
          const weekly = isWeeklyHabit(h)
          const r7 = weekly ? null : habitRate(h, logs, day, 7)
          const r30 = weekly ? null : habitRate(h, logs, day, 30)
          const tr = weekly ? null : habitTrend(h, logs, day)
          const level = (d: string) => {
            if (weekly) return habitDone(h, habitAmount(logs, h.id, d)) ? 1 : 0
            return habitScheduled(h, d) ? Math.min(1, habitAmount(logs, h.id, d) / habitGoal(h)) : null
          }
          return (
            <div key={h.id} className="card col" data-testid="habit-progress">
              <div className="row between nw">
                <h3 className="cut">{h.emoji} {h.name}</h3>
                {weekly ? <Pill tone="warn">⭐ {h.weekly_target}×/sem</Pill> : tr && <span className={'trend ' + tr.trend}>{TREND[tr.trend].icon} {TREND[tr.trend].text}</span>}
              </div>
              <div className="stats">
                <div className="stat"><b>🔥 {st.current}</b><span>{weekly ? 'semanas seguidas' : 'racha actual'}</span></div>
                <div className="stat"><b>🏆 {st.best}</b><span>{weekly ? 'mejor racha (sem)' : 'mejor racha'}</span></div>
                {weekly ? (
                  <div className="stat"><b>{habitWeekCount(h, logs, day)}/{h.weekly_target}</b><span>esta semana</span></div>
                ) : (
                  <>
                    <div className="stat"><b>{r7 == null ? '—' : r7 + '%'}</b><span>7 días</span></div>
                    <div className="stat"><b>{r30 == null ? '—' : r30 + '%'}</b><span>30 días</span></div>
                  </>
                )}
              </div>
              <Heatmap level={level} end={day} weeks={16} color={h.color} title={(d) => `${fmtLong(d)}: ${habitDone(h, habitAmount(logs, h.id, d)) ? 'Cumplido' : 'Sin marcar'}`} />
              <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => onEdit(h)}>Editar hábito</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WardrobeAndMemories({
  state, carrots, onPatch, onFeed,
}: {
  state: LuciusState
  carrots: number
  onPatch: (patch: Partial<LuciusState>) => void
  onFeed: () => void
}) {
  const [dedText, setDedText] = useState('')
  const addDedication = () => {
    const t = dedText.trim()
    if (!t) return
    onPatch({ dedications: [{ id: crypto.randomUUID(), text: t, date: today() }, ...state.dedications] })
    setDedText('')
  }
  const equipOrBuy = (id: LuciusAccessory, cost: number) => {
    if (state.unlocked.includes(id)) {
      onPatch({ accessory: id })
      playCozySound('pop', state.muted)
      return
    }
    if (carrots < cost) return
    onPatch({
      unlocked: [...state.unlocked, id],
      accessory: id,
      spentCarrots: state.spentCarrots + cost,
    })
    playCozySound('binky', state.muted)
  }

  return (
    <div className="col">
      <div className="card col">
        <div className="row between">
          <div>
            <h2>🐟 Zanahorias Doradas y Armario</h2>
            <p className="muted small">Ganas +1 🐟 por hábito diario y +3 🐟 por cada entrenamiento.</p>
          </div>
          <div className="carrot-pill">🐟 {carrots} disponibles</div>
        </div>

        <div className="snack-box">
          <LuciusCat mood="idle" accessory={state.accessory} size={86} />
          <div className="grow">
            <b>Dar snack a Lucius</b>
            <p className="muted small">Le das una pececito crujiente ({SNACK_COST} 🐟). Snacks dados: {state.snacksGiven}.</p>
          </div>
          <button type="button" className="btn" disabled={carrots < SNACK_COST} onClick={onFeed}>
            🐟 Dar ({SNACK_COST})
          </button>
        </div>

        <div className="grid g3" style={{ gap: 10 }}>
          {PULITAS_ACCESSORIES.map((a) => {
            const owned = state.unlocked.includes(a.id)
            const equipped = state.accessory === a.id
            return (
              <div key={a.id} className={`acc-card${equipped ? ' on' : ''}`}>
                <div className="acc-ic">{a.emoji}</div>
                <b>{a.name}</b>
                <p className="muted small">{a.desc}</p>
                <button
                  type="button"
                  className={equipped ? 'btn soft sm block' : owned ? 'btn ghost sm block' : 'btn sm block'}
                  disabled={!owned && carrots < a.cost}
                  onClick={() => equipOrBuy(a.id, a.cost)}
                >
                  {equipped ? '✓ Puesto' : owned ? 'Poner' : `Desbloquear · ${a.cost} 🐟`}
                </button>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card col memorial-card">
        <div>
          <h2>💛 Rincón de Recuerdos de Lucius</h2>
          <p className="muted small">Siempre acompañándote mientras construyes tu mejor versión.</p>
        </div>
        <div className="pulita-photos">
          <figure className="polaroid">
            <img src="/lucius-1.jpg" alt="Lucius durmiendo acurrucado" />
            <figcaption>Siempre contigo 💛</figcaption>
          </figure>
          <figure className="polaroid">
            <img src="/lucius-2.jpg" alt="Lucius saliendo de un sombrero de mago" />
            <figcaption>Lucius el mago 🎩✨</figcaption>
          </figure>
        </div>

        <div className="quick">
          <input
            className="in"
            value={dedText}
            onChange={(e) => setDedText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addDedication() }}
            placeholder="Escribe una dedicatoria o recuerdo para Lucius…"
          />
          <button type="button" className="btn" disabled={!dedText.trim()} onClick={addDedication}>Guardar</button>
        </div>

        {state.dedications.length > 0 && (
          <ul className="list">
            {state.dedications.map((d) => (
              <li key={d.id} className="item">
                <div className="grow">
                  <div className="t">{d.text}</div>
                  <div className="s">{fmtLong(d.date)}</div>
                </div>
                <button
                  type="button"
                  className="btn ghost icon"
                  aria-label="Borrar dedicatoria"
                  onClick={() => onPatch({ dedications: state.dedications.filter((x) => x.id !== d.id) })}
                >
                  <Icon d={IC.trash} size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default function Lucius() {
  const { data, setSettings } = useStore()
  const state = useMemo(() => mergeLuciusState(data.settings.lucius), [data.settings.lucius])
  const [view, setView] = useState<'hoy' | 'progreso' | 'armario'>('hoy')
  const [edit, setEdit] = useState<Partial<Habit> | null>(null)
  const [date, setDate] = useState(today())
  const [activeRoom, setActiveRoom] = useState<LuciusRoom | null>(null)
  const [tempMood, setTempMood] = useState<BunnyMood | null>(null)
  const [dialogue, setDialogue] = useState(() => pickDialogue(state.tone, 'greeting'))
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const day = today()
  const habits = useMemo(() => data.ros_habits.filter((h) => !h.archived).sort((a, b) => a.sort - b.sort), [data.ros_habits])
  const specialHabits = useMemo(() => habits.filter((h) => isWeeklyHabit(h)), [habits])
  const dailyHabits = useMemo(() => habits.filter((h) => !isWeeklyHabit(h)), [habits])
  const due = useMemo(() => dailyHabits.filter((h) => h.days.includes((new Date(date + 'T12:00').getDay() + 6) % 7)), [dailyHabits, date])
  const doneN = due.filter((h) => habitDone(h, habitAmount(data.ros_habit_logs, h.id, date))).length

  const visibleDaily = activeRoom ? due.filter((h) => (h.room ?? 'estudio') === activeRoom) : due
  const visibleSpecial = activeRoom ? specialHabits.filter((h) => (h.room ?? 'estudio') === activeRoom) : specialHabits

  const carrots = useMemo(() => availableCarrots(habits, data.ros_habit_logs, state), [habits, data.ros_habit_logs, state])
  const totalEarned = useMemo(() => earnedCarrots(habits, data.ros_habit_logs), [habits, data.ros_habit_logs])
  const challenge = useMemo(() => challengeProgress(state, day), [state, day])
  const hardUsed = hardDayUsedThisWeek(state, day)
  const isHardToday = hardUsed === day

  const patchLucius = (patch: Partial<LuciusState>) => {
    void setSettings({ lucius: { ...state, ...patch } })
  }

  const flashMood = (m: BunnyMood, ms = 2400) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setTempMood(m)
    timerRef.current = setTimeout(() => setTempMood(null), ms)
  }

  const baseMood: BunnyMood = useMemo(() => {
    const h = new Date().getHours()
    if (h >= 23 || h < 6) return 'sleeping'
    if (due.length > 0 && doneN === due.length) return 'happy'
    if (h >= 19 && doneN === 0 && due.length > 0) return 'sad'
    return 'idle'
  }, [doneN, due.length])

  const mood = tempMood ?? baseMood

  const onHabitComplete = (h: Habit) => {
    setActiveRoom(h.room ?? 'estudio')
    flashMood('happy', 2600)
    if (h.special) {
      playCozySound('special', state.muted)
      setDialogue(pickDialogue(state.tone, 'special'))
    } else if (doneN + 1 >= due.length && due.length > 0) {
      playCozySound('special', state.muted)
      setDialogue(pickDialogue(state.tone, 'all_done'))
    } else {
      playCozySound('binky', state.muted)
      setDialogue(pickDialogue(state.tone, 'done'))
    }
  }

  const onPet = () => {
    flashMood('petting', 2200)
    playCozySound('pet', state.muted)
    setDialogue(pickDialogue(state.tone, 'pet'))
  }

  const onFeed = () => {
    if (carrots < SNACK_COST) return
    patchLucius({ spentCarrots: state.spentCarrots + SNACK_COST, snacksGiven: state.snacksGiven + 1 })
    setView('hoy')
    flashMood('eating', 2800)
    playCozySound('eat', state.muted)
    setDialogue(pickDialogue(state.tone, 'eat'))
  }

  const onSelectRoom = (r: LuciusRoom) => {
    const next = activeRoom === r ? null : r
    setActiveRoom(next)
    playCozySound('pop', state.muted)
    if (next) setDialogue(pickDialogue(state.tone, 'room', roomLabel(next, state)))
  }

  const toggleHardDay = () => {
    if (hardUsed) return
    patchLucius({ hardDays: [...state.hardDays, day] })
    flashMood('petting', 2400)
    playCozySound('pet', state.muted)
    setDialogue(pickDialogue(state.tone, 'hard_day'))
  }

  const cycleTone = () => {
    const order: LuciusTone[] = ['chileno', 'tierno', 'motivador']
    const next = order[(order.indexOf(state.tone) + 1) % order.length]
    patchLucius({ tone: next })
    setDialogue(pickDialogue(next, 'greeting'))
  }

  const toneLabel: Record<LuciusTone, string> = { chileno: 'Chileno', tierno: 'Tierno', motivador: 'Motivador' }

  return (
    <>
      <Head
        title="Lucius"
        sub={due.length ? `${doneN} de ${due.length} hábitos diarios hoy · 🐟 ${carrots}` : 'Construye la casita de Lucius día a día'}
      >
        <button className="btn ghost sm" onClick={cycleTone} title="Cambiar tono de Lucius">💬 {toneLabel[state.tone]}</button>
        <button className="btn ghost icon" onClick={() => patchLucius({ muted: !state.muted })} aria-label={state.muted ? 'Activar sonidos' : 'Silenciar sonidos'} title={state.muted ? 'Activar sonidos' : 'Silenciar'}>
          {state.muted ? '🔇' : '🔊'}
        </button>
        <button className="btn" data-testid="habit-new" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Nuevo</button>
      </Head>

      <div className="col">
        <Seg
          value={view}
          onChange={setView}
          label="Vista de Lucius"
          options={[
            { id: 'hoy', label: '🏠 Casa y Hoy' },
            { id: 'progreso', label: '🟩 Progreso anual' },
            { id: 'armario', label: `🎩 Armario (${carrots} 🐟)` },
          ]}
        />

        {view === 'hoy' && (
          <>
            <LuciusHouse
              state={state}
              habits={habits}
              logs={data.ros_habit_logs}
              activeRoom={activeRoom}
              mood={mood}
              dialogue={dialogue}
              onSelectRoom={onSelectRoom}
              onPet={onPet}
              onNextDialogue={() => setDialogue(pickDialogue(state.tone, doneN === 0 && new Date().getHours() >= 19 ? 'sad' : 'greeting'))}
            />

            {/* Barra Reto 66 días + Escudo Día Difícil */}
            <div className="card tight col" style={{ gap: 8 }}>
              <div className="row between">
                <div className="row" style={{ gap: 6 }}>
                  <b>{challenge.emoji} Día {challenge.day} de 66</b>
                  <Pill tone="accent">{challenge.stage}</Pill>
                  {isHardToday && <Pill tone="warn">🛡️ Día Difícil activo</Pill>}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="small muted">🐟 {totalEarned} ganadas</span>
                  {!hardUsed && (
                    <button type="button" className="btn ghost sm" onClick={toggleHardDay} title="1 vez por semana: haz versión mini sin culpa">
                      🛡️ Día difícil
                    </button>
                  )}
                </div>
              </div>
              <Bar value={challenge.day / 66} color="#c67d4b" label={`Día ${challenge.day} de 66`} />
            </div>

            {/* Selector de fecha + filtro de cuarto */}
            <div className="row between">
              <div className="row nw">
                <button className="btn ghost icon" aria-label="Día anterior" onClick={() => setDate(addDays(date, -1))}><Icon d={IC.left} /></button>
                <b>{date === day ? 'Hoy' : date === addDays(day, -1) ? 'Ayer' : fmtLong(date)}</b>
                <button className="btn ghost icon" aria-label="Día siguiente" disabled={date >= day} onClick={() => setDate(addDays(date, 1))}><Icon d={IC.right} /></button>
              </div>
              <div className="row" style={{ gap: 8 }}>
                {activeRoom && (
                  <button type="button" className="chip on" onClick={() => setActiveRoom(null)}>
                    {roomLabel(activeRoom, state)} ×
                  </button>
                )}
                {due.length > 0 && (
                  <Ring value={doneN / due.length} size={42} stroke={5} color="#c67d4b">
                    <small style={{ fontSize: 11, fontWeight: 700 }}>{Math.round((doneN / due.length) * 100)}%</small>
                  </Ring>
                )}
              </div>
            </div>

            {!habits.length ? (
              <div className="card">
                <Empty icon="🐱" title="Crea tu primer hábito" text="Cada hábito que marcas hace crecer la casita de Lucius.">
                  <button className="btn" onClick={() => setEdit({})}>Crear hábito</button>
                </Empty>
              </div>
            ) : (
              <>
                {/* Hábito Especial Semanal (Hacer ejercicio 3x/semana) */}
                {visibleSpecial.map((h) => (
                  <SpecialHabitCard key={h.id} h={h} date={date} onEdit={setEdit} onComplete={onHabitComplete} />
                ))}

                {/* Hábitos Diarios */}
                {visibleDaily.length > 0 ? (
                  <div className="grid g2">
                    {visibleDaily.map((h) => (
                      <HabitCard key={h.id} h={h} date={date} onEdit={setEdit} onComplete={onHabitComplete} />
                    ))}
                  </div>
                ) : !visibleSpecial.length ? (
                  <div className="card"><Empty icon="🏠" title="No hay hábitos en este cuarto todavía" text="Toca otro cuarto o crea un hábito nuevo aquí." /></div>
                ) : null}

                {due.length > 0 && doneN === due.length && (
                  <div className="card center" style={{ background: '#fef3c7', borderColor: '#fde68a' }}>
                    <b>🎉 ¡Día completo!</b> <span className="muted">Lucius está saltando de felicidad.</span>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {view === 'progreso' && <AnnualProgress habits={habits} onEdit={setEdit} />}

        {view === 'armario' && (
          <WardrobeAndMemories state={state} carrots={carrots} onPatch={patchLucius} onFeed={onFeed} />
        )}
      </div>

      {edit && <HabitForm habit={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
