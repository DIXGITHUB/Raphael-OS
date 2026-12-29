import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import type { Money, MoneyKind, SavingGoal } from '../lib/types'
import { clp, fmtDate, fmtMonth, monthKey, num, today } from '../lib/dates'
import { moneyByCategory, moneyMonths, moneySummary } from '../lib/logic'
import { categoriesOf, MONEY_KINDS } from '../lib/defaults'
import { Bar, Bars, Empty, Field, Head, Icon, IC, Modal, Pill, Search, Seg, useConfirm } from '../ui'

const COLORS: Record<MoneyKind, string> = { income: '#059669', expense: '#dc2626', saving: '#4f46e5', reinvest: '#d97706' }
const kindOf = (k: MoneyKind) => MONEY_KINDS.find((x) => x.id === k)!
const shiftMonth = (k: string, n: number) => { const [y, m] = k.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }

function MoveForm({ move, onClose }: { move: Partial<Money>; onClose: () => void }) {
  const { data, insert, update, remove } = useStore()
  const confirm = useConfirm()
  const [f, setF] = useState<Partial<Money>>({ kind: 'expense', date: today(), category: '', note: '', saving_goal_id: null, ...move })
  const [amount, setAmount] = useState(move.amount ? String(move.amount) : '')
  const set = (p: Partial<Money>) => setF((x) => ({ ...x, ...p }))
  const cats = categoriesOf(data.settings, f.kind!)
  const cat = f.category && cats.includes(f.category) ? f.category : f.category || cats[0] || ''
  const ok = num(amount) > 0 && !!f.date
  const save = () => {
    if (!ok) return
    const row = { kind: f.kind!, amount: num(amount), date: f.date!, category: cat, note: f.note || '', saving_goal_id: f.kind === 'saving' ? f.saving_goal_id || null : null }
    if (move.id) void update('ros_money', move.id, row); else void insert('ros_money', row)
    onClose()
  }
  return (
    <Modal title={move.id ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={onClose}>
      <div className="form">
        <Field label="Tipo" full><div className="chips">{MONEY_KINDS.map((k) => <button key={k.id} type="button" className={'chip' + (f.kind === k.id ? ' on' : '')} aria-pressed={f.kind === k.id} onClick={() => set({ kind: k.id, category: '' })}>{k.label}</button>)}</div></Field>
        <Field label="Monto (pesos)"><input className="in" data-testid="money-amount" autoFocus inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="5000" /></Field>
        <Field label="Fecha"><input className="in" type="date" value={f.date || ''} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Categoría" hint="Las categorías se cambian en el botón “Categorías”."><select className="in" value={cat} onChange={(e) => set({ category: e.target.value })}>{[...new Set([...cats, cat].filter(Boolean))].map((c) => <option key={c}>{c}</option>)}</select></Field>
        {f.kind === 'saving' && data.ros_saving_goals.length > 0 && <Field label="¿Para qué meta de ahorro?"><select className="in" value={f.saving_goal_id || ''} onChange={(e) => set({ saving_goal_id: e.target.value || null })}><option value="">Ninguna</option>{data.ros_saving_goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>}
        <Field label="Nota (opcional)" full><input className="in" value={f.note || ''} onChange={(e) => set({ note: e.target.value })} /></Field>
      </div>
      <div className="row between">
        {move.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: '¿Borrar este movimiento?' })) { void remove('ros_money', move.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="money-save" disabled={!ok} onClick={save}>Guardar</button></div>
      </div>
    </Modal>
  )
}

function Categories({ onClose }: { onClose: () => void }) {
  const { data, setSettings } = useStore()
  const confirm = useConfirm()
  const [kind, setKind] = useState<MoneyKind>('expense')
  const [name, setName] = useState('')
  const cats = categoriesOf(data.settings, kind)
  const save = (list: string[]) => void setSettings({ money_categories: { ...data.settings.money_categories, [kind]: list } })
  const add = () => { const n = name.trim(); if (n && !cats.includes(n)) save([...cats, n]); setName('') }
  return (
    <Modal title="Categorías" onClose={onClose}>
      <Seg value={kind} onChange={setKind} options={MONEY_KINDS.map((k) => ({ id: k.id, label: k.id === 'reinvest' ? 'Reinversión' : k.label }))} />
      <ul className="list">{cats.map((c) => (
        <li key={c} className="item">
          <input className="in bare grow" defaultValue={c} key={kind + c} aria-label={`Nombre de la categoría ${c}`} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c && !cats.includes(v)) save(cats.map((x) => (x === c ? v : x))); else e.target.value = c }} />
          <button className="btn ghost icon" aria-label={`Borrar categoría ${c}`} onClick={async () => { if (await confirm({ title: `¿Borrar la categoría “${c}”?`, text: 'Los movimientos que ya la usan no se borran.' })) save(cats.filter((x) => x !== c)) }}><Icon d={IC.trash} size={16} /></button>
        </li>
      ))}</ul>
      <div className="quick"><input className="in" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} placeholder="Nueva categoría" aria-label="Nueva categoría" /><button className="btn soft" onClick={add} disabled={!name.trim()}>Agregar</button></div>
    </Modal>
  )
}

function SavingForm({ goal, onClose }: { goal: Partial<SavingGoal>; onClose: () => void }) {
  const { insert, update, remove } = useStore()
  const confirm = useConfirm()
  const [name, setName] = useState(goal.name || '')
  const [target, setTarget] = useState(goal.target ? String(goal.target) : '')
  const ok = !!name.trim() && num(target) > 0
  const save = () => { if (!ok) return; const row = { name: name.trim(), target: num(target) }; if (goal.id) void update('ros_saving_goals', goal.id, row); else void insert('ros_saving_goals', row); onClose() }
  return (
    <Modal title={goal.id ? 'Editar meta de ahorro' : 'Nueva meta de ahorro'} onClose={onClose}>
      <div className="form">
        <Field label="¿Para qué estás juntando?" full><input className="in" data-testid="saving-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Zapatillas nuevas" /></Field>
        <Field label="¿Cuánto necesitas? (pesos)" full><input className="in" data-testid="saving-target" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d.]/g, ''))} placeholder="60000" /></Field>
      </div>
      <div className="row between">
        {goal.id ? <button className="btn ghost danger" onClick={async () => { if (await confirm({ title: '¿Borrar esta meta de ahorro?', text: 'Los ahorros anotados no se borran.' })) { void remove('ros_saving_goals', goal.id!); onClose() } }}><Icon d={IC.trash} size={16} /> Borrar</button> : <span />}
        <div className="row"><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" data-testid="saving-save" disabled={!ok} onClick={save}>Guardar</button></div>
      </div>
    </Modal>
  )
}

export default function Plata() {
  const { data } = useStore()
  const [month, setMonth] = useState(monthKey(today()))
  const [edit, setEdit] = useState<Partial<Money> | null>(null)
  const [saving, setSaving] = useState<Partial<SavingGoal> | null>(null)
  const [cats, setCats] = useState(false)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | MoneyKind>('all')
  const [catKind, setCatKind] = useState<MoneyKind>('expense')
  const moves = data.ros_money
  const sum = useMemo(() => moneySummary(moves, month), [moves, month])
  const months = useMemo(() => moneyMonths(moves, month, 6), [moves, month])
  const byCat = useMemo(() => moneyByCategory(moves, month, catKind), [moves, month, catKind])
  const list = useMemo(() => moves.filter((m) => monthKey(m.date) === month && (filter === 'all' || m.kind === filter) && (!q.trim() || (m.category + ' ' + m.note).toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)), [moves, month, filter, q])
  const totalSaved = moves.filter((m) => m.kind === 'saving').reduce((a, m) => a + Number(m.amount), 0)
  const catMax = Math.max(1, ...byCat.map((c) => c.total))
  return (
    <>
      <Head title="Plata" sub="Lo que entra, lo que sale y lo que guardas">
        <button className="btn ghost" onClick={() => setCats(true)}>Categorías</button>
        <button className="btn" data-testid="money-new" onClick={() => setEdit({})}><Icon d={IC.plus} size={18} /> Anotar</button>
      </Head>
      <div className="col">
        <div className="row nw">
          <button className="btn ghost icon" aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}><Icon d={IC.left} /></button>
          <b style={{ textTransform: 'capitalize', minWidth: 130, textAlign: 'center' }}>{fmtMonth(month)}</b>
          <button className="btn ghost icon" aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}><Icon d={IC.right} /></button>
        </div>
        <div className="grid g4">
          {MONEY_KINDS.map((k) => <div key={k.id} className="card kpi" data-testid={`money-${k.id}`}><span>{k.plural}</span><b style={{ color: COLORS[k.id] }}>{clp(sum[k.id])}</b></div>)}
        </div>
        <div className="card kpi" data-testid="money-balance"><span>Te queda libre este mes (entró − salió − ahorro − reinversión)</span><b className={sum.balance < 0 ? 'bad' : ''}>{clp(sum.balance)}</b></div>
        <div className="grid g2">
          <div className="card">
            <div className="card-h"><h2>Últimos 6 meses</h2></div>
            {months.some((m) => MONEY_KINDS.some((k) => m.s[k.id])) ? <>
              <Bars data={months.map((m) => ({ label: fmtMonth(m.month).slice(0, 3), values: MONEY_KINDS.map((k) => m.s[k.id]) }))} colors={MONEY_KINDS.map((k) => COLORS[k.id])} fmt={clp} />
              <div className="legend" style={{ marginTop: 8 }}>{MONEY_KINDS.map((k) => <span key={k.id}><i style={{ background: COLORS[k.id] }} />{k.plural}</span>)}</div>
            </> : <p className="muted small">Cuando anotes movimientos, aquí vas a ver el gráfico por mes.</p>}
          </div>
          <div className="card">
            <div className="card-h"><h2>Por categoría</h2><select className="in" style={{ width: 'auto', minHeight: 34, padding: '4px 8px' }} aria-label="Tipo para el gráfico" value={catKind} onChange={(e) => setCatKind(e.target.value as MoneyKind)}>{MONEY_KINDS.map((k) => <option key={k.id} value={k.id}>{k.id === 'reinvest' ? 'Reinversión' : k.label}</option>)}</select></div>
            {byCat.length ? <div className="col" style={{ gap: 10 }}>{byCat.map((c) => <div key={c.category}><div className="row between small"><span>{c.category}</span><b>{clp(c.total)}</b></div><Bar value={c.total / catMax} color={COLORS[catKind]} label={c.category} /></div>)}</div>
              : <p className="muted small">No hay {kindOf(catKind).label.toLowerCase()} este mes.</p>}
          </div>
        </div>
        <div className="card">
          <div className="card-h"><h2>Metas de ahorro</h2><button className="link" data-testid="saving-new" onClick={() => setSaving({})}>+ Nueva meta</button></div>
          <p className="muted small" style={{ marginBottom: 10 }}>Ahorrado en total: <b style={{ color: 'var(--ink)' }}>{clp(totalSaved)}</b></p>
          {data.ros_saving_goals.length ? <div className="grid g2">{data.ros_saving_goals.map((g) => {
            const got = moves.filter((m) => m.kind === 'saving' && m.saving_goal_id === g.id).reduce((a, m) => a + Number(m.amount), 0)
            return (
              <div key={g.id} className="col" style={{ gap: 6 }} data-testid="saving-goal">
                <div className="row between nw"><button className="link cut" style={{ color: 'var(--ink)', fontSize: 15 }} onClick={() => setSaving(g)}>{g.name}</button><span className="small muted nowrap">{clp(got)} de {clp(g.target)}</span></div>
                <Bar value={g.target > 0 ? got / g.target : 0} label={g.name} />
                <div className="row between small"><span className="muted">{got >= g.target ? '¡Meta lograda! 🎉' : `Te faltan ${clp(g.target - got)}`}</span><button className="link" onClick={() => setEdit({ kind: 'saving', saving_goal_id: g.id })}>+ Ahorrar</button></div>
              </div>
            )
          })}</div> : <p className="muted small">Crea una meta (por ejemplo “Zapatillas”) y cada ahorro que anotes para ella va llenando la barra.</p>}
        </div>
        <div className="card">
          <div className="card-h"><h2>Movimientos del mes</h2><Search value={q} onChange={setQ} /></div>
          <Seg value={filter} onChange={setFilter} label="Filtro" options={[{ id: 'all', label: 'Todo' }, ...MONEY_KINDS.map((k) => ({ id: k.id, label: k.id === 'reinvest' ? 'Reinversión' : k.label + 's' }))]} />
          {list.length ? <ul className="list" style={{ marginTop: 6 }}>{list.map((m) => (
            <li key={m.id} className="item click" data-testid="money-row" role="button" tabIndex={0} onClick={() => setEdit(m)} onKeyDown={(e) => { if (e.key === 'Enter') setEdit(m) }}>
              <div className="grow"><div className="t">{m.category || kindOf(m.kind).label}</div><div className="s"><span>{fmtDate(m.date)}</span><Pill tone={kindOf(m.kind).tone}>{m.kind === 'reinvest' ? 'Reinversión' : kindOf(m.kind).label}</Pill>{m.note && <span>{m.note}</span>}</div></div>
              <b className="nowrap" style={{ color: COLORS[m.kind] }}>{m.kind === 'income' ? '+' : '−'}{clp(m.amount)}</b>
            </li>
          ))}</ul> : <Empty icon="💸" title="No hay movimientos este mes" text="Anota tu primer ingreso, gasto o ahorro con el botón “Anotar”." />}
        </div>
      </div>
      {edit && <MoveForm move={edit} onClose={() => setEdit(null)} />}
      {saving && <SavingForm goal={saving} onClose={() => setSaving(null)} />}
      {cats && <Categories onClose={() => setCats(false)} />}
    </>
  )
}
