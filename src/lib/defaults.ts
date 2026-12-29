import type { MoneyKind, Settings, Toggle } from './types'

export const SECTIONS: { id: string; label: string; icon: string }[] = [
  { id: 'inicio', label: 'Inicio', icon: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { id: 'lucius', label: 'Lucius', icon: 'M5 10 4 4l5 3h6l5-3-1 6a7 7 0 0 1-14 0Zm4 1h.01M15 11h.01M10 14q2 1.5 4 0' },
  { id: 'plata', label: 'Plata', icon: 'M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 1.5 2.6 4.5 3.5 4.5 1.8 4.5 3.5-2 3-4.5 3-4.5-1.3-4.5-3' },
  { id: 'tareas', label: 'Tareas', icon: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10' },
  { id: 'lectura', label: 'Lectura', icon: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4M8 7h7M8 11h5' },
  { id: 'notas', label: 'Notas', icon: 'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h6' },
  { id: 'metas', label: 'Metas', icon: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zM12 12h.01' },
]
export const SETTINGS_ICON = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.5 7.5 0 0 0 0-2l2-1.5-2-3.5-2.4 1a7.5 7.5 0 0 0-1.7-1L15 3.5h-4L10.7 6a7.5 7.5 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7.5 7.5 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7.5 7.5 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7.5 7.5 0 0 0 1.7-1l2.4 1 2-3.5z'
export const sectionLabel = (id: string) => SECTIONS.find((s) => s.id === id)?.label ?? (id === 'ajustes' ? 'Ajustes' : id)

export const HOME_CARDS: { id: string; label: string }[] = [
  { id: 'lucius', label: 'Lucius de hoy' },
  { id: 'lectura', label: 'Lectura actual' },
  { id: 'tareas', label: 'Tareas de hoy' },
  { id: 'plata', label: 'Plata del mes' },
  { id: 'metas', label: 'Avance de metas' },
]
export const homeCardLabel = (id: string) => HOME_CARDS.find((c) => c.id === id)?.label ?? id

/** Une lo guardado con la lista completa: respeta orden y apagados, y agrega lo nuevo al final. */
export const mergeToggles = (saved: Toggle[] | null | undefined, all: { id: string }[], fixedFirst?: string): Toggle[] => {
  const ids = new Set(all.map((a) => a.id))
  const out = (saved ?? []).filter((t) => ids.has(t.id))
  for (const a of all) if (!out.some((t) => t.id === a.id)) out.push({ id: a.id, on: true })
  if (fixedFirst) { const i = out.findIndex((t) => t.id === fixedFirst); if (i >= 0) out[i] = { id: fixedFirst, on: true } }
  return out
}

export const ACCENTS = ['#4f46e5', '#2563eb', '#0891b2', '#059669', '#d97706', '#dc2626', '#db2777', '#7c3aed', '#111827']
export const HABIT_COLORS = ['#4f46e5', '#2563eb', '#0891b2', '#059669', '#65a30d', '#d97706', '#ea580c', '#dc2626', '#db2777', '#7c3aed']
export const HABIT_EMOJIS = ['✅', '💧', '📖', '🏋️', '🏃', '🧘', '🛏️', '🥗', '🦷', '🧠', '💻', '🎯', '🚿', '☀️', '🌙', '💊', '📵', '✍️', '🧹', '💰']

export const MONEY_KINDS: { id: MoneyKind; label: string; plural: string; tone: string }[] = [
  { id: 'income', label: 'Ingreso', plural: 'Entró', tone: 'good' },
  { id: 'expense', label: 'Gasto', plural: 'Salió', tone: 'bad' },
  { id: 'saving', label: 'Ahorro', plural: 'Ahorrado', tone: 'accent' },
  { id: 'reinvest', label: 'Reinversión en el negocio', plural: 'Reinvertido', tone: 'warn' },
]
export const DEFAULT_CATEGORIES: Record<MoneyKind, string[]> = {
  income: ['Negocio', 'Mesada', 'Regalo', 'Otro'],
  expense: ['Comida', 'Transporte', 'Ropa', 'Gimnasio', 'Entretención', 'Otro'],
  saving: ['Ahorro general'],
  reinvest: ['Publicidad', 'Productos', 'Herramientas', 'Otro'],
}
export const categoriesOf = (s: Settings, k: MoneyKind) => s.money_categories?.[k] ?? DEFAULT_CATEGORIES[k]

export const emptySettings = (uid: string): Settings => ({
  user_id: uid, name: 'Raphael', avatar: null, accent: '#4f46e5', sections: [], home_cards: [], lead_minutes: 10, rest_seconds: 120,
  photo_start: '2026-12-13', photo_time: '17:00', vlog_time: '17:00', money_categories: {},
})


/** Pauta de alimentación (23-10-2026). Días: 0 = lunes … 6 = domingo. Porciones con ½ vienen destacadas en la pauta. */
const ALL = [0, 1, 2, 3, 4, 5, 6]
export const MEALS: { id: string; name: string; time: string; days: number[]; portions: (day: number) => string }[] = [
  { id: 'desayuno', name: 'Desayuno', time: '07:00', days: [0, 1, 2, 3, 4], portions: () => '1 LMG' },
  { id: 'colacion1', name: 'Colación 1', time: '09:30', days: ALL, portions: () => '1 CER · 3 CBG · 1 ARL · 1 LMG' },
  { id: 'colacion2', name: 'Colación 2', time: '11:30', days: ALL, portions: (d) => (d >= 5 ? '1 FRT · 1 LMG' : '1 FRT') },
  { id: 'almuerzo', name: 'Almuerzo', time: '14:00', days: ALL, portions: () => '1 CER · 4 CBG · 1 VG · 1 VLC · 1 AC' },
  { id: 'colacion3', name: 'Colación 3', time: '18:00', days: ALL, portions: () => '½ CER · 1 FRT · 1 LMG' },
  { id: 'cena', name: 'Cena', time: '21:00', days: ALL, portions: () => '1 CER · 4 CBG · 1 VG · 1 VLC · 1 AC' },
]
