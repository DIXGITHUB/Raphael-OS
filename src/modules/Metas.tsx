import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import type { Goal, Step } from '../lib/types'
import { fmtDate, num, today } from '../lib/dates'
import { goalProgress } from '../lib/logic'
import { Bar, Check, Empty, Field, Head, Icon, IC, Modal, Pill, Search, Seg, useConfirm } from '../ui'

const KINDS: { id: Goal['kind']; label: string }[] = [{ id: 'month', label: 'Del mes' }, { id: 'year', label: 'Del año' }, { id: 'long', label: 'Largo plazo' }]
const MEASURES: { id: Goal['measure']; label: string }[] = [{ id: 'bool', label: 'Sí o no' }, { id: 'number', label: 'Número' }, { id: 'steps', label: 'Pasos' }]
const uid = () => crypto.randomUUID().slice(0, 8)

function GoalForm({ goal, onClose }: { goal: Partial<Goal>; onClose: () => void }) {
  const { insert, update, remove, data } = useStore()
  const confirm = useConfirm()
  const [f, setF] = useState<Partial<Goal>>({ title: '', note: '', kind: 'month', due: null, measure: 'bool', target: 0, current: 0, unit: '', steps: [], ...goal })
  const [step, setStep] = useState('')
  const set = (p: Partial<Goal>) => setF((x) => ({ ...x, ...p }))
  const addStep = () => { if (step.trim()) { set({ steps: [...(f.steps ?? []), { id: uid(), text: step.trim(), done: false }] }); setStep('') } }
  const save = () => {
    const title = (f.title || '').trim()
    if (!title) return
    const steps = step.trim() ? [...(f.steps ?? []), { id: uid(), text: step.trim(), done: false }] : f.steps ?? []
    const row = { title, note: f.note || '', kind: f.kind!, due: f.due || null, measure: f.measure!, target: num(f.target), current: num(f.current), unit: f.unit || '', steps }
    if (goal.id) void update('ros_goals', goal.id, row)
    else void insert('ros_goals', { ...row, done_at: null, sort: Math.max(0, ...data.ros_goals.map((g) => g.sort)) + 1 })
    onClose()
  }
  return (
    <Modal title={goal.id ? 'Editar meta' : 'Nueva meta'} onClose={onClose}>
      <div className="form">
        <Field label="¿Qué quieres lograr?" full><input className="in" data-testid="goal-title" autoFocus value={f.title || ''} onChange={(e) => set({ title: e.target.value })} placeholder="Ej: Juntar $100.000" /></Field>
        <Field label="Tipo" full><Seg value={f.kind!} onChange={(v) => set({ kind: v })} options={KINDS} /></Field>
        <Field label="¿Cómo se mide?" full hint={f.measure === 'bool' ? 'La marcas cuando la cumplas.' : f.measure === 'number' ? 'Vas anotando cuánto llevas.' : 'La divides en pasos chicos.'}><Seg value={f.measure!} onChange={(v) => set({ measure: v })} options={MEASURES} /></Field>
        {f.measure === 'number' && <>
          <Field label="Meta (número)"><input className="in" data-testid="goal-target" inputMode="decimal" value={f.target || ''} onChange={(e) => set({ target: e.target.value as unknown as number })} placeholder="100000" /></Field>
          <Field label="Unidad"><input className="in" value={f.unit || ''} onChange={(e) => set({ unit: e.target.value })} placeholder="pesos, kilos, libros…" /></Field>
          <Field label="Llevo"><input className="in" inputMode="decimal" value={f.current || ''} onChange={(e) => set({ current: e.target.value as unknown as number })} placeholder="0" /></Field>
        </>}
        {f.measure === 'steps' && (
          <Field label="Pasos" full>
            <ul className="list">{(f.steps ?? []).map((s) => (
              <li key={s.id} className="item"><span className="grow">{s.text}</span><button type="button" className="btn ghost icon" aria-label={`Quitar paso ${s.text}`} onClick={() => set({ steps: f.steps!.filter((x) => x.id !== s.id) })}><Icon d={IC.x} size={16} /></button></li>
            ))}</ul>
            <div className="quick"><input className="in" value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStep() } }} placeholder="Escribe un paso y aprieta Enter" /><button type="button" className="btn soft" onClick={addStep} aria-label="Agregar paso"><Icon d={IC.plus} size={18} /></button></div>
          </Field>
        )}
        <Field label="Fecha límite (opcional)"><input className="in" type="date" value={f.due || ''} onChange={(e) => set({ due: e.target.value || null })} /></Field>
        <Field label="Nota (opcional)" full><textarea className="in" rows={2} value={f.note || ''} onChange={(e) => set({ note: e.target.value })} /></Field>
      </div>
      <div className="row between">
        {goal.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: '¿Borrar esta meta?', text: f.title })) { void remove('ros_goals', goal.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="goal-save" disabled={!(f.title || '').trim()} onClick={save}>Guardar</button></div>
      </div>
    </Modal>
  )
}

export function GoalCard({ g, onEdit, compact }: { g: Goal; onEdit?: (g: Goal) => void; compact?: boolean }) {
  const { update } = useStore()
  const [val, setVal] = useState<string | null>(null)
  const p = goalProgress(g), done = !!g.done_at
  const finish = (v: boolean) => void update('ros_goals', g.id, { done_at: v ? new Date().toISOString() : null })
  const setSteps = (steps: Step[]) => void update('ros_goals', g.id, { steps, done_at: steps.length && steps.every((s) => s.done) ? g.done_at ?? new Date().toISOString() : null })
  const setCurrent = (v: number) => void update('ros_goals', g.id, { current: v, done_at: g.target > 0 && v >= g.target ? g.done_at ?? new Date().toISOString() : null })
  const late = !done && g.due && g.due < today()
  return (
    <div className="card col" style={{ gap: 10 }} data-testid="goal-card">
      <div className="row nw" style={{ alignItems: 'flex-start' }}>
        {g.measure === 'bool' && <Check on={done} label={`Cumplir ${g.title}`} onChange={finish} />}
        <div className="grow" role={onEdit ? 'button' : undefined} tabIndex={onEdit ? 0 : undefined} onClick={() => onEdit?.(g)} style={{ cursor: onEdit ? 'pointer' : undefined }}>
          <h3 style={{ textDecoration: done ? 'line-through' : undefined }}>{g.title}</h3>
          <div className="row small muted" style={{ marginTop: 2 }}>
            <Pill>{KINDS.find((k) => k.id === g.kind)?.label}</Pill>
            {g.due && <span className={late ? 'bad' : ''}>{late ? 'Venció el' : 'Hasta el'} {fmtDate(g.due)}</span>}
            {done && <Pill tone="good">Cumplida</Pill>}
          </div>
        </div>
        <b className="nowrap">{Math.round(p * 100)}%</b>
      </div>
      <Bar value={p} label={`Avance de ${g.title}`} color={done ? 'var(--good)' : undefined} />
      {!compact && g.measure === 'number' && (
        <div className="row nw">
          <span className="muted small grow">Llevas <b style={{ color: 'var(--ink)' }}>{Number(g.current).toLocaleString('es-CL')}</b> de {Number(g.target).toLocaleString('es-CL')} {g.unit}</span>
          <input className="in" style={{ width: 110 }} inputMode="decimal" aria-label={`Cuánto llevas en ${g.title}`} data-testid="goal-current" value={val ?? String(g.current)} onChange={(e) => setVal(e.target.value)}
            onBlur={() => { if (val != null && num(val) !== Number(g.current)) setCurrent(num(val)); setVal(null) }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
        </div>
      )}
      {!compact && g.measure === 'steps' && <ul className="list">{g.steps.map((s) => (
        <li key={s.id} className={'item' + (s.done ? ' done' : '')} style={{ minHeight: 40, padding: '6px 0' }}><Check on={s.done} label={s.text} onChange={(v) => setSteps(g.steps.map((x) => (x.id === s.id ? { ...x, done: v } : x)))} /><span className="t grow">{s.text}</span></li>
      ))}</ul>}
      {!compact && g.note && <p className="muted small">{g.note}</p>}
    </div>
  )
}

export default function Metas() {
  const { data } = useStore()
  const [view, setView] = useState<'activas' | 'cumplidas'>('activas')
  const [kind, setKind] = useState<'all' | Goal['kind']>('all')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Partial<Goal> | null>(null)
  const list = useMemo(() => data.ros_goals.filter((g) => (view === 'cumplidas') === !!g.done_at && (kind === 'all' || g.kind === kind) && (!q.trim() || (g.title + ' ' + g.note).toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => (view === 'cumplidas' ? (b.done_at ?? '').localeCompare(a.done_at ?? '') : a.sort - b.sort)), [data.ros_goals, view, kind, q])
  const doneN = data.ros_goals.filter((g) => g.done_at).length
  return (
    <>
      <Head title="Metas" sub="Lo que quieres lograr este mes, este año y más adelante">
        <Search value={q} onChange={setQ} placeholder="Buscar meta…" />
        <button className="btn" data-testid="goal-new" onClick={() => setEdit({ kind: kind === 'all' ? 'month' : kind })}><Icon d={IC.plus} size={18} /> Nueva</button>
      </Head>
      <div className="col">
        <div className="row between">
          <Seg value={view} onChange={setView} label="Vista" options={[{ id: 'activas', label: 'Activas' }, { id: 'cumplidas', label: `Cumplidas${doneN ? ` (${doneN})` : ''}` }]} />
          <Seg value={kind} onChange={setKind} label="Tipo" options={[{ id: 'all', label: 'Todas' }, ...KINDS]} />
        </div>
        {list.length ? <div className="grid g2">{list.map((g) => <GoalCard key={g.id} g={g} onEdit={setEdit} />)}</div>
          : <div className="card"><Empty icon={view === 'activas' ? '🎯' : '🏆'} title={view === 'activas' ? 'No hay metas aquí todavía' : 'Aún no cumples ninguna meta'} text={view === 'activas' ? 'Crea una meta y ve cómo avanza la barra.' : 'Cuando cumplas una, queda guardada aquí.'}>{view === 'activas' && <button className="btn" onClick={() => setEdit({})}>Crear meta</button>}</Empty></div>}
      </div>
      {edit && <GoalForm goal={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
