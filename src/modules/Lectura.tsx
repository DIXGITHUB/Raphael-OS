import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import type { Book, BookStatus } from '../lib/types'
import { fmtDate, today } from '../lib/dates'
import { Bar, Empty, Field, Head, Icon, IC, Modal, Pill, Seg, useConfirm } from '../ui'

const STATUS_LABEL: Record<BookStatus, string> = {
  reading: 'Leyendo',
  want: 'Por leer',
  done: 'Terminado',
}

function BookForm({ book, onClose }: { book?: Book; onClose: () => void }) {
  const { insert, update, remove } = useStore()
  const confirm = useConfirm()
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [total, setTotal] = useState(String(book?.pages || ''))
  const [current, setCurrent] = useState(String(book?.current_page || 0))
  const [status, setStatus] = useState<BookStatus>(book?.status ?? 'reading')
  const [rating, setRating] = useState<number | null>(book?.rating ?? null)
  const [notes, setNotes] = useState(book?.notes ?? '')

  const save = async () => {
    if (!title.trim()) return
    const totalPages = Math.max(0, Math.round(Number(total) || 0))
    const rawCur = Math.max(0, Math.round(Number(current) || 0))
    const currentPage = status === 'done' && totalPages > 0 ? totalPages : totalPages > 0 ? Math.min(rawCur, totalPages) : rawCur
    const row = {
      title: title.trim(),
      author: author.trim(),
      pages: totalPages,
      current_page: currentPage,
      status,
      rating,
      notes: notes.trim(),
      category: book?.category ?? '',
      finished_at: status === 'done' ? (book?.finished_at ?? today()) : null,
    }
    if (book) await update('ros_books', book.id, row)
    else await insert('ros_books', row)
    onClose()
  }

  const del = async () => {
    if (!book) return
    if (await confirm({ title: '¿Borrar este libro?', text: 'Se eliminará de tu biblioteca.', ok: 'Borrar', danger: true })) {
      await remove('ros_books', book.id)
      onClose()
    }
  }

  return (
    <Modal title={book ? 'Editar libro' : 'Nuevo libro'} onClose={onClose}>
      <div className="col">
        <Field label="Título del libro"><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Hábitos Atómicos, Dune…" autoFocus /></Field>
        <Field label="Autor (opcional)"><input className="in" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Ej: James Clear" /></Field>
        <Field label="Estado">
          <Seg value={status} onChange={(v) => setStatus(v as BookStatus)} label="Estado" options={[
            { id: 'reading', label: '📖 Leyendo' },
            { id: 'want', label: '🔖 Por leer' },
            { id: 'done', label: '✅ Terminado' },
          ]} />
        </Field>
        <div className="form">
          <Field label="Página actual"><input className="in" type="number" min={0} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
          <Field label="Total de páginas"><input className="in" type="number" min={0} value={total} onChange={(e) => setTotal(e.target.value)} placeholder="Ej: 320" /></Field>
        </div>
        {status === 'done' && (
          <Field label="Puntaje">
            <div className="chips">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={'chip' + (rating === n ? ' on' : '')} onClick={() => setRating(rating === n ? null : n)}>
                  {'★'.repeat(n)}
                </button>
              ))}
            </div>
          </Field>
        )}
        <Field label="Notas / frases favoritas"><textarea className="ta" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ideas clave o citas del libro…" /></Field>
        <div className="row" style={{ marginTop: 4 }}>
          {book && <button className="btn ghost danger" onClick={() => void del()}>Borrar</button>}
          <span className="grow" />
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn" onClick={() => void save()}>{book ? 'Guardar' : 'Agregar'}</button>
        </div>
      </div>
    </Modal>
  )
}

function BookCard({ book, onEdit }: { book: Book; onEdit: () => void }) {
  const { update } = useStore()
  const [pageInput, setPageInput] = useState(String(book.current_page || 0))
  const total = book.pages || 0
  const cur = book.current_page || 0
  const status: BookStatus = book.status || (book.finished_at ? 'done' : 'reading')
  const pct = total > 0 ? Math.min(100, Math.round((cur / total) * 100)) : 0
  const left = total > 0 ? Math.max(0, total - cur) : null

  const setPage = async (nextRaw: number) => {
    const next = Math.max(0, total > 0 ? Math.min(total, nextRaw) : nextRaw)
    const finished = total > 0 && next >= total
    setPageInput(String(next))
    await update('ros_books', book.id, {
      current_page: next,
      status: finished ? 'done' : status === 'want' && next > 0 ? 'reading' : status,
      finished_at: finished ? today() : book.finished_at,
    })
  }

  return (
    <div className="card col" style={{ gap: 10 }} data-testid="book-card">
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 6 }}>
            <b style={{ fontSize: 16 }}>{book.title}</b>
            <Pill tone={status === 'done' ? 'good' : status === 'reading' ? 'accent' : ''}>{STATUS_LABEL[status]}</Pill>
          </div>
          {book.author && <div className="small muted">{book.author}</div>}
        </div>
        <button className="btn ghost icon sm" onClick={onEdit} aria-label="Editar libro"><Icon d={IC.edit} size={15} /></button>
      </div>

      {total > 0 && (
        <div className="col" style={{ gap: 5 }}>
          <div className="row between small">
            <span><b>Pág. {cur}</b> de {total}</span>
            <span className="muted"><b>{pct}%</b>{left != null && left > 0 ? ` · faltan ${left}` : ''}</span>
          </div>
          <Bar value={cur / total} color={status === 'done' ? 'var(--good)' : 'var(--accent)'} label="Avance de lectura" />
        </div>
      )}

      {status !== 'done' && (
        <div className="row between" style={{ gap: 6, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 4 }}>
            {[5, 10, 20].map((step) => (
              <button key={step} type="button" className="btn soft sm" onClick={() => void setPage(cur + step)}>
                +{step} pág
              </button>
            ))}
          </div>
          <div className="row nw" style={{ gap: 4 }}>
            <input
              className="in"
              type="number"
              min={0}
              max={total || undefined}
              style={{ width: 78, minHeight: 34, padding: '4px 8px' }}
              value={pageInput}
              aria-label="Página actual"
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => { const n = Number(pageInput); if (Number.isFinite(n) && n !== cur) void setPage(n) }}
              onKeyDown={(e) => { if (e.key === 'Enter') { const n = Number(pageInput); if (Number.isFinite(n)) void setPage(n) } }}
            />
            <button type="button" className="btn ghost sm" onClick={() => void setPage(total > 0 ? total : cur)}>
              ✓ Terminé
            </button>
          </div>
        </div>
      )}

      {status === 'done' && (
        <div className="row between small muted">
          <span>{book.rating ? '★'.repeat(book.rating) : 'Libro terminado'}</span>
          {book.finished_at && <span>Terminado el {fmtDate(book.finished_at)}</span>}
        </div>
      )}
      {book.notes && <p className="small muted" style={{ whiteSpace: 'pre-wrap' }}>{book.notes}</p>}
    </div>
  )
}

export default function Lectura() {
  const { data } = useStore()
  const [filter, setFilter] = useState<'reading' | 'want' | 'done' | 'all'>('reading')
  const [edit, setEdit] = useState<{ book?: Book } | null>(null)

  const books = useMemo(() => [...data.ros_books].sort((a, b) => b.created_at.localeCompare(a.created_at)), [data.ros_books])
  const getStatus = (b: Book): BookStatus => b.status || (b.finished_at ? 'done' : 'reading')
  const visible = filter === 'all' ? books : books.filter((b) => getStatus(b) === filter)
  const readingCount = books.filter((b) => getStatus(b) === 'reading').length
  const doneCount = books.filter((b) => getStatus(b) === 'done').length
  const totalPagesRead = books.reduce((acc, b) => acc + (b.current_page || 0), 0)

  return (
    <>
      <Head title="Lectura" sub={`${readingCount} leyendo · ${doneCount} terminado${doneCount === 1 ? '' : 's'} · ${totalPagesRead.toLocaleString('es-CL')} páginas`}>
        <button className="btn" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Libro</button>
      </Head>

      <div className="col">
        <div className="grid g3">
          <div className="card tight"><div className="muted small">Leyendo ahora</div><div className="kpi">{readingCount}</div></div>
          <div className="card tight"><div className="muted small">Terminados</div><div className="kpi good">{doneCount}</div></div>
          <div className="card tight"><div className="muted small">Páginas leídas</div><div className="kpi">{totalPagesRead.toLocaleString('es-CL')}</div></div>
        </div>

        <Seg value={filter} onChange={(v) => setFilter(v as typeof filter)} label="Filtro de libros" options={[
          { id: 'reading', label: `📖 Leyendo (${readingCount})` },
          { id: 'want', label: `🔖 Por leer (${books.filter((b) => getStatus(b) === 'want').length})` },
          { id: 'done', label: `✅ Terminados (${doneCount})` },
          { id: 'all', label: 'Todos' },
        ]} />

        {visible.length ? (
          <div className="grid g2">
            {visible.map((b) => <BookCard key={b.id} book={b} onEdit={() => setEdit({ book: b })} />)}
          </div>
        ) : (
          <div className="card">
            <Empty icon="📚" title="Sin libros en esta lista" text="Toca + Libro para agregar lo que estás leyendo e ir anotando tus páginas." />
          </div>
        )}
      </div>

      {edit && <BookForm book={edit.book} onClose={() => setEdit(null)} />}
    </>
  )
}
