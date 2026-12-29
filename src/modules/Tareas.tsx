import { useMemo, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useStore } from '../lib/store'
import type { Repeat, Task } from '../lib/types'
import { DAYS_SHORT, addDays, fmtRel, today, ymd } from '../lib/dates'
import { byTask, nextOccurrence, taskDoneOn, tasksForToday } from '../lib/logic'
import { Check, Empty, Field, Head, Icon, IC, Modal, Search, Seg, useConfirm } from '../ui'

const REPEATS: { id: Repeat; label: string }[] = [
  { id: 'none', label: 'Nunca' }, { id: 'daily', label: 'Todos los días' }, { id: 'days', label: 'Algunos días' }, { id: 'weekly', label: 'Cada semana' },
]
const PRIOS = [{ id: 1, label: 'Alta' }, { id: 2, label: 'Media' }, { id: 3, label: 'Baja' }]
export const repeatLabel = (t: Task) => t.repeat === 'daily' ? 'Todos los días' : t.repeat === 'weekly' ? 'Cada semana' : t.repeat === 'days' ? t.repeat_days.map((d) => DAYS_SHORT[d]).join(' ') : ''

/** Marca o desmarca una tarea para una fecha (las que se repiten guardan cada día hecho). */
export function useToggleTask() {
  const { update } = useStore()
  return (t: Task, date: string, done: boolean) => {
    if (t.repeat === 'none') return update('ros_tasks', t.id, { done_at: done ? new Date().toISOString() : null })
    const set = new Set(t.done_dates)
    if (done) set.add(date); else set.delete(date)
    return update('ros_tasks', t.id, { done_dates: [...set].sort() })
  }
}

export function TaskForm({ task, onClose }: { task: Partial<Task>; onClose: () => void }) {
  const { insert, update, remove, data } = useStore()
  const confirm = useConfirm()
  const [f, setF] = useState<Partial<Task>>({ title: '', note: '', date: today(), time: null, priority: 2, repeat: 'none', repeat_days: [], ...task })
  const set = (p: Partial<Task>) => setF((x) => ({ ...x, ...p }))
  const save = async () => {
    const title = (f.title || '').trim()
    if (!title) return
    const row = { title, note: f.note || '', date: f.date || (f.repeat !== 'none' ? today() : null), time: f.time || null, priority: f.priority ?? 2, repeat: f.repeat ?? 'none', repeat_days: f.repeat === 'days' ? f.repeat_days ?? [] : [] }
    if (task.id) void update('ros_tasks', task.id, row)
    else void insert('ros_tasks', { ...row, sort: Math.max(0, ...data.ros_tasks.map((t) => t.sort)) + 1, done_dates: [] })
    onClose()
  }
  return (
    <Modal title={task.id ? 'Editar tarea' : 'Nueva tarea'} onClose={onClose}>
      <div className="form">
        <Field label="¿Qué tienes que hacer?" full><input className="in" data-testid="task-title" autoFocus value={f.title || ''} onChange={(e) => set({ title: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') void save() }} placeholder="Ej: Estudiar para la prueba" /></Field>
        <Field label="Fecha"><input className="in" type="date" value={f.date || ''} onChange={(e) => set({ date: e.target.value || null })} /></Field>
        <Field label="Hora (opcional)" hint="Si le pones hora, te avisa antes."><input className="in" type="time" data-testid="task-time" value={f.time || ''} onChange={(e) => set({ time: e.target.value || null })} /></Field>
        <Field label="Prioridad"><Seg value={String(f.priority ?? 2)} onChange={(v) => set({ priority: Number(v) })} options={PRIOS.map((p) => ({ id: String(p.id), label: p.label }))} /></Field>
        <Field label="Se repite"><select className="in" value={f.repeat} onChange={(e) => set({ repeat: e.target.value as Repeat })}>{REPEATS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select></Field>
        {f.repeat === 'days' && (
          <Field label="¿Qué días?" full>
            <div className="chips">{DAYS_SHORT.map((d, i) => {
              const on = (f.repeat_days ?? []).includes(i)
              return <button key={i} type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => set({ repeat_days: on ? f.repeat_days!.filter((x) => x !== i) : [...(f.repeat_days ?? []), i].sort() })}>{d}</button>
            })}</div>
          </Field>
        )}
        <Field label="Nota (opcional)" full><textarea className="in" rows={2} value={f.note || ''} onChange={(e) => set({ note: e.target.value })} /></Field>
      </div>
      <div className="row between">
        {task.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: '¿Borrar esta tarea?', text: f.title })) { void remove('ros_tasks', task.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="task-save" disabled={!(f.title || '').trim()} onClick={() => void save()}>Guardar</button></div>
      </div>
    </Modal>
  )
}

export function TaskRow({ t, date, onEdit, sortable, showDate }: { t: Task; date: string; onEdit: (t: Task) => void; sortable?: boolean; showDate?: string }) {
  const toggle = useToggleTask()
  const done = taskDoneOn(t, date)
  const { setNodeRef, transform, transition, isDragging, attributes, listeners } = useSortable({ id: t.id, disabled: !sortable })
  const late = t.repeat === 'none' && !done && t.date && t.date < today()
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 5 : undefined, boxShadow: isDragging ? 'var(--shadow)' : undefined }} className={'item' + (done ? ' done' : '')} data-testid="task-row">
      {sortable && <button className="grip" aria-label="Arrastrar para ordenar" {...attributes} {...listeners}><Icon d={IC.grip} size={18} /></button>}
      <Check on={done} label={`Marcar ${t.title}`} onChange={(v) => void toggle(t, date, v)} />
      <div className="grow click" role="button" tabIndex={0} onClick={() => onEdit(t)} onKeyDown={(e) => { if (e.key === 'Enter') onEdit(t) }} style={{ cursor: 'pointer' }}>
        <div className="t">{t.title}</div>
        <div className="s">
          <i className={'prio p' + t.priority} title={PRIOS.find((p) => p.id === t.priority)?.label} />
          {showDate && <span>{fmtRel(showDate)}</span>}
          {late && <span className="bad">Atrasada · {fmtRel(t.date!)}</span>}
          {t.time && <span>🔔 {t.time.slice(0, 5)}</span>}
          {t.repeat !== 'none' && <span>🔁 {repeatLabel(t)}</span>}
          {t.note && <span className="cut" style={{ maxWidth: 240 }}>{t.note}</span>}
        </div>
      </div>
    </li>
  )
}

export default function Tareas() {
  const { data, insert, update } = useStore()
  const [view, setView] = useState<'hoy' | 'prox' | 'hechas'>('hoy')
  const [edit, setEdit] = useState<Partial<Task> | null>(null)
  const [quick, setQuick] = useState('')
  const [q, setQ] = useState('')
  const day = today()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const match = (t: Task) => !q.trim() || (t.title + ' ' + t.note).toLowerCase().includes(q.trim().toLowerCase())

  const hoy = useMemo(() => tasksForToday(data.ros_tasks, day).filter(match), [data.ros_tasks, day, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const prox = useMemo(() => {
    const out: { t: Task; date: string }[] = []
    for (const t of data.ros_tasks.filter(match)) {
      if (t.repeat === 'none') { if (!t.done_at && t.date && t.date > day) out.push({ t, date: t.date }) }
      else { const n = nextOccurrence(t, day); if (n) out.push({ t, date: n }) }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date) || byTask(a.t, b.t))
  }, [data.ros_tasks, day, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const hechas = useMemo(() => {
    const out: { t: Task; date: string }[] = []
    for (const t of data.ros_tasks.filter(match)) {
      if (t.repeat === 'none') { if (t.done_at) out.push({ t, date: ymd(new Date(t.done_at)) }) }
      else for (const d of t.done_dates.slice(-30)) out.push({ t, date: d })
    }
    return out.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200)
  }, [data.ros_tasks, q]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = () => {
    const title = quick.trim()
    if (!title) return
    void insert('ros_tasks', { title, date: view === 'prox' ? addDays(day, 1) : day, priority: 2, repeat: 'none', repeat_days: [], done_dates: [], note: '', sort: Math.max(0, ...data.ros_tasks.map((t) => t.sort)) + 1 })
    setQuick('')
  }
  const onDrag = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return
    const ids = hoy.map((t) => t.id)
    const next = arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))
    next.forEach((id, i) => { if (data.ros_tasks.find((t) => t.id === id)?.sort !== i + 1) void update('ros_tasks', id, { sort: i + 1 }) })
  }
  const left = hoy.filter((t) => !taskDoneOn(t, day)).length
  return (
    <>
      <Head title="Tareas" sub={left ? `Te ${left === 1 ? 'queda 1 tarea' : `quedan ${left} tareas`} para hoy` : 'Nada pendiente para hoy 🙌'}>
        <Search value={q} onChange={setQ} placeholder="Buscar tarea…" />
        <button className="btn" data-testid="task-new" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Nueva</button>
      </Head>
      <div className="col">
        <Seg value={view} onChange={setView} label="Vista" options={[{ id: 'hoy', label: 'Hoy' }, { id: 'prox', label: 'Próximas' }, { id: 'hechas', label: 'Hechas' }]} />
        <div className="card">
          {view !== 'hechas' && (
            <div className="quick" style={{ marginBottom: 8 }}>
              <input className="in" data-testid="task-quick" value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} placeholder={view === 'hoy' ? 'Agregar tarea rápida para hoy y apretar Enter…' : 'Agregar tarea para mañana…'} aria-label="Tarea rápida" />
              <button className="btn soft" onClick={add} disabled={!quick.trim()} aria-label="Agregar"><Icon d={IC.plus} size={18} /></button>
            </div>
          )}
          {view === 'hoy' && (hoy.length ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDrag}>
              <SortableContext items={hoy.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                <ul className="list">{hoy.map((t) => <TaskRow key={t.id} t={t} date={day} onEdit={setEdit} sortable />)}</ul>
              </SortableContext>
            </DndContext>
          ) : <Empty icon="📝" title={q ? 'No hay tareas con ese texto' : 'No tienes tareas para hoy'} text={q ? undefined : 'Escribe arriba la primera. Con el botón “Nueva” le puedes poner hora, prioridad y repetición.'} />)}
          {view === 'prox' && (prox.length ? <ul className="list">{prox.map(({ t, date }) => <TaskRow key={t.id} t={t} date={date} onEdit={setEdit} showDate={date} />)}</ul>
            : <Empty icon="📅" title="Nada agendado para después" text="Aquí aparecen las tareas con fecha futura y las que se repiten." />)}
          {view === 'hechas' && (hechas.length ? <ul className="list">{hechas.map(({ t, date }) => <TaskRow key={t.id + date} t={t} date={date} onEdit={setEdit} showDate={date} />)}</ul>
            : <Empty icon="✅" title="Todavía no hay tareas hechas" text="Cuando marques una tarea, queda guardada aquí." />)}
        </div>
        {view === 'hoy' && hoy.length > 1 && <p className="muted small">Tip: arrastra los puntitos de la izquierda para ordenar tus tareas.</p>}
      </div>
      {edit && <TaskForm task={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
