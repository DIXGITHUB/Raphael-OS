import type { Habit, HabitLog, LuciusAccessory, LuciusHouseTheme, LuciusRoom, LuciusState, LuciusTone } from './types'
import { addDays, diffDays, today, weekStart } from './dates'
import { habitDone, habitScheduled, isWeeklyHabit } from './logic'

export interface RoomMeta {
  id: LuciusRoom
  name: string
  color: string
  accent: string
  desc: string
}

export const PULITAS_ROOMS: RoomMeta[] = [
  { id: 'gimnasio', name: 'Gimnasio', color: '#fef2f2', accent: '#dc2626', desc: 'Entrenamiento y energía' },
  { id: 'pieza', name: 'Pieza', color: '#f8fafc', accent: '#475569', desc: 'Orden y cuidado diario' },
  { id: 'cocina', name: 'Cocina', color: '#f0fdf4', accent: '#16a34a', desc: 'Hidratación y salud' },
  { id: 'jardin', name: 'Jardín', color: '#ecfdf5', accent: '#059669', desc: 'Calma, aire y enfoque' },
  { id: 'biblioteca', name: 'Biblioteca', color: '#fffbeb', accent: '#d97706', desc: 'Lectura y libros' },
  { id: 'estudio', name: 'Estudio', color: '#eff6ff', accent: '#2563eb', desc: 'Proyectos y concentración' },
]

export type ShopCategory = 'head' | 'face'

export interface AccessoryMeta {
  id: LuciusAccessory
  name: string
  category: ShopCategory
  cost: number
  desc: string
}

export const PULITAS_ACCESSORIES: AccessoryMeta[] = [
  { id: 'mago', name: 'Sombrero Mago', category: 'head', cost: 12, desc: 'Sombrero de copa clásico con cinta dorada' },
  { id: 'gorra', name: 'Gorra Urbana', category: 'head', cost: 10, desc: 'Visera deportiva para el día a día' },
  { id: 'boina', name: 'Boina Artista', category: 'head', cost: 14, desc: 'Estilo cálido de estudio creativo' },
  { id: 'audifonos', name: 'Audífonos Pro', category: 'head', cost: 22, desc: 'Modo concentración profunda' },
  { id: 'corona', name: 'Corona Dorada', category: 'head', cost: 35, desc: 'Para rachas largas y disciplina real' },
  { id: 'estrellas', name: 'Aura Estelar', category: 'head', cost: 28, desc: 'Destellos flotantes alrededor de Lucius' },
  { id: 'lentes', name: 'Lentes de Lectura', category: 'face', cost: 8, desc: 'Marco redondo para sesiones de lectura' },
  { id: 'lentes_sol', name: 'Lentes de Sol', category: 'face', cost: 16, desc: 'Actitud tranquila en días intensos' },
  { id: 'banda', name: 'Banda Gym', category: 'face', cost: 10, desc: 'Lista para los días de entrenamiento' },
  { id: 'bufanda', name: 'Bufanda Tejida', category: 'face', cost: 12, desc: 'Abrigada y suave para tardes largas' },
  { id: 'humita', name: 'Humita Elegante', category: 'face', cost: 18, desc: 'Toque formal para Lucius' },
  { id: 'capa', name: 'Capa de Héroe', category: 'face', cost: 30, desc: 'Solo para días de máximo cumplimiento' },
]

export interface HouseThemeMeta {
  id: LuciusHouseTheme
  name: string
  cost: number
  desc: string
  frame: string
  wall: string
  roof: string
  accent: string
}

export const HOUSE_THEMES: HouseThemeMeta[] = [
  { id: 'clasica', name: 'Casa Clásica', cost: 0, desc: 'Madera cálida y tonos crema', frame: '#78350f', wall: '#fffaf3', roof: '#9a3412', accent: '#d97706' },
  { id: 'nordica', name: 'Cabaña Nórdica', cost: 20, desc: 'Pino claro, luz suave y minimalismo', frame: '#475569', wall: '#f8fafc', roof: '#334155', accent: '#0ea5e9' },
  { id: 'japon', name: 'Jardín Japonés', cost: 26, desc: 'Cedro oscuro, papel shoji y calma', frame: '#57534e', wall: '#fafaf9', roof: '#7f1d1d', accent: '#059669' },
  { id: 'loft', name: 'Loft Moderno', cost: 32, desc: 'Acero oscuro, vidrio y luz cálida', frame: '#1e293b', wall: '#f1f5f9', roof: '#0f172a', accent: '#6366f1' },
]

export interface SnackMeta {
  id: string
  name: string
  cost: number
  desc: string
}

export const SNACKS: SnackMeta[] = [
  { id: 'salmon', name: 'Salmón Fresco', cost: 2, desc: 'El snack favorito de Lucius' },
  { id: 'atun', name: 'Bocado de Atún', cost: 4, desc: 'Premio especial por tu constancia' },
  { id: 'banquete', name: 'Festín Gourmet', cost: 6, desc: 'Cena completa para un gran día' },
]

export function defaultLuciusState(now = today()): LuciusState {
  return {
    tone: 'chileno',
    accessory: 'none',
    unlocked: ['none'],
    houseTheme: 'clasica',
    unlockedThemes: ['clasica'],
    spentCarrots: 0,
    snacksGiven: 0,
    hardDays: [],
    muted: false,
    roomNames: {},
    dedications: [],
    challengeStart: now,
  }
}

export function mergeLuciusState(raw?: Partial<LuciusState> | null): LuciusState {
  const base = defaultLuciusState()
  if (!raw) return base
  return {
    ...base,
    ...raw,
    unlocked: Array.from(new Set(['none', ...(raw.unlocked ?? [])])) as LuciusAccessory[],
    unlockedThemes: Array.from(new Set(['clasica', ...(raw.unlockedThemes ?? [])])) as LuciusHouseTheme[],
    houseTheme: raw.houseTheme ?? 'clasica',
    hardDays: raw.hardDays ?? [],
    roomNames: raw.roomNames ?? {},
    dedications: [],
  }
}

export function roomLabel(room: LuciusRoom, state: LuciusState): string {
  return state.roomNames[room]?.trim() || PULITAS_ROOMS.find((r) => r.id === room)?.name || room
}

export function earnedCarrots(habits: Habit[], logs: HabitLog[]): number {
  const byId = new Map(habits.map((h) => [h.id, h]))
  let total = 0
  for (const l of logs) {
    const h = byId.get(l.habit_id)
    if (!h) continue
    if (habitDone(h, l.amount)) total += h.special || isWeeklyHabit(h) ? 3 : 1
  }
  return total
}

export function roomLevel(room: LuciusRoom, habits: Habit[], logs: HabitLog[]): { level: number; completions: number; nextAt: number } {
  const ids = new Set(habits.filter((h) => (h.room ?? 'estudio') === room && !h.archived).map((h) => h.id))
  const byId = new Map(habits.map((h) => [h.id, h]))
  let completions = 0
  for (const l of logs) {
    if (!ids.has(l.habit_id)) continue
    const h = byId.get(l.habit_id)
    if (h && habitDone(h, l.amount)) completions += h.special || isWeeklyHabit(h) ? 2 : 1
  }
  const thresholds = [0, 3, 10, 22, 40, 66]
  let level = 0
  for (let i = 1; i < thresholds.length; i++) {
    if (completions >= thresholds[i]) level = i
  }
  const nextAt = thresholds[Math.min(level + 1, thresholds.length - 1)]
  return { level, completions, nextAt }
}

export function challengeProgress(startDate: string, now = today()): { day: number; pct: number; stage: string } {
  const diff = Math.max(0, diffDays(startDate, now))
  const day = Math.min(66, diff + 1)
  const pct = Math.round((day / 66) * 100)
  const stage = day <= 14 ? 'Semilla' : day <= 35 ? 'Raíz' : day <= 55 ? 'Hábito' : 'Consolidado'
  return { day, pct, stage }
}

export function hardDayUsedThisWeek(state: LuciusState, date = today()): boolean {
  const ws = weekStart(date)
  const we = addDays(ws, 6)
  return state.hardDays.some((d) => d >= ws && d <= we)
}

export function isHardDay(state: LuciusState, date = today()): boolean {
  return state.hardDays.includes(date)
}

export type SkyPhase = 'dawn' | 'day' | 'sunset' | 'night'
export function skyPhase(hour = new Date().getHours()): SkyPhase {
  if (hour >= 6 && hour < 9) return 'dawn'
  if (hour >= 9 && hour < 18) return 'day'
  if (hour >= 18 && hour < 21) return 'sunset'
  return 'night'
}

export type BunnyMood = 'idle' | 'happy' | 'sleeping' | 'eating' | 'petting'

export function luciusDialogue(opts: {
  tone: LuciusTone
  doneCount: number
  totalCount: number
  streak: number
  hour?: number
  hardDay?: boolean
  justCompleted?: string | null
  justPetted?: boolean
  justAte?: boolean
}): string {
  const { tone, doneCount, totalCount, streak, hour = new Date().getHours(), hardDay, justCompleted, justPetted, justAte } = opts
  if (justAte) {
    return tone === 'chileno' ? '¡Miau, qué rico! Con esto quedé con toda la energía.' : tone === 'motivador' ? 'Recargado al 100%. Vamos por el siguiente objetivo.' : '¡Prrr, qué rico estuvo eso!'
  }
  if (justPetted) {
    return tone === 'chileno' ? '¡Prrr! Buen cariño, ahora vamos a romperla hoy.' : tone === 'motivador' ? 'Energía arriba. Sigamos avanzando.' : '¡Prrr! Me encantan los cariñitos.'
  }
  if (justCompleted) {
    return tone === 'chileno'
      ? `¡Buena! "${justCompleted}" listo. Así se sube de nivel.`
      : tone === 'motivador'
        ? `"${justCompleted}" completado. Excelente constancia.`
        : `¡Súper! "${justCompleted}" listo, ¡miau!`
  }
  if (hardDay) {
    return tone === 'chileno'
      ? 'Hoy es Día Difícil: cumple lo básico y cuidamos la racha.'
      : tone === 'motivador'
        ? 'Modo Día Difícil activo. Mantén el hábito vivo.'
        : 'Hoy vamos con calma, con un pasito ya suma.'
  }
  if (totalCount === 0) {
    return tone === 'chileno'
      ? '¡Hola! Agrega tus primeros hábitos abajo para partir tu casa conmigo.'
      : tone === 'motivador'
        ? 'Crea tu primer hábito para comenzar el reto de 66 días.'
        : '¡Miau! Crea tu primer hábito y empecemos a armar la casa.'
  }
  if (doneCount >= totalCount) {
    return tone === 'chileno'
      ? `¡Día completo! ${streak > 1 ? `Llevas ${streak} días seguidos.` : 'Tremendo día hoy.'}`
      : tone === 'motivador'
        ? `100% cumplido hoy.${streak > 1 ? ` Racha: ${streak} días.` : ''}`
        : '¡Todo listo por hoy! Hora de relajarse juntos.'
  }
  if (hour >= 22 || hour < 6) {
    return tone === 'chileno' ? 'Ya es tarde, cierra lo que falte y a dormir.' : tone === 'motivador' ? 'Cierra el día en orden y recarga para mañana.' : 'Hora de siesta nocturna. Mañana seguimos.'
  }
  if (doneCount === 0) {
    return tone === 'chileno' ? '¡Partamos! Marca el primer hábito y agarramos vuelo.' : tone === 'motivador' ? 'El primer check activa el impulso del día.' : '¡Miau! ¿Con cuál hábito partimos hoy?'
  }
  const left = Math.max(0, totalCount - doneCount)
  return tone === 'chileno'
    ? `Vas ${doneCount} de ${totalCount}. Queda${left === 1 ? '' : 'n'} ${left} para cerrar el día.`
    : tone === 'motivador'
      ? `Progreso: ${doneCount}/${totalCount}. Mantén el ritmo.`
      : `Llevas ${doneCount} de ${totalCount}, ¡vas genial!`
}

export function dailyHabitSummary(habits: Habit[], logs: HabitLog[], date: string): { done: number; total: number; ratio: number } {
  const daily = habits.filter((h) => !h.archived && !isWeeklyHabit(h) && habitScheduled(h, date))
  const weekly = habits.filter((h) => !h.archived && isWeeklyHabit(h))
  const logMap = new Map<string, number>()
  for (const l of logs) if (l.date === date) logMap.set(l.habit_id, l.amount)
  let done = 0
  for (const h of daily) if (habitDone(h, logMap.get(h.id) ?? 0)) done++
  let bonus = 0
  for (const h of weekly) if (habitDone(h, logMap.get(h.id) ?? 0)) bonus++
  const total = daily.length
  const ratio = total > 0 ? Math.min(1, (done + bonus * 0.5) / total) : bonus > 0 ? 1 : 0
  return { done: done + bonus, total: total + (bonus > 0 ? bonus : 0), ratio }
}

let audioCtx: AudioContext | null = null
export function playCozySound(kind: 'pop' | 'binky' | 'special' | 'pet' | 'eat', muted: boolean) {
  if (muted) return
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    audioCtx = audioCtx ?? new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    const now = audioCtx.currentTime
    const notes: Record<typeof kind, [number, number, number][]> = {
      pop: [[523.25, 0, 0.08], [659.25, 0.06, 0.1]],
      binky: [[523.25, 0, 0.08], [659.25, 0.07, 0.09], [783.99, 0.14, 0.14]],
      special: [[440, 0, 0.09], [554.37, 0.08, 0.09], [659.25, 0.16, 0.1], [880, 0.24, 0.2]],
      pet: [[587.33, 0, 0.08], [739.99, 0.08, 0.12]],
      eat: [[420, 0, 0.06], [490, 0.08, 0.06], [560, 0.16, 0.09]],
    }
    for (const [freq, delay, dur] of notes[kind]) {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + delay)
      gain.gain.setValueAtTime(0.001, now + delay)
      gain.gain.exponentialRampToValueAtTime(0.08, now + delay + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + dur + 0.02)
    }
  } catch { /* audio blocked */ }
}
