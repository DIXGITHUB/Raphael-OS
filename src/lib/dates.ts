// Fechas locales en formato 'YYYY-MM-DD'. La semana parte el lunes (0 = lunes … 6 = domingo).
export const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const today = () => ymd(new Date())
export const addDays = (s: string, n: number) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d) }
export const diffDays = (a: string, b: string) => Math.round((parseYmd(a).getTime() - parseYmd(b).getTime()) / 86400000)
export const weekday = (s: string) => (parseYmd(s).getDay() + 6) % 7
export const weekStart = (s: string) => addDays(s, -weekday(s))
export const monthKey = (s: string) => s.slice(0, 7)
export const atTime = (date: string, time: string) => { const d = parseYmd(date); const [h, m] = time.split(':').map(Number); d.setHours(h || 0, m || 0, 0, 0); return d }
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))

export const DAYS_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const fmtDate = (s: string) => { const d = parseYmd(s); return `${d.getDate()} de ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : ''}` }
export const fmtShort = (s: string) => { const d = parseYmd(s); return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}` }
export const fmtFull = (s: string) => { const d = parseYmd(s); return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}` }
export const fmtLong = (s: string) => `${DAYS[weekday(s)]} ${fmtDate(s)}`
export const fmtMonth = (k: string) => { const [y, m] = k.split('-').map(Number); return `${MONTHS[m - 1]} ${y}` }
export const fmtRel = (s: string) => {
  const n = diffDays(s, today())
  if (n === 0) return 'Hoy'
  if (n === 1) return 'Mañana'
  if (n === -1) return 'Ayer'
  if (n > 1 && n < 7) return DAYS[weekday(s)]
  return fmtDate(s)
}
/** Para <input type="datetime-local"> */
export const toLocalInput = (d: Date) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const fmtDateTime = (iso: string) => { const d = new Date(iso); return `${fmtFull(ymd(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}` }

export const clp = (n: number) => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('es-CL')
export const num = (v: string | number | null | undefined) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0 }
export const dec = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : 0 }
