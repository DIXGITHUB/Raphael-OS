import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import type { Note } from '../lib/types'
import { fmtDate, fmtLong, today } from '../lib/dates'
import { Empty, Field, Head, Icon, IC, Modal, Pill, Search, Seg, useConfirm } from '../ui'

const MOODS = [{ id: '5', e: '😄', l: 'Muy bien' }, { id: '4', e: '🙂', l: 'Bien' }, { id: '3', e: '😐', l: 'Normal' }, { id: '2', e: '😕', l: 'Mal' }, { id: '1', e: '😢', l: 'Muy mal' }]
const moodOf = (m: string | null) => MOODS.find((x) => x.id === m)

function NoteForm({ note, onClose }: { note: Partial<Note>; onClose: () => void }) {
  const { data, insert, update, remove } = useStore()
  const confirm = useConfirm()
  const [f, setF] = useState<Partial<Note>>({ title: '', body: '', date: today(), tags: [], diary: false, mood: null, ...note })
  const [tag, setTag] = useState('')
  const set = (p: Partial<Note>) => setF((x) => ({ ...x, ...p }))
  const clash = f.diary && data.ros_notes.some((n) => n.diary && n.date === f.date && n.id !== note.id)
  const addTag = () => { const t = tag.trim().replace(/^#/, '').toLowerCase(); if (t && !(f.tags ?? []).includes(t)) set({ tags: [...(f.tags ?? []), t] }); setTag('') }
  const ok = !clash && (f.diary ? !!(f.body || '').trim() || !!f.mood : !!(f.title || '').trim() || !!(f.body || '').trim())
  const save = () => {
    if (!ok) return
    const t = tag.trim().replace(/^#/, '').toLowerCase()
    const tags = t && !(f.tags ?? []).includes(t) ? [...(f.tags ?? []), t] : f.tags ?? []
    const row = { title: (f.title || '').trim(), body: f.body || '', date: f.date || today(), tags, diary: !!f.diary, mood: f.diary ? f.mood ?? null : null, updated_at: new Date().toISOString() }
    if (note.id) void update('ros_notes', note.id, row); else void insert('ros_notes', row)
    onClose()
  }
  return (
    <Modal title={f.diary ? `Diario · ${fmtLong(f.date || today())}` : note.id ? 'Editar nota' : 'Nueva nota'} onClose={onClose} wide>
      <div className="form">
        {f.diary ? (
          <Field label="¿Cómo estuvo tu día?" full>
            <div className="chips" role="radiogroup" aria-label="Estado de ánimo">{MOODS.map((m) => <button key={m.id} type="button" role="radio" aria-checked={f.mood === m.id} aria-label={m.l} title={m.l} className={'dot' + (f.mood === m.id ? ' on' : '')} style={{ width: 44, height: 44, fontSize: 24 }} onClick={() => set({ mood: f.mood === m.id ? null : m.id })}>{m.e}</button>)}</div>
          </Field>
        ) : <Field label="Título" full><input className="in" data-testid="note-title" autoFocus value={f.title || ''} onChange={(e) => set({ title: e.target.value })} /></Field>}
        <Field label="Fecha" hint={clash ? 'Ya escribiste el diario de ese día. Ábrelo desde la lista.' : undefined}><input className="in" type="date" value={f.date || ''} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Etiquetas" hint="Escribe una y aprieta Enter.">
          <div className="row">
            {(f.tags ?? []).map((t) => <button key={t} type="button" className="pill accent" style={{ border: 0 }} aria-label={`Quitar etiqueta ${t}`} onClick={() => set({ tags: f.tags!.filter((x) => x !== t) })}>#{t} ✕</button>)}
            <input className="in" style={{ width: 130 }} value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} placeholder="idea, colegio…" aria-label="Nueva etiqueta" />
          </div>
        </Field>
        <Field label={f.diary ? '¿Qué pasó hoy?' : 'Texto'} full><textarea className="in" data-testid="note-body" rows={9} autoFocus={!!f.diary} value={f.body || ''} onChange={(e) => set({ body: e.target.value })} /></Field>
      </div>
      <div className="row between">
        {note.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: f.diary ? '¿Borrar este día del diario?' : '¿Borrar esta nota?', text: f.title })) { void remove('ros_notes', note.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="note-save" disabled={!ok} onClick={save}>Guardar</button></div>
      </div>
    </Modal>
  )
}

export default function Notas() {
  const { data } = useStore()
  const [view, setView] = useState<'notas' | 'diario'>('notas')
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [edit, setEdit] = useState<Partial<Note> | null>(null)
  const diary = view === 'diario'
  const all = data.ros_notes.filter((n) => n.diary === diary)
  const tags = useMemo(() => [...new Set(all.flatMap((n) => n.tags))].sort(), [all])
  const list = all.filter((n) => (!tag || n.tags.includes(tag)) && (!q.trim() || [n.title, n.body, n.tags.join(' ')].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at))
  const todays = data.ros_notes.find((n) => n.diary && n.date === today())
  return (
    <>
      <Head title="Notas y diario" sub="Para que nada se te olvide">
        <Search value={q} onChange={setQ} placeholder={diary ? 'Buscar en el diario…' : 'Buscar nota…'} />
        {diary ? <button className="btn" data-testid="diary-today" onClick={() => setEdit(todays ?? { diary: true })}><Icon d={todays ? IC.edit : IC.plus} size={18} /> {todays ? 'Seguir el de hoy' : 'Escribir hoy'}</button>
          : <button className="btn" data-testid="note-new" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Nueva</button>}
      </Head>
      <div className="col">
        <Seg value={view} onChange={(v) => { setView(v); setTag('') }} label="Vista" options={[{ id: 'notas', label: 'Notas' }, { id: 'diario', label: 'Diario' }]} />
        {tags.length > 0 && <div className="chips"><button className={'chip' + (!tag ? ' on' : '')} onClick={() => setTag('')}>Todas</button>{tags.map((t) => <button key={t} className={'chip' + (tag === t ? ' on' : '')} aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>)}</div>}
        {list.length ? <div className={diary ? 'col' : 'grid auto'}>{list.map((n) => (
          <div key={n.id} className="card col" style={{ gap: 6, cursor: 'pointer' }} data-testid="note-card" role="button" tabIndex={0} onClick={() => setEdit(n)} onKeyDown={(e) => { if (e.key === 'Enter') setEdit(n) }}>
            <div className="row between nw"><h3 className="cut">{diary ? <>{moodOf(n.mood)?.e} {fmtLong(n.date)}</> : n.title || 'Sin título'}</h3>{!diary && <span className="muted small nowrap">{fmtDate(n.date)}</span>}</div>
            {n.body && <p className="muted small" style={{ whiteSpace: 'pre-wrap', display: '-webkit-box', WebkitLineClamp: diary ? 4 : 6, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.body}</p>}
            {n.tags.length > 0 && <div className="row">{n.tags.map((t) => <Pill key={t} tone="accent">#{t}</Pill>)}</div>}
          </div>
        ))}</div> : <div className="card"><Empty icon={diary ? '📔' : '🗒️'} title={q || tag ? 'No hay nada con ese filtro' : diary ? 'Tu diario está en blanco' : 'Aún no tienes notas'} text={q || tag ? undefined : diary ? 'Escribe una entrada por día: qué pasó y cómo te sentiste.' : 'Guarda aquí cualquier cosa que quieras recordar.'} /></div>}
      </div>
      {edit && <NoteForm note={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
