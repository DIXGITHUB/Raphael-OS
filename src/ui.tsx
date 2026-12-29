import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addDays, DAYS_SHORT, fmtFull, range, weekStart } from './lib/dates'

export const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
export const IC = {
  plus: 'M12 5v14M5 12h14', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  help: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01',
  grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01', play: 'M7 4v16l13-8z', bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  focus: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', more: 'M5 12h.01M12 12h.01M19 12h.01', search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-h">
          <h2>{title}</h2>
          <button className="btn ghost icon" onClick={onClose} aria-label="Cerrar"><Icon d={IC.x} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

interface ConfirmOpts { title: string; text?: string; ok?: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(() => Promise.resolve(false))
export const useConfirm = () => useContext(ConfirmCtx)
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null)
  const resolver = useRef<(v: boolean) => void>(() => {})
  const confirm = useCallback((o: ConfirmOpts) => { setOpts(o); return new Promise<boolean>((res) => { resolver.current = res }) }, [])
  const close = (v: boolean) => { setOpts(null); resolver.current(v) }
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {opts && (
        <div className="modal-bg top" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false) }}>
          <div className="modal small" role="alertdialog" aria-modal="true" aria-label={opts.title}>
            <h2>{opts.title}</h2>
            {opts.text && <p className="muted">{opts.text}</p>}
            <div className="row end">
              <button className="btn ghost" onClick={() => close(false)}>Cancelar</button>
              <button className={'btn' + (opts.danger === false ? '' : ' danger')} data-testid="confirm-ok" autoFocus onClick={() => close(true)}>{opts.ok || 'Borrar'}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  )
}

type InProps = { value: string | number | null | undefined; onCommit: (v: string) => void; type?: string
  placeholder?: string; className?: string; label?: string; min?: number | string; max?: number | string; step?: string; id?: string; autoFocus?: boolean }
/** Campo con guardado automático: guarda al salir del campo o con Enter. */
export function In({ value, onCommit, type = 'text', className, label, ...rest }: InProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const cur = value == null ? '' : String(value)
  const instant = type === 'date' || type === 'time' || type === 'color'
  const commit = () => { if (draft != null && draft !== cur) onCommit(draft); setDraft(null) }
  return (
    <input className={'in ' + (className || '')} type={type} value={draft ?? cur} aria-label={label}
      inputMode={type === 'number' ? 'decimal' : undefined}
      onChange={(e) => { if (instant) { if (e.target.value !== cur) onCommit(e.target.value) } else setDraft(e.target.value) }} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} {...rest} />
  )
}
export function Area({ value, onCommit, placeholder, rows = 3, label, className }: { value: string; onCommit: (v: string) => void; placeholder?: string; rows?: number; label?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef(onCommit)
  useEffect(() => { latest.current = onCommit })
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  return (
    <textarea className={'in ' + (className || '')} rows={rows} placeholder={placeholder} aria-label={label} value={draft ?? value}
      onChange={(e) => {
        const v = e.target.value
        setDraft(v)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => latest.current(v), 900)
      }}
      onBlur={() => { if (timer.current) clearTimeout(timer.current); if (draft != null && draft !== value) onCommit(draft); setDraft(null) }} />
  )
}

export const Field = ({ label, hint, children, full }: { label: string; hint?: string; children: ReactNode; full?: boolean }) => (
  <label className={'field' + (full ? ' full' : '')}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
)
export const Empty = ({ icon = '✨', title, text, children }: { icon?: string; title: string; text?: string; children?: ReactNode }) => (
  <div className="empty"><div className="empty-ic" aria-hidden="true">{icon}</div><b>{title}</b>{text && <p>{text}</p>}{children}</div>
)
export const Pill = ({ tone, children, style }: { tone?: string; children: ReactNode; style?: CSSProperties }) => <span className={'pill ' + (tone || '')} style={style}>{children}</span>
export const Head = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="sec-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</div>
)
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)}><i /></button>
}
export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label?: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => <button key={o.id} type="button" role="tab" aria-selected={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  )
}
export const Search = ({ value, onChange, placeholder = 'Buscar…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) => (
  <label className="search"><Icon d={IC.search} size={16} /><input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} /></label>
)
export const Bar = ({ value, color, label }: { value: number; color?: string; label?: string }) => (
  <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
    <i style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, background: color }} />
  </div>
)
/** Casilla redonda con animación chica al marcar. */
export function Check({ on, onChange, label, color }: { on: boolean; onChange: (v: boolean) => void; label: string; color?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={'check' + (on ? ' on' : '')} style={color ? { ['--c' as string]: color } : undefined}
      onClick={(e) => { e.stopPropagation(); onChange(!on) }}><Icon d={IC.check} size={16} /></button>
  )
}
/** Anillo de avance (0 a 1). */
export function Ring({ value, size = 64, stroke = 7, color, children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value))
  return (
    <div className={'ring' + (v >= 1 ? ' full' : '')} style={{ width: size, height: size, ['--c' as string]: color }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--c, var(--accent))" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span>{children}</span>
    </div>
  )
}
/** Confeti suave: se muestra una vez al montarse. */
export function Confetti({ color }: { color?: string }) {
  const cols = [color || 'var(--accent)', '#f59e0b', '#10b981', '#ec4899', '#3b82f6']
  return (
    <span className="confetti" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${i * 30}deg`, ['--d' as string]: `${26 + (i % 3) * 10}px`, background: cols[i % cols.length] }} />)}
    </span>
  )
}

/** Gráfico de línea simple (una o más series), sin librerías. */
export function Line({ series, labels, height = 150, max, fmt = String }: { series: { name: string; color: string; values: (number | null)[] }[]; labels: string[]; height?: number; max?: number; fmt?: (n: number) => string }) {
  const all = series.flatMap((s) => s.values).filter((v): v is number => v != null)
  if (!all.length) return <div className="muted small">Todavía no hay datos para el gráfico.</div>
  const top = max ?? Math.max(1, ...all), W = 600, H = height, px = 10, py = 16
  const n = Math.max(1, labels.length - 1)
  const x = (i: number) => px + (i / n) * (W - px * 2), y = (v: number) => py + (1 - v / top) * (H - py * 2)
  const every = Math.ceil(labels.length / 10)
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="Gráfico de línea">
      {[0, 0.5, 1].map((k) => <line key={k} x1={px} x2={W - px} y1={y(top * k)} y2={y(top * k)} stroke="var(--line)" strokeDasharray={k ? '3 4' : undefined} />)}
      <text x={px} y={11}>{fmt(top)}</text>
      {series.map((s) => {
        const pts = s.values.map((v, i) => (v == null ? null : [x(i), y(v)] as const))
        const segs: string[] = []
        let cur = ''
        pts.forEach((p) => { if (p) cur += `${cur ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; else if (cur) { segs.push(cur); cur = '' } })
        if (cur) segs.push(cur)
        return (
          <g key={s.name}>
            {segs.map((d, i) => <path key={i} d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />)}
            {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill={s.color}><title>{`${s.name} · ${labels[i]}: ${fmt(s.values[i] as number)}`}</title></circle>)}
          </g>
        )
      })}
      {labels.map((l, i) => i % every === 0 && <text key={i} x={x(i)} y={H + 12} textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}>{l}</text>)}
    </svg>
  )
}
/** Gráfico de barras agrupadas. */
export function Bars({ data, colors, height = 160, fmt = String }: { data: { label: string; values: number[] }[]; colors: string[]; height?: number; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.flatMap((d) => d.values))
  const W = 600, H = height, pad = 16, bw = (W - 8) / Math.max(1, data.length), k = colors.length
  const y = (v: number) => pad + (1 - v / max) * (H - pad * 2)
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="Gráfico de barras">
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--line)" />
      <text x="0" y="11">{fmt(max)}</text>
      {data.map((d, i) => {
        const w = Math.min(34, (bw - 10) / k)
        const x0 = 4 + i * bw + (bw - w * k) / 2
        return (
          <g key={i}>
            {d.values.map((v, j) => <rect key={j} x={x0 + j * w} y={y(v)} width={Math.max(2, w - 2)} height={Math.max(v ? 2 : 0, y(0) - y(v))} rx="3" fill={colors[j]}><title>{`${d.label}: ${fmt(v)}`}</title></rect>)}
            <text x={4 + i * bw + bw / 2} y={H + 12} textAnchor="middle">{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}
/** Mapa de calor tipo GitHub: columnas = semanas, filas = días (lunes arriba). */
export function Heatmap({ level, end, weeks = 18, color, title }: { level: (date: string) => number | null; end: string; weeks?: number; color: string; title?: (date: string) => string }) {
  const start = addDays(weekStart(end), -7 * (weeks - 1))
  return (
    <div className="heat" style={{ ['--c' as string]: color }} role="img" aria-label="Mapa de calor">
      <div className="heat-days">{DAYS_SHORT.map((d, i) => <span key={i}>{i % 2 === 0 ? d : ''}</span>)}</div>
      {Array.from({ length: weeks }, (_, w) => (
        <div key={w} className="heat-col">
          {range(addDays(start, w * 7), 7).map((d) => {
            const l = d > end ? null : level(d)
            return <i key={d} className={l == null ? 'off' : ''} style={l ? { opacity: 0.25 + 0.75 * Math.min(1, l) } : undefined} data-on={l ? '1' : undefined} title={title ? title(d) : fmtFull(d)} />
          })}
        </div>
      ))}
    </div>
  )
}

/** Lista para prender, apagar y reordenar (con flechas). */
export function Reorder<T extends { id: string; on: boolean }>({ items, label, onChange, locked }: { items: T[]; label: (id: string) => string; onChange: (items: T[]) => void; locked?: string }) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = items.slice()
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    onChange(next)
  }
  return (
    <ul className="reorder">
      {items.map((it, i) => (
        <li key={it.id} data-testid={`reorder-${it.id}`}>
          <span className="grow">{label(it.id)}</span>
          <button className="btn ghost icon" aria-label={`Subir ${label(it.id)}`} disabled={i === 0} onClick={() => move(i, i - 1)}><Icon d={IC.up} size={16} /></button>
          <button className="btn ghost icon" aria-label={`Bajar ${label(it.id)}`} disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><Icon d={IC.down} size={16} /></button>
          {it.id === locked ? <span className="switch-space" /> : <Switch on={it.on} label={`Mostrar ${label(it.id)}`} onChange={(on) => onChange(items.map((x) => (x.id === it.id ? { ...x, on } : x)))} />}
        </li>
      ))}
    </ul>
  )
}
