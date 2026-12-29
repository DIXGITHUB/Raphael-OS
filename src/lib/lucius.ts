import { diffDays, today, weekStart } from './dates'
import { habitDone } from './logic'
import type { Habit, HabitLog, LuciusAccessory, LuciusRoom, LuciusState, LuciusTone } from './types'

export interface RoomMeta {
  id: LuciusRoom
  name: string
  emoji: string
  color: string
  bg: string
  levels: [string, string, string, string, string]
}

export const PULITAS_ROOMS: RoomMeta[] = [
  {
    id: 'gimnasio', name: 'Gimnasio', emoji: '💪', color: '#f59e0b', bg: '#fef3c7',
    levels: ['Colchoneta básica', 'Mancuernas y barra', 'Rack de potencia', 'Muro de trofeos', 'Gimnasio dorado'],
  },
  {
    id: 'pieza', name: 'Pieza', emoji: '🛏️', color: '#4f46e5', bg: '#e0e7ff',
    levels: ['Camita simple', 'Almohadas suaves', 'Alfombra y velador', 'Cuadros y guirnalda', 'Pieza soñada'],
  },
  {
    id: 'cocina', name: 'Cocina y Huerto', emoji: '🐟', color: '#2563eb', bg: '#dbeafe',
    levels: ['Jarro de agua', 'Maceta con brotes', 'Huerto de pececitos', 'Cocina equipada', 'Huerto mágico'],
  },
  {
    id: 'jardin', name: 'Jardín Zen', emoji: '🌿', color: '#7c3aed', bg: '#ede9fe',
    levels: ['Piedra tranquila', 'Plantitas y luz', 'Fuente de agua', 'Árbol florecido', 'Santuario zen'],
  },
  {
    id: 'biblioteca', name: 'Biblioteca', emoji: '📚', color: '#059669', bg: '#d1fae5',
    levels: ['Primer libro', 'Repisa de madera', 'Lámpara cálida', 'Sillón de lectura', 'Gran biblioteca'],
  },
  {
    id: 'estudio', name: 'Estudio', emoji: '💻', color: '#ea580c', bg: '#ffedd5',
    levels: ['Escritorio base', 'Cuaderno y tablero', 'Setup ordenado', 'Pizarra de ideas', 'Cuartel maestro'],
  },
]

export const ROOM_MAP = Object.fromEntries(PULITAS_ROOMS.map((r) => [r.id, r])) as Record<LuciusRoom, RoomMeta>

export interface AccessoryMeta {
  id: LuciusAccessory
  name: string
  emoji: string
  cost: number
  desc: string
}

export const PULITAS_ACCESSORIES: AccessoryMeta[] = [
  { id: 'none', name: 'Natural', emoji: '🐱', cost: 0, desc: 'Lucius al natural, como en sus fotos' },
  { id: 'mago', name: 'Sombrero de Mago', emoji: '🎩', cost: 8, desc: 'Inspirado en su foto mágica con sombrero de copa' },
  { id: 'lentes', name: 'Lentes de Lectura', emoji: '👓', cost: 5, desc: 'Para leer y anotar ideas de psicología' },
  { id: 'banda', name: 'Banda Deportiva', emoji: '💪', cost: 6, desc: 'Modo entrenamiento potente' },
  { id: 'bufanda', name: 'Bufanda Canela', emoji: '🧣', cost: 7, desc: 'Abrigo calentito para las noches' },
  { id: 'corona', name: 'Corona de Flores', emoji: '🌸', cost: 10, desc: 'Flores de colores para días épicos' },
]

export const SNACK_COST = 2

export function mergeLuciusState(raw?: Partial<LuciusState> | null): LuciusState {
  return {
    tone: raw?.tone ?? 'chileno',
    accessory: raw?.accessory ?? 'none',
    unlocked: Array.from(new Set<LuciusAccessory>(['none', ...(raw?.unlocked ?? [])])),
    spentCarrots: Number(raw?.spentCarrots) || 0,
    snacksGiven: Number(raw?.snacksGiven) || 0,
    hardDays: Array.isArray(raw?.hardDays) ? raw.hardDays : [],
    muted: Boolean(raw?.muted),
    roomNames: raw?.roomNames ?? {},
    dedications: Array.isArray(raw?.dedications) ? raw.dedications : [],
    challengeStart: raw?.challengeStart || today(),
  }
}

export function roomLabel(id: LuciusRoom, state: LuciusState): string {
  return state.roomNames[id]?.trim() || ROOM_MAP[id]?.name || 'Estudio'
}

export function earnedCarrots(habits: Habit[], logs: HabitLog[]): number {
  const byId = new Map(habits.map((h) => [h.id, h]))
  let total = 0
  for (const l of logs) {
    const h = byId.get(l.habit_id)
    if (!h) continue
    if (habitDone(h, l.amount)) total += h.special ? 3 : 1
  }
  return total
}

export function availableCarrots(habits: Habit[], logs: HabitLog[], state: LuciusState): number {
  return Math.max(0, earnedCarrots(habits, logs) - state.spentCarrots)
}

export function roomChecks(roomId: LuciusRoom, habits: Habit[], logs: HabitLog[]): number {
  const ids = new Set(habits.filter((h) => (h.room ?? 'estudio') === roomId).map((h) => h.id))
  const byId = new Map(habits.map((h) => [h.id, h]))
  let n = 0
  for (const l of logs) {
    if (!ids.has(l.habit_id)) continue
    const h = byId.get(l.habit_id)
    if (h && habitDone(h, l.amount)) n += h.special ? 2 : 1
  }
  return n
}

export function roomLevel(roomId: LuciusRoom, habits: Habit[], logs: HabitLog[]): { level: 1 | 2 | 3 | 4 | 5; checks: number; nextAt: number | null } {
  const checks = roomChecks(roomId, habits, logs)
  if (checks >= 35) return { level: 5, checks, nextAt: null }
  if (checks >= 18) return { level: 4, checks, nextAt: 35 }
  if (checks >= 8) return { level: 3, checks, nextAt: 18 }
  if (checks >= 3) return { level: 2, checks, nextAt: 8 }
  return { level: 1, checks, nextAt: 3 }
}

export function challengeProgress(state: LuciusState, todayYmd: string): { day: number; pct: number; stage: string; emoji: string } {
  const raw = diffDays(todayYmd, state.challengeStart) + 1
  const day = Math.max(1, Math.min(66, raw))
  const pct = Math.round((day / 66) * 100)
  if (day <= 14) return { day, pct, stage: 'Semilla', emoji: '🌱' }
  if (day <= 33) return { day, pct, stage: 'Raíz', emoji: '🌿' }
  if (day <= 55) return { day, pct, stage: 'Hábito', emoji: '🌳' }
  return { day, pct, stage: 'Consolidado', emoji: '👑' }
}

export function hardDayUsedThisWeek(state: LuciusState, todayYmd: string): string | null {
  const ws = weekStart(todayYmd)
  return state.hardDays.find((d) => d >= ws && d <= todayYmd) ?? null
}

export type SkyPhase = 'dawn' | 'day' | 'sunset' | 'night'
export function skyPhase(hour: number): SkyPhase {
  if (hour >= 6 && hour < 9) return 'dawn'
  if (hour >= 9 && hour < 18) return 'day'
  if (hour >= 18 && hour < 21) return 'sunset'
  return 'night'
}

export type BunnyMood = 'idle' | 'happy' | 'sad' | 'sleeping' | 'eating' | 'petting'

export function pickDialogue(
  tone: LuciusTone,
  kind: 'greeting' | 'done' | 'special' | 'all_done' | 'pet' | 'eat' | 'room' | 'sad' | 'hard_day',
  extra?: string,
): string {
  const hour = new Date().getHours()
  const greetByTone: Record<LuciusTone, string[]> = {
    chileno: hour < 12
      ? ['¡Wena! Ya estiré las orejas, ¿con cuál partimos hoy?', '¡Buenos días! A darle con todo este 2027 🐱']
      : hour < 20
        ? ['¿Cómo va el día? Yo aquí cuidando la casita.', '¡Hola! Un hábito más y esta casa sube de nivel.']
        : ['Buena noche, ¿cerramos los últimos hábitos antes de dormir?', 'Ya está oscureciendo… hagamos un último empujón suave.'],
    tierno: hour < 12
      ? ['¡Buenos días! Qué lindo verte, ¿con qué hábito partimos?', 'Ya desperté con las orejas listas para acompañarte 💛']
      : hour < 20
        ? ['¡Hola! Aquí te espero cuidando nuestra casita.', 'Cada pasito que das hoy me hace muy feliz.']
        : ['Buenas noches… si te falta poquito, te acompaño a cerrarlo.', 'Qué tranquilidad de noche. Descansa bien cuando termines 🌙'],
    motivador: hour < 12
      ? ['¡Arriba! Hoy se construye tu mejor versión.', 'Día nuevo, energía nueva. Vamos por esos hábitos.']
      : hour < 20
        ? ['Sigue firme: la constancia gana siempre.', 'Cada marca suma a tus 66 días. ¡Dale!']
        : ['Cierra el día fuerte. No dejes para mañana lo que toma 5 minutos.', 'Última recta del día, ¡tú puedes!'],
  }

  const map: Record<Exclude<typeof kind, 'greeting'>, Record<LuciusTone, string[]>> = {
    done: {
      chileno: ['¡Esooo! Saltito alegre por ese hábito ✨', '¡Buena! Así se arma la casa paso a paso.', '¡Crack! +1 pececito dorada pa’ la colección 🐟'],
      tierno: ['¡Bravo! Me encantó verte cumplir eso 💛', '¡Yay! Mira cómo brilla la casita cuando avanzas.', '¡Súper bien! Estoy muy orgulloso de ti 🐱'],
      motivador: ['¡Hecho! Uno menos, seguimos sumando.', 'Disciplina pura. +1 pececito ganada 🐟', '¡Excelente! Tu casa y tu racha suben de nivel.'],
    },
    special: {
      chileno: ['¡PUM! Entrenamiento listo 💪 ¡+3 pececitos doradas y el gimnasio ardiendo!', '¡Máquina total! Ese hábito estrella vale oro 🔥'],
      tierno: ['¡Qué tremendo entrenamiento! 💪 Te ganaste 3 pececitos doradas ✨', '¡Waaau! El gimnasio de la casita está brillando de orgullo 💛'],
      motivador: ['¡POTENTE! 💪 Hábito estrella cumplido: +3 pececitos y gimnasio arriba.', '¡Así se entrena! 3× por semana te vuelve imparable 🔥'],
    },
    all_done: {
      chileno: ['¡DÍA COMPLETO! 🎉 Te pasaste, hoy la rompiste toda.', '¡100% listo! Mereces descanso de campeón 🏆'],
      tierno: ['¡Completaste todos tus hábitos de hoy! 🎉 Qué alegría más grande 💛', '¡Lo lograste todo hoy! La casita está de fiesta ✨'],
      motivador: ['¡100% CUMPLIDO! 🏆 Día perfecto hacia los 66 días.', 'Impecable. Todos los hábitos del día adentro 🔥'],
    },
    pet: {
      chileno: ['Jeje, ahí justo detrás de las orejas… 💛', '¡Más cariño! Te quiero harto, gracias por acordarte de mí 🐱', '¡Binky instantáneo! Me haces muy feliz ✨'],
      tierno: ['Mmm qué rico cariñito… siempre estoy contigo 💛', 'Cierro los ojitos de pura felicidad 🐱✨', 'Gracias por quererme tanto. Vamos juntos en esto.'],
      motivador: ['¡Recarga de energía lista! Ahora a darle con todo ⚡', 'Un cariño rápido y seguimos construyendo 🐱💪'],
    },
    eat: {
      chileno: ['¡Ñam ñam! Qué rica esa pececito dorada 🐟✨', '¡Manjar de reyes! Quedé con las mejillas llenas 🐱'],
      tierno: ['¡Mmm qué rica pececito! Gracias por cuidarme 🐟💛', '¡Ñam ñam! La mejor merienda del mundo ✨'],
      motivador: ['¡Combustible cargado! 🐟 Listo para seguir avanzando.', '¡Zanahoria adentro, energía al 100%! ⚡'],
    },
    room: {
      chileno: [`¡Mira ${extra || 'este cuarto'}! Cada vez queda más bacán.`, `Salté a ${extra || 'este cuarto'} para ver cómo va creciendo ✨`],
      tierno: [`Me encanta pasar tiempo en ${extra || 'este cuarto'} 💛`, `¡Mira cuánto ha crecido ${extra || 'este cuarto'} contigo!`],
      motivador: [`${extra || 'Este cuarto'} refleja tu constancia. ¡A subirlo de nivel!`, `Enfoque total en ${extra || 'este cuarto'}.`],
    },
    sad: {
      chileno: ['Te extrañé un poquito hoy, pero cero atado: partamos con uno cortito 💛', 'Orejas abajo un rato… pero si marcas uno ahora salto al tiro 🐱'],
      tierno: ['Te extrañé mucho, pero qué feliz me pone verte de vuelta 💛 Vamos paso a paso.', 'Sin culpa ni apuros: un hábito pequeño ya ilumina toda la casa.'],
      motivador: ['Un día lento no borra tu camino. Haz uno solo ahora y retoma el ritmo.', 'Vuelve con el hábito más fácil hoy y reactiva la racha 💪'],
    },
    hard_day: {
      chileno: ['Modo Día Difícil activado 🛡️ Hoy vale la versión mini, sin culpa.', 'Todos tenemos días pesados. Haz lo mínimo y cuidamos tu racha 💛'],
      tierno: ['Escudo de empatía activo 🛡️ Hoy te cuidas y haces solo una versión chiquita 💛', 'Estoy contigo en los días difíciles. Tu racha está protegida.'],
      motivador: ['Escudo semanal activo 🛡️ Mantén el hábito vivo en versión mini y mañana vuelves con todo.'],
    },
  }

  const pool = kind === 'greeting' ? greetByTone[tone] : map[kind][tone]
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Sonidos suaves generados con Web Audio API (sin archivos externos). */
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
      gain.gain.exponentialRampToValueAtTime(0.07, now + delay + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + dur + 0.02)
    }
  } catch { /* audio bloqueado por el navegador */ }
}
