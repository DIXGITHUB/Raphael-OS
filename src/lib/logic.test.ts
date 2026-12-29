import { describe, expect, it } from 'vitest'
import * as L from './logic'
import type { Habit, HabitLog, Money } from './types'

const habit = (p: Partial<Habit> = {}): Habit => ({
  id: 'h1', user_id: 'u', name: 'Leer', emoji: '📖', color: '#d97706',
  days: [1, 2, 3, 4, 5, 6, 7], time: null, goal_type: 'bool', goal_amount: 1, unit: '',
  archived: false, sort: 0, created_at: '', ...p,
})
const logs = (dates: string[], amount = 1, habit_id = 'h1'): HabitLog[] =>
  dates.map((date, i) => ({ id: `${habit_id}-${i}`, user_id: 'u', habit_id, date, amount }))

describe('hábitos de Lucius', () => {
  it('cuenta racha diaria consecutiva', () => {
    const l = logs(['2026-12-08', '2026-12-09', '2026-12-10'])
    expect(L.habitStreaks(habit(), l, '2026-12-10')).toEqual({ current: 3, best: 3 })
  })
  it('hábito especial semanal (3×/semana)', () => {
    const h = habit({ weekly_target: 3, special: true })
    const l = logs(['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16'])
    expect(L.habitWeekCount(h, l, '2026-12-11')).toBe(3)
    expect(L.habitWeekDone(h, l, '2026-12-11')).toBe(true)
    expect(L.habitWeekCount(h, l, '2026-12-16')).toBe(2)
    expect(L.habitStreaks(h, l, '2026-12-16')).toEqual({ current: 1, best: 1 })
  })
})

describe('plata: resumen del mes', () => {
  it('calcula ingresos, gastos, ahorro y saldo', () => {
    const m: Money[] = [
      { id: '1', user_id: 'u', date: '2026-12-01', kind: 'income', amount: 100000, category: 'Sueldo', note: '', saving_goal_id: null, created_at: '' },
      { id: '2', user_id: 'u', date: '2026-12-02', kind: 'expense', amount: 30000, category: 'Comida', note: '', saving_goal_id: null, created_at: '' },
      { id: '3', user_id: 'u', date: '2026-12-03', kind: 'saving', amount: 20000, category: '', note: '', saving_goal_id: null, created_at: '' },
    ]
    const s = L.moneySummary(m, '2026-12')
    expect(s.balance).toBe(50000)
  })
})
