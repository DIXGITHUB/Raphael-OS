import { useMemo, useState, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { HOME_CARDS, mergeToggles, SECTIONS } from '../lib/defaults'
import { clp, fmtLong, monthKey, today } from '../lib/dates'
import { goalProgress, habitDone, habitScheduled, habitWeekCount, isWeeklyHabit, moneySummary, tasksForToday } from '../lib/logic'
import { challengeProgress, earnedCarrots, mergeLuciusState } from '../lib/lucius'
import { LuciusCat } from '../components/LuciusArt'
import { Bar, Pill } from '../ui'
import { go } from '../App'
import { TaskRow, TaskForm } from './Tareas'
import { HabitCard } from './Lucius'
import type { Task } from '../lib/types'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'
}

export default function Inicio() {
  const { data } = useStore()
  const td = today()
  const [editTask, setEditTask] = useState<Partial<Task> | null>(null)
  const visible = useMemo(() => new Set(mergeToggles(data.settings.sections, SECTIONS, 'inicio').filter((x) => x.on).map((x) => x.id)), [data.settings.sections])
  const cards = useMemo(() => mergeToggles(data.settings.home_cards, HOME_CARDS).filter((x) => x.on), [data.settings.home_cards])

  const tasks = useMemo(() => tasksForToday(data.ros_tasks, td), [data.ros_tasks, td])
  const allActiveHabits = useMemo(() => data.ros_habits.filter((h) => !h.archived), [data.ros_habits])
  const specialHabit = useMemo(() => allActiveHabits.find((h) => isWeeklyHabit(h) || h.special), [allActiveHabits])
  const habits = useMemo(() => allActiveHabits.filter((h) => !isWeeklyHabit(h) && !h.special && habitScheduled(h, td)).sort((a, b) => a.sort - b.sort), [allActiveHabits, td])
  const habitsDone = habits.filter((h) => habitDone(h, data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === td)?.amount ?? 0)).length
  const luciusState = useMemo(() => mergeLuciusState(data.settings.lucius), [data.settings.lucius])
  const fish = Math.max(0, earnedCarrots(allActiveHabits, data.ros_habit_logs) - luciusState.spentCarrots)
  const challenge = useMemo(() => challengeProgress(luciusState.challengeStart, td), [luciusState.challengeStart, td])
  const reading = useMemo(() => data.ros_books.filter((b) => (b.status || (b.finished_at ? 'done' : 'reading')) === 'reading'), [data.ros_books])
  const goals = useMemo(() => data.ros_goals.filter((g) => !g.done_at).slice(0, 3), [data.ros_goals])
  const mon = useMemo(() => moneySummary(data.ros_money, monthKey(td)), [data.ros_money, td])

  const Card = ({ title, to, action, children }: { title: string; to: string; action?: string; children: ReactNode }) => (
    <section className="card">
      <div className="card-h"><h2>{title}</h2><button className="link" onClick={() => go(to)}>{action ?? 'Ver todo'}</button></div>
      {children}
    </section>
  )

  const render: Record<string, () => ReactNode> = {
    lucius: () => visible.has('lucius') && (
      <section key="lucius" className="card inicio-pet-card" style={{ gridColumn: '1 / -1' }}>
        <div className="inicio-pet-hero">
          <LuciusCat mood={habits.length > 0 && habitsDone >= habits.length ? 'happy' : 'idle'} accessory={luciusState.accessory} size={118} onPet={() => go('lucius')} />
          <div className="col grow" style={{ gap: 8, minWidth: 0 }}>
            <div className="row between">
              <div>
                <h2 style={{ fontSize: 19 }}>Lucius · Día {challenge.day}/66</h2>
                <div className="small muted">{challenge.stage} · {fish} pececitos disponibles</div>
              </div>
              <button className="btn sm" onClick={() => go('lucius')}>Abrir casa</button>
            </div>
            <Bar value={habits.length ? habitsDone / habits.length : 0} color="var(--accent)" label="Avance de hoy" />
            <div className="row" style={{ gap: 8 }}>
              <Pill tone={habits.length > 0 && habitsDone >= habits.length ? 'good' : ''}>Hoy: {habitsDone}/{habits.length} hábitos</Pill>
              {specialHabit && (
                <Pill tone="accent">{specialHabit.name}: {habitWeekCount(specialHabit, data.ros_habit_logs, td)}/{specialHabit.weekly_target ?? 3} esta sem.</Pill>
              )}
            </div>
          </div>
        </div>
        {habits.length > 0 ? (
          <div className="grid g2" style={{ gap: 8, marginTop: 12 }}>
            {habits.slice(0, 6).map((h) => <HabitCard key={h.id} h={h} date={td} />)}
          </div>
        ) : (
          <p className="muted small" style={{ marginTop: 10 }}>Aún no tienes hábitos. Entra a Lucius para agregar tus primeros hábitos.</p>
        )}
      </section>
    ),
    lectura: () => visible.has('lectura') && (
      <Card key="lectura" title="Lectura actual" to="lectura" action="Mis libros">
        {reading.length ? reading.slice(0, 3).map((b) => {
          const pct = b.pages > 0 ? Math.min(100, Math.round(((b.current_page || 0) / b.pages) * 100)) : 0
          return (
            <div key={b.id} className="col" style={{ gap: 4, padding: '6px 0' }}>
              <div className="row between">
                <b className="cut">{b.title}</b>
                <span className="small muted nw">{b.pages ? `${b.current_page || 0}/${b.pages} (${pct}%)` : `Pág. ${b.current_page || 0}`}</span>
              </div>
              {b.pages > 0 && <Bar value={(b.current_page || 0) / b.pages} color="var(--accent)" label={b.title} />}
            </div>
          )
        }) : <p className="muted small">Sin libro en lectura. Agrega uno en Lectura para ir anotando páginas.</p>}
      </Card>
    ),
    tareas: () => visible.has('tareas') && (
      <Card key="tareas" title={`Tareas de hoy${tasks.length ? ` (${tasks.length})` : ''}`} to="tareas">
        {tasks.length ? tasks.slice(0, 5).map((t) => <TaskRow key={t.id} t={t} date={td} onEdit={setEditTask} />)
          : <p className="muted small">No tienes tareas pendientes para hoy.</p>}
      </Card>
    ),
    plata: () => visible.has('plata') && (
      <Card key="plata" title="Plata de este mes" to="plata">
        <div className="grid g3">
          <div><div className="muted small">Entró</div><b className="good">{clp(mon.income)}</b></div>
          <div><div className="muted small">Salió</div><b className="bad">{clp(mon.expense)}</b></div>
          <div><div className="muted small">Saldo</div><b>{clp(mon.balance)}</b></div>
        </div>
      </Card>
    ),
    metas: () => visible.has('metas') && (
      <Card key="metas" title="Metas en curso" to="metas">
        {goals.length ? goals.map((g) => {
          const p = goalProgress(g)
          return (
            <div key={g.id} className="col" style={{ gap: 4, padding: '6px 0' }}>
              <div className="row between"><b className="cut">{g.title}</b><span className="small muted">{Math.round(p * 100)}%</span></div>
              <Bar value={p} label={g.title} />
            </div>
          )
        }) : <p className="muted small">Todavía no has anotado metas.</p>}
      </Card>
    ),
  }

  return (
    <>
      <div className="head">
        <div>
          <h1>{greeting()}, {data.settings.name || 'Raphael'}</h1>
          <p className="muted small" style={{ textTransform: 'capitalize' }}>{fmtLong(td)}</p>
        </div>
        <div className="row">
          <Pill tone="accent">{fish} pececitos</Pill>
          <Pill tone={habits.length && habitsDone === habits.length ? 'good' : ''}>{habitsDone}/{habits.length} hábitos</Pill>
        </div>
      </div>
      <div className="grid g2">{cards.map((c) => render[c.id]?.())}</div>
      {editTask && <TaskForm task={editTask} onClose={() => setEditTask(null)} />}
    </>
  )
}
