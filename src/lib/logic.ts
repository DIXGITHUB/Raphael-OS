// Cálculos puros de Raphael OS (sin red ni pantalla), para poder probarlos.
import { addDays, atTime, monthKey, range, weekday, weekStart, ymd , today} from './dates'
import type { Data, Goal, Habit, HabitLog, Money, MoneyKind, Task } from './types'

// ───────── Tareas ─────────
export const taskStart = (t: Task) => t.date ?? ymd(new Date(t.created_at))
/** ¿La tarea toca en esa fecha? (las que no se repiten tocan solo en su fecha) */
export function taskOccursOn(t: Task, date: string): boolean {
  if (t.repeat === 'none') return t.date === date
  if (date < taskStart(t)) return false
  if (t.repeat === 'daily') return true
  if (t.repeat === 'days') return t.repeat_days.includes(weekday(date))
  return weekday(date) === weekday(taskStart(t))
}
export const taskDoneOn = (t: Task, date: string) => (t.repeat === 'none' ? !!t.done_at : t.done_dates.includes(date))
/** Lista de "Hoy": lo de hoy, lo atrasado sin hacer y lo que no tiene fecha. */
export function tasksForToday(tasks: Task[], date: string): Task[] {
  return tasks.filter((t) => {
    if (t.repeat !== 'none') return taskOccursOn(t, date)
    if (t.done_at) return ymd(new Date(t.done_at)) === date
    return !t.date || t.date <= date
  }).sort(byTask)
}
export const byTask = (a: Task, b: Task) => a.sort - b.sort || (a.time ?? '99').localeCompare(b.time ?? '99') || a.created_at.localeCompare(b.created_at)
/** Próxima fecha (después de `from`) en que toca una tarea que se repite. */
export function nextOccurrence(t: Task, from: string): string | null {
  for (let i = 1; i <= 14; i++) { const d = addDays(from, i); if (taskOccursOn(t, d)) return d }
  return null
}

// ───────── Hábitos ─────────
export const isWeeklyHabit = (h: Pick<Habit, 'weekly_target'>) => !!(h.weekly_target && h.weekly_target > 0)
export const habitScheduled = (h: Habit, date: string) =>
  (isWeeklyHabit(h) ? true : h.days.includes(weekday(date))) && date >= ymd(new Date(h.created_at))
export const habitAmount = (logs: HabitLog[], habitId: string, date: string) => logs.find((l) => l.habit_id === habitId && l.date === date)?.amount ?? 0
export const habitGoal = (h: Habit) => (h.goal_type === 'count' ? Math.max(1, h.goal_amount) : 1)
export const habitDone = (h: Habit, amount: number) => amount >= habitGoal(h)
const doneSet = (h: Habit, logs: HabitLog[]) => new Set(logs.filter((l) => l.habit_id === h.id && habitDone(h, l.amount)).map((l) => l.date))

/** Cuántas veces se cumplió un hábito semanal en la semana (lunes–domingo) de `date`. */
export function habitWeekCount(h: Habit, logs: HabitLog[], date: string): number {
  const start = weekStart(date)
  const done = doneSet(h, logs)
  let n = 0
  for (const d of range(start, 7)) if (done.has(d)) n++
  return n
}
export const habitWeekDone = (h: Habit, logs: HabitLog[], date: string) =>
  isWeeklyHabit(h) && habitWeekCount(h, logs, date) >= (h.weekly_target ?? 1)

/** Racha actual y mejor racha. En hábitos diarios cuenta días seguidos; en semanales (ej. 3×/semana) cuenta semanas seguidas. */
export function habitStreaks(h: Habit, logs: HabitLog[], todayYmd: string): { current: number; best: number } {
  const done = doneSet(h, logs)
  const first = [...done].sort()[0]
  if (!first) return { current: 0, best: 0 }
  if (isWeeklyHabit(h)) {
    const target = h.weekly_target ?? 1
    const curWeek = weekStart(todayYmd)
    let best = 0, run = 0
    for (let ws = weekStart(first); ws <= curWeek; ws = addDays(ws, 7)) {
      let c = 0
      for (const d of range(ws, 7)) if (done.has(d)) c++
      if (c >= target) { run++; best = Math.max(best, run) }
      else if (ws !== curWeek) run = 0
    }
    return { current: run, best }
  }
  let best = 0, run = 0
  for (let d = first; d <= todayYmd; d = addDays(d, 1)) {
    if (!h.days.includes(weekday(d))) continue
    if (done.has(d)) { run++; best = Math.max(best, run) } else if (d !== todayYmd) run = 0
  }
  return { current: run, best }
}
/** % de días cumplidos de los que tocaban, en los últimos `n` días (incluye hoy). */
export function habitRate(h: Habit, logs: HabitLog[], todayYmd: string, n: number, endOffset = 0): number | null {
  const done = doneSet(h, logs)
  let due = 0, ok = 0
  for (const d of range(addDays(todayYmd, -(n - 1) - endOffset), n)) {
    if (!habitScheduled(h, d)) continue
    due++; if (done.has(d)) ok++
  }
  return due ? Math.round((ok / due) * 100) : null
}
/** % por semana de las últimas `weeks` semanas (la última es la actual). */
export function habitWeekly(h: Habit, logs: HabitLog[], todayYmd: string, weeks = 8): { week: string; rate: number | null }[] {
  const done = doneSet(h, logs)
  const cur = weekStart(todayYmd)
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(cur, -7 * (weeks - 1 - i))
    let due = 0, ok = 0
    for (const d of range(start, 7)) {
      if (d > todayYmd || !habitScheduled(h, d)) continue
      due++; if (done.has(d)) ok++
    }
    return { week: start, rate: due ? Math.round((ok / due) * 100) : null }
  })
}
export type Trend = 'up' | 'down' | 'flat' | 'new'
/** ¿Mejora o empeora? Compara los últimos 14 días con los 14 anteriores. */
export function habitTrend(h: Habit, logs: HabitLog[], todayYmd: string): { trend: Trend; now: number | null; before: number | null } {
  const now = habitRate(h, logs, todayYmd, 14), before = habitRate(h, logs, todayYmd, 14, 14)
  if (now == null || before == null) return { trend: 'new', now, before }
  const diff = now - before
  return { trend: diff >= 5 ? 'up' : diff <= -5 ? 'down' : 'flat', now, before }
}

// ───────── Metas ─────────
export function goalProgress(g: Goal): number {
  if (g.done_at) return 1
  if (g.measure === 'number') return g.target > 0 ? Math.min(1, Math.max(0, g.current / g.target)) : 0
  if (g.measure === 'steps') return g.steps.length ? g.steps.filter((s) => s.done).length / g.steps.length : 0
  return 0
}

// ───────── Plata ─────────
export type MoneySummary = Record<MoneyKind, number> & { balance: number }
export function moneySummary(moves: Money[], month?: string): MoneySummary {
  const s: MoneySummary = { income: 0, expense: 0, saving: 0, reinvest: 0, balance: 0 }
  for (const m of moves) if (!month || monthKey(m.date) === month) s[m.kind] += Number(m.amount)
  s.balance = s.income - s.expense - s.saving - s.reinvest
  return s
}
export function moneyByCategory(moves: Money[], month: string, kind: MoneyKind): { category: string; total: number }[] {
  const map = new Map<string, number>()
  for (const m of moves) if (m.kind === kind && monthKey(m.date) === month) map.set(m.category || 'Sin categoría', (map.get(m.category || 'Sin categoría') ?? 0) + Number(m.amount))
  return [...map].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total)
}
export function moneyMonths(moves: Money[], upTo: string, n = 6): { month: string; s: MoneySummary }[] {
  const [y, m] = upTo.split('-').map(Number)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (n - 1 - i), 1)
    const k = ymd(d).slice(0, 7)
    return { month: k, s: moneySummary(moves, k) }
  })
}


export interface Reminder { key: string; at: Date; title: string; body: string; section: string }
export function reminderId(key: string): number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return (Math.abs(h) % 2147000000) + 1
}
export function computeReminders(data: Data, now = new Date()): Reminder[] {
  const out: Reminder[] = []
  const lead = (data.settings.lead_minutes ?? 10) * 60000
  const start = now.getTime(), horizon = start + 14 * 86400000
  const push = (key: string, at: Date, title: string, body: string, section: string) => {
    const t = at.getTime()
    if (t > start && t <= horizon) out.push({ key, at, title, body, section })
  }
  const td = today()
  for (const t of data.ros_tasks) {
    if (!t.time) continue
    if (t.repeat === 'none') {
      if (t.done_at || !t.date) continue
      push(`task:${t.id}:${t.date}`, new Date(atTime(t.date, t.time).getTime() - lead), t.title, t.note || 'Tarea pendiente', 'tareas')
    } else {
      for (let i = 0; i < 7; i++) {
        const d = addDays(td, i)
        if (!tasksForToday([t], d).length || taskDoneOn(t, d)) continue
        push(`task:${t.id}:${d}`, new Date(atTime(d, t.time).getTime() - lead), t.title, t.note || 'Tarea pendiente', 'tareas')
      }
    }
  }
  for (const h of data.ros_habits) {
    if (h.archived || !h.time) continue
    for (let i = 0; i < 7; i++) {
      const d = addDays(td, i)
      if (!habitScheduled(h, d)) continue
      const amt = data.ros_habit_logs.find((l) => l.habit_id === h.id && l.date === d)?.amount ?? 0
      if (i === 0 && habitDone(h, amt)) continue
      push(`hab:${h.id}:${d}`, new Date(atTime(d, h.time).getTime() - lead), `${h.emoji} ${h.name}`, 'Lucius te espera para cumplir este hábito', 'lucius')
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime())
}
