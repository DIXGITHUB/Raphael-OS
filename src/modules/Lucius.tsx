import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import type { Habit, LuciusAccessory, LuciusHouseTheme, LuciusRoom, LuciusState, LuciusTone } from '../lib/types'
import { DAYS_SHORT, today } from '../lib/dates'
import { habitDone, habitScheduled, habitStreaks, habitWeekCount, habitWeekDone, isWeeklyHabit } from '../lib/logic'
import {
  challengeProgress, dailyHabitSummary, earnedCarrots, hardDayUsedThisWeek, HOUSE_THEMES,
  isHardDay, luciusDialogue, mergeLuciusState, playCozySound, PULITAS_ACCESSORIES, PULITAS_ROOMS,
  roomLabel, SNACKS, type BunnyMood,
} from '../lib/lucius'
import { AccessoryPreview, LuciusCat, LuciusHouse, YearHeatmap } from '../components/LuciusArt'
import { Bar, Empty, Field, Head, Icon, IC, Modal, Pill, Seg, useConfirm } from '../ui'

const COLORS = ['#d97706', '#2563eb', '#16a34a', '#7c3aed', '#dc2626', '#0d9488', '#db2777']
const EMOJIS = ['📖', '🏋️', '💧', '🛏️', '🪥', '✍️', '🏃', '🧘', '🎯', '🎸', '🧠']

export function HabitCard({
  h,
  date,
  onEdit,
  onDone,
}: {
  h: Habit
  date: string
  onEdit?: (h: Habit) => void
  onDone?: (h: Habit, nowDone: boolean) => void
}) {
  const { data, insert, update, remove } = useStore()
  const log = data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === date)
  const amount = log?.amount ?? 0
  const done = habitDone(h, amount)
  const st = useMemo(() => habitStreaks(h, data.ros_habit_logs, date), [h, data.ros_habit_logs, date])
  const setAmount = async (n: number) => {
    const prev = done
    if (n <= 0) { if (log) await remove('ros_habit_logs', log.id) }
    else if (log) await update('ros_habit_logs', log.id, { amount: n })
    else await insert('ros_habit_logs', { habit_id: h.id, date, amount: n })
    const nowDone = habitDone(h, Math.max(0, n))
    if (nowDone && !prev) onDone?.(h, true)
  }

  return (
    <div className={'hab-item' + (done ? ' done' : '')} data-testid="habit-card">
      <button
        type="button"
        className={'check' + (done ? ' on' : '')}
        style={{ ['--c' as string]: h.color }}
        aria-label={done ? `Desmarcar ${h.name}` : `Marcar ${h.name}`}
        aria-pressed={done}
        onClick={() => void setAmount(done ? 0 : h.goal_amount)}
      >
        {done && <Icon d={IC.check} size={15} />}
      </button>

      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <b className="cut">{h.name}</b>
          {h.goal_type === 'count' && (
            <span className="hab-meta">{amount}/{h.goal_amount} {h.unit}</span>
          )}
        </div>
        <div className="small muted cut">
          {h.subtitle ? `${h.subtitle} · ` : ''}
          {st.current > 0 ? `Racha ${st.current}d` : 'Sin racha'}
          {h.time ? ` · ${h.time.slice(0, 5)}` : ''}
        </div>
      </div>

      {h.goal_type === 'count' && (
        <div className="row nw" style={{ gap: 4 }}>
          <button className="btn ghost sm" aria-label={`Restar ${h.name}`} onClick={() => void setAmount(Math.max(0, amount - 1))}>−</button>
          <button className="btn soft sm" aria-label={`Sumar ${h.name}`} onClick={() => void setAmount(amount + 1)}>+1</button>
        </div>
      )}
      {onEdit && (
        <button className="btn ghost icon sm" onClick={() => onEdit(h)} aria-label="Editar hábito">
          <Icon d={IC.edit} size={15} />
        </button>
      )}
    </div>
  )
}

function WeeklyHabitCard({
  h,
  date,
  onEdit,
  onDone,
}: {
  h: Habit
  date: string
  onEdit: (h: Habit) => void
  onDone: (h: Habit, nowDone: boolean) => void
}) {
  const { data, insert, update, remove } = useStore()
  const log = data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === date)
  const doneToday = habitDone(h, log?.amount ?? 0)
  const count = habitWeekCount(h, data.ros_habit_logs, date)
  const target = h.weekly_target ?? 3
  const weekComplete = habitWeekDone(h, data.ros_habit_logs, date)
  const st = useMemo(() => habitStreaks(h, data.ros_habit_logs, date), [h, data.ros_habit_logs, date])

  const toggleToday = async () => {
    if (doneToday) {
      if (log) await remove('ros_habit_logs', log.id)
    } else {
      if (log) await update('ros_habit_logs', log.id, { amount: 1 })
      else await insert('ros_habit_logs', { habit_id: h.id, date, amount: 1 })
      onDone(h, true)
    }
  }

  return (
    <div className={'weekly-card' + (weekComplete ? ' complete' : '')} data-testid="special-habit-card">
      <div className="row between" style={{ gap: 12 }}>
        <div className="col" style={{ gap: 3, minWidth: 0 }}>
          <div className="row" style={{ gap: 8 }}>
            <b style={{ fontSize: 15 }}>{h.name}</b>
            <Pill tone={weekComplete ? 'good' : 'accent'}>Semanal · {count}/{target}</Pill>
          </div>
          <span className="small muted">
            {h.subtitle || `Meta: ${target} sesiones esta semana`}
            {st.current > 0 ? ` · ${st.current} sem. seguidas` : ''}
          </span>
        </div>

        <div className="row nw" style={{ gap: 8 }}>
          <div className="weekly-dots" aria-label={`${count} de ${target} sesiones`}>
            {Array.from({ length: target }, (_, i) => (
              <span key={i} className={'weekly-dot' + (i < count ? ' on' : '')} />
            ))}
          </div>
          <button
            type="button"
            className={'btn sm ' + (doneToday ? 'soft' : '')}
            onClick={() => void toggleToday()}
          >
            {doneToday ? 'Hecho hoy' : 'Marcar hoy'}
          </button>
          <button className="btn ghost icon sm" onClick={() => onEdit(h)} aria-label="Editar hábito semanal">
            <Icon d={IC.edit} size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

function HabitForm({ habit, onClose }: { habit: Partial<Habit>; onClose: () => void }) {
  const { data, insert, update, remove } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(habit.name ?? '')
  const [subtitle, setSubtitle] = useState(habit.subtitle ?? '')
  const [emoji, setEmoji] = useState(habit.emoji ?? '🎯')
  const [color, setColor] = useState(habit.color ?? COLORS[0])
  const [room, setRoom] = useState<LuciusRoom>(habit.room ?? 'estudio')
  const [mode, setMode] = useState<'daily' | 'weekly'>(habit.weekly_target && habit.weekly_target > 0 ? 'weekly' : 'daily')
  const [weeklyTarget, setWeeklyTarget] = useState(habit.weekly_target ?? 3)
  const [days, setDays] = useState<number[]>(habit.days?.length ? habit.days : [1, 2, 3, 4, 5, 6, 7])
  const [time, setTime] = useState(habit.time?.slice(0, 5) ?? '')
  const [goalType, setGoalType] = useState<Habit['goal_type']>(habit.goal_type ?? 'bool')
  const [goalAmount, setGoalAmount] = useState(habit.goal_amount ?? 1)
  const [unit, setUnit] = useState(habit.unit ?? '')

  const toggleDay = (d: number) => setDays((a) => a.includes(d) ? (a.length > 1 ? a.filter((x) => x !== d) : a) : [...a, d].sort())
  const save = async () => {
    if (!name.trim()) return
    const isW = mode === 'weekly'
    const row = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      emoji: emoji.trim() || '🎯',
      color,
      room,
      days: isW ? [1, 2, 3, 4, 5, 6, 7] : days,
      time: time || null,
      goal_type: isW ? ('bool' as const) : goalType,
      goal_amount: !isW && goalType === 'count' ? Math.max(1, Number(goalAmount) || 1) : 1,
      unit: !isW && goalType === 'count' ? unit.trim() : '',
      weekly_target: isW ? Math.max(1, Math.min(7, Number(weeklyTarget) || 3)) : null,
      special: isW,
      archived: habit.archived ?? false,
      sort: habit.sort ?? data.ros_habits.length,
    }
    if (habit.id) await update('ros_habits', habit.id, row)
    else await insert('ros_habits', row)
    onClose()
  }
  const del = async () => {
    if (!habit.id) return
    if (await confirm({ title: '¿Borrar este hábito?', text: 'Se borra junto con su historial.', ok: 'Borrar', danger: true })) {
      await remove('ros_habits', habit.id)
      onClose()
    }
  }

  return (
    <Modal title={habit.id ? 'Editar hábito' : 'Nuevo hábito'} onClose={onClose}>
      <div className="col">
        <Field label="Nombre"><input className="in" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Leer 15 páginas" autoFocus /></Field>
        <Field label="Detalle corto (opcional)"><input className="in" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Ej: Antes de dormir" /></Field>
        <Field label="Frecuencia">
          <Seg value={mode} onChange={(v) => setMode(v as 'daily' | 'weekly')} label="Frecuencia" options={[
            { id: 'daily', label: 'Diario' },
            { id: 'weekly', label: 'Veces por semana' },
          ]} />
        </Field>
        {mode === 'weekly' ? (
          <Field label="Sesiones por semana">
            <input className="in" type="number" min={1} max={7} value={weeklyTarget} onChange={(e) => setWeeklyTarget(Number(e.target.value))} />
          </Field>
        ) : (
          <>
            <Field label="Tipo de registro">
              <Seg value={goalType} onChange={(v) => setGoalType(v as Habit['goal_type'])} label="Tipo" options={[
                { id: 'bool', label: 'Sí / No' },
                { id: 'count', label: 'Cantidad (veces, litros…)' },
              ]} />
            </Field>
            {goalType === 'count' && (
              <div className="form">
                <Field label="Meta diaria"><input className="in" type="number" min={1} value={goalAmount} onChange={(e) => setGoalAmount(Number(e.target.value))} /></Field>
                <Field label="Unidad"><input className="in" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="veces, litros, págs" /></Field>
              </div>
            )}
            <Field label="Días">
              <div className="chips">{DAYS_SHORT.map((d, i) => <button key={d} type="button" className={'chip' + (days.includes(i + 1) ? ' on' : '')} onClick={() => toggleDay(i + 1)}>{d}</button>)}</div>
            </Field>
          </>
        )}
        <Field label="Cuarto de la casa">
          <div className="chips">
            {PULITAS_ROOMS.map((r) => (
              <button key={r.id} type="button" className={'chip' + (room === r.id ? ' on' : '')} onClick={() => setRoom(r.id)}>
                {r.name}
              </button>
            ))}
          </div>
        </Field>
        <div className="form">
          <Field label="Color">
            <div className="chips">{COLORS.map((c) => <button key={c} type="button" className={'dot' + (color === c ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Color ${c}`} />)}</div>
          </Field>
          <Field label="Recordatorio (opcional)">
            <input className="in" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <Field label="Ícono opcional">
          <div className="chips">{EMOJIS.map((em) => <button key={em} type="button" className={'chip' + (emoji === em ? ' on' : '')} onClick={() => setEmoji(em)}>{em}</button>)}</div>
        </Field>
        <div className="row" style={{ marginTop: 4 }}>
          {habit.id && <button className="btn ghost danger" onClick={() => void del()}>Borrar</button>}
          <span className="grow" />
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={() => void save()}>{habit.id ? 'Guardar' : 'Crear'}</button>
        </div>
      </div>
    </Modal>
  )
}

export default function Lucius() {
  const { data, setSettings } = useStore()
  const td = today()
  const currentYear = Number(td.slice(0, 4))
  const [tab, setTab] = useState<'casa' | 'progreso' | 'armario'>('casa')
  const [shopCat, setShopCat] = useState<'head' | 'face' | 'house' | 'snacks'>('head')
  const [year, setYear] = useState(currentYear)
  const [selectedRoom, setSelectedRoom] = useState<LuciusRoom | null>(null)
  const [edit, setEdit] = useState<Partial<Habit> | null>(null)
  const [justDone, setJustDone] = useState<string | null>(null)
  const [petting, setPetting] = useState(false)
  const [eating, setEating] = useState(false)

  const state = useMemo(() => mergeLuciusState(data.settings.lucius), [data.settings.lucius])
  const patchState = (p: Partial<LuciusState>) => void setSettings({ lucius: { ...state, ...p } })

  const activeHabits = useMemo(() => data.ros_habits.filter((h) => !h.archived).sort((a, b) => a.sort - b.sort), [data.ros_habits])
  const weeklyHabits = useMemo(() => activeHabits.filter((h) => isWeeklyHabit(h) || h.special), [activeHabits])
  const dailyHabits = useMemo(() => activeHabits.filter((h) => !isWeeklyHabit(h) && !h.special && habitScheduled(h, td)), [activeHabits, td])
  const filteredDaily = selectedRoom ? dailyHabits.filter((h) => (h.room ?? 'estudio') === selectedRoom) : dailyHabits

  const doneDailyCount = dailyHabits.filter((h) => habitDone(h, data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === td)?.amount ?? 0)).length
  const totalFish = useMemo(() => earnedCarrots(activeHabits, data.ros_habit_logs), [activeHabits, data.ros_habit_logs])
  const availableFish = Math.max(0, totalFish - state.spentCarrots)
  const challenge = useMemo(() => challengeProgress(state.challengeStart, td), [state.challengeStart, td])
  const bestStreak = useMemo(() => Math.max(0, ...activeHabits.map((h) => habitStreaks(h, data.ros_habit_logs, td).current)), [activeHabits, data.ros_habit_logs, td])

  const hardToday = isHardDay(state, td)
  const hardUsed = hardDayUsedThisWeek(state, td)
  const hour = new Date().getHours()

  const mood: BunnyMood = eating ? 'eating' : petting ? 'petting' : justDone ? 'happy' : (dailyHabits.length > 0 && doneDailyCount >= dailyHabits.length) ? 'happy' : (hour >= 23 || hour < 6) ? 'sleeping' : 'idle'

  const dialogue = useMemo(() => luciusDialogue({
    tone: state.tone, doneCount: doneDailyCount, totalCount: dailyHabits.length, streak: bestStreak,
    hour, hardDay: hardToday, justCompleted: justDone, justPetted: petting, justAte: eating,
  }), [state.tone, doneDailyCount, dailyHabits.length, bestStreak, hour, hardToday, justDone, petting, eating])

  const onPet = () => {
    playCozySound('pet', state.muted)
    setPetting(true)
    setTimeout(() => setPetting(false), 1600)
  }

  const onHabitCompleted = (h: Habit, nowDone: boolean) => {
    if (!nowDone) return
    playCozySound(h.special || isWeeklyHabit(h) ? 'special' : 'binky', state.muted)
    setJustDone(h.name)
    setTimeout(() => setJustDone((cur) => (cur === h.name ? null : cur)), 2400)
  }

  const buyOrEquipAcc = (id: LuciusAccessory, cost: number) => {
    if (state.unlocked.includes(id)) {
      patchState({ accessory: state.accessory === id ? 'none' : id })
      playCozySound('pop', state.muted)
      return
    }
    if (availableFish < cost) return
    patchState({ unlocked: [...state.unlocked, id], accessory: id, spentCarrots: state.spentCarrots + cost })
    playCozySound('special', state.muted)
  }

  const buyOrEquipTheme = (id: LuciusHouseTheme, cost: number) => {
    const owned = (state.unlockedThemes ?? ['clasica']).includes(id)
    if (owned) {
      patchState({ houseTheme: id })
      playCozySound('pop', state.muted)
      return
    }
    if (availableFish < cost) return
    patchState({
      unlockedThemes: [...(state.unlockedThemes ?? ['clasica']), id],
      houseTheme: id,
      spentCarrots: state.spentCarrots + cost,
    })
    playCozySound('special', state.muted)
  }

  const giveSnack = (cost: number) => {
    if (availableFish < cost) return
    playCozySound('eat', state.muted)
    setEating(true)
    patchState({ spentCarrots: state.spentCarrots + cost, snacksGiven: state.snacksGiven + 1 })
    setTimeout(() => setEating(false), 2000)
  }

  const activateHardDay = () => {
    if (hardToday || hardUsed) return
    patchState({ hardDays: [...state.hardDays, td] })
    playCozySound('pop', state.muted)
  }

  return (
    <>
      <Head title="Lucius" sub={`Día ${challenge.day} de 66 · ${challenge.stage} · ${availableFish} pececitos`}>
        <button className="btn ghost sm" onClick={() => patchState({ muted: !state.muted })}>
          {state.muted ? 'Silenciado' : 'Sonido'}
        </button>
        <button className="btn" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Hábito</button>
      </Head>

      <div className="col">
        <Seg value={tab} onChange={(v) => setTab(v as typeof tab)} label="Vista de Lucius" options={[
          { id: 'casa', label: 'Casa y Hoy' },
          { id: 'progreso', label: 'Progreso anual' },
          { id: 'armario', label: `Tienda (${availableFish})` },
        ]} />

        {tab === 'casa' && (
          <>
            <LuciusHouse
              habits={activeHabits}
              logs={data.ros_habit_logs}
              state={state}
              mood={mood}
              dialogue={dialogue}
              selectedRoom={selectedRoom}
              onSelectRoom={setSelectedRoom}
              onPet={onPet}
            />

            <div className="card tight">
              <div className="row between" style={{ marginBottom: 6 }}>
                <div>
                  <b>Reto de 66 días · Día {challenge.day}</b>
                  <span className="small muted"> · {challenge.stage}</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <Pill tone={doneDailyCount === dailyHabits.length && dailyHabits.length > 0 ? 'good' : ''}>
                    Hoy: {doneDailyCount}/{dailyHabits.length}
                  </Pill>
                  {!hardToday && !hardUsed && (
                    <button className="btn ghost sm" onClick={activateHardDay}>Día Difícil</button>
                  )}
                  {hardToday && <Pill tone="accent">Día Difícil activo</Pill>}
                </div>
              </div>
              <Bar value={challenge.day / 66} color="var(--accent)" label="Progreso 66 días" />
            </div>

            {weeklyHabits.map((h) => (
              <WeeklyHabitCard key={h.id} h={h} date={td} onEdit={setEdit} onDone={onHabitCompleted} />
            ))}

            <section className="card col" style={{ gap: 8 }}>
              <div className="row between">
                <h2>{selectedRoom ? roomLabel(selectedRoom, state) : 'Hábitos diarios'}</h2>
                {selectedRoom && <button className="link" onClick={() => setSelectedRoom(null)}>Ver todos</button>}
              </div>
              {filteredDaily.length ? (
                filteredDaily.map((h) => <HabitCard key={h.id} h={h} date={td} onEdit={setEdit} onDone={onHabitCompleted} />)
              ) : (
                <Empty title="Aún no tienes hábitos" text="Toca + Hábito para crear tus primeros hábitos y hacer crecer la casa de Lucius." />
              )}
            </section>
          </>
        )}

        {tab === 'progreso' && (
          <div className="col">
            <div className="card col">
              <div className="row between">
                <h2>Mapa anual de hábitos</h2>
                <div className="row nw" style={{ gap: 4 }}>
                  <button className="btn ghost sm" onClick={() => setYear((y) => y - 1)}>← {year - 1}</button>
                  <Pill tone="accent">{year}</Pill>
                  <button className="btn ghost sm" onClick={() => setYear((y) => y + 1)}>{year + 1} →</button>
                </div>
              </div>
              <YearHeatmap year={year} habits={activeHabits} logs={data.ros_habit_logs} summaryFn={dailyHabitSummary} />
            </div>

            <div className="grid g3">
              <div className="card tight"><div className="muted small">Pececitos totales</div><div className="kpi">{totalFish}</div></div>
              <div className="card tight"><div className="muted small">Mejor racha actual</div><div className="kpi">{bestStreak} d</div></div>
              <div className="card tight"><div className="muted small">Etapa del reto</div><div className="kpi">{challenge.stage}</div></div>
            </div>

            <section className="card col" style={{ gap: 8 }}>
              <h2>Detalle por hábito</h2>
              {activeHabits.length ? activeHabits.map((h) => {
                const st = habitStreaks(h, data.ros_habit_logs, td)
                const isW = isWeeklyHabit(h)
                return (
                  <div key={h.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                    <div>
                      <b>{h.name}</b>
                      <div className="small muted">{isW ? `Meta: ${h.weekly_target}×/semana` : 'Diario'} · {roomLabel(h.room ?? 'estudio', state)}</div>
                    </div>
                    <div className="row nw" style={{ gap: 8 }}>
                      <Pill tone={st.current > 0 ? 'good' : ''}>Actual: {st.current}{isW ? ' sem' : ' d'}</Pill>
                      <Pill>Mejor: {st.best}{isW ? ' sem' : ' d'}</Pill>
                    </div>
                  </div>
                )
              }) : <Empty title="Sin hábitos todavía" text="Cuando agregues tus hábitos verás aquí tus rachas." />}
            </section>
          </div>
        )}

        {tab === 'armario' && (
          <div className="col">
            <div className="studio-banner">
              <LuciusCat mood={mood} accessory={state.accessory} size={136} onPet={onPet} />
              <div className="col grow" style={{ gap: 6 }}>
                <div className="row between">
                  <h2>Tienda y Armario</h2>
                  <Pill tone="accent">{availableFish} pececitos disponibles</Pill>
                </div>
                <p className="small muted">Gana pececitos al cumplir tus hábitos diarios (+1) y semanales (+3). Prueba accesorios, cambia el estilo de la casa o dale un snack a Lucius.</p>
                <div className="row" style={{ gap: 6, marginTop: 4 }}>
                  <span className="small muted">Tono de diálogo:</span>
                  {(['chileno', 'tierno', 'motivador'] as LuciusTone[]).map((t) => (
                    <button key={t} type="button" className={'chip' + (state.tone === t ? ' on' : '')} onClick={() => patchState({ tone: t })}>
                      {t === 'chileno' ? 'Chileno' : t === 'tierno' ? 'Tierno' : 'Motivador'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Seg value={shopCat} onChange={(v) => setShopCat(v as typeof shopCat)} label="Categorías de tienda" options={[
              { id: 'head', label: 'Cabeza (6)' },
              { id: 'face', label: 'Rostro y Cuello (6)' },
              { id: 'house', label: 'Casa (4)' },
              { id: 'snacks', label: 'Snacks (3)' },
            ]} />

            {(shopCat === 'head' || shopCat === 'face') && (
              <div className="grid g3">
                {PULITAS_ACCESSORIES.filter((a) => a.category === shopCat).map((acc) => {
                  const owned = state.unlocked.includes(acc.id)
                  const equipped = state.accessory === acc.id
                  const canBuy = availableFish >= acc.cost
                  return (
                    <div key={acc.id} className={'shop-card' + (equipped ? ' equipped' : '')}>
                      <div className="shop-thumb"><AccessoryPreview id={acc.id} size={48} /></div>
                      <b>{acc.name}</b>
                      <span className="tiny muted">{acc.desc}</span>
                      <button
                        type="button"
                        className={'btn sm ' + (equipped ? 'soft' : owned ? 'ghost' : '')}
                        disabled={!owned && !canBuy}
                        onClick={() => buyOrEquipAcc(acc.id, acc.cost)}
                      >
                        {equipped ? 'Equipado (quitar)' : owned ? 'Equipar' : `Desbloquear · ${acc.cost}`}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {shopCat === 'house' && (
              <div className="grid g2">
                {HOUSE_THEMES.map((th) => {
                  const owned = (state.unlockedThemes ?? ['clasica']).includes(th.id)
                  const active = (state.houseTheme ?? 'clasica') === th.id
                  const canBuy = availableFish >= th.cost
                  return (
                    <div key={th.id} className={'shop-card' + (active ? ' equipped' : '')} style={{ alignItems: 'flex-start', textAlign: 'left' }}>
                      <div className="theme-swatch" style={{ background: `linear-gradient(135deg, ${th.roof} 0%, ${th.frame} 55%, ${th.wall} 100%)` }} />
                      <b>{th.name}</b>
                      <span className="small muted">{th.desc}</span>
                      <button
                        type="button"
                        className={'btn sm ' + (active ? 'soft' : owned ? 'ghost' : '')}
                        disabled={!owned && !canBuy}
                        onClick={() => buyOrEquipTheme(th.id, th.cost)}
                      >
                        {active ? 'Tema activo' : owned ? 'Aplicar tema' : `Desbloquear · ${th.cost}`}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {shopCat === 'snacks' && (
              <div className="grid g3">
                {SNACKS.map((sn) => (
                  <div key={sn.id} className="shop-card">
                    <b>{sn.name}</b>
                    <span className="tiny muted">{sn.desc}</span>
                    <button type="button" className="btn sm" disabled={availableFish < sn.cost} onClick={() => giveSnack(sn.cost)}>
                      Dar snack · {sn.cost}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {edit && <HabitForm habit={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
