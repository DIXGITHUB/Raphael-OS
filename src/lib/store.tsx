const NO_CREATED = ["ros_habit_logs"]
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { emptySettings } from './defaults'
import { TABLES, type Data, type Row, type Settings, type TableName } from './types'

const emptyData = (uid: string): Data => {
  const d = { settings: emptySettings(uid) } as Data
  for (const t of TABLES) (d as unknown as Record<string, unknown>)[t] = []
  return d
}
const cacheKey = (uid: string) => `raphael-os-cache-${uid}`
/** Al borrar una fila, la nube borra también sus filas hijas; aquí se hace lo mismo en pantalla. */
const CHILDREN: Partial<Record<TableName, [TableName, string][]>> = {
  ros_habits: [['ros_habit_logs', 'habit_id']],
}


export interface Store {
  uid: string
  email: string
  data: Data
  loading: boolean
  online: boolean
  pending: number
  error: string
  clearError: () => void
  insert: <T extends TableName>(table: T, row: Partial<Row<T>>) => Promise<Row<T> | null>
  insertMany: <T extends TableName>(table: T, rows: Partial<Row<T>>[]) => Promise<boolean>
  update: <T extends TableName>(table: T, id: string, patch: Partial<Row<T>>) => Promise<boolean>
  remove: (table: TableName, id: string) => Promise<boolean>
  setSettings: (patch: Partial<Settings>) => Promise<boolean>
  reload: () => Promise<void>
}
const Ctx = createContext<Store | null>(null)
export const useStore = (): Store => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider faltante')
  return s
}

type AnyRow = { id: string } & Record<string, unknown>
const rows = (d: Data, t: TableName) => d[t] as unknown as AnyRow[]

function dropRow(d: Data, table: TableName, id: string): Data {
  let next = { ...d, [table]: rows(d, table).filter((x) => x.id !== id) } as Data
  for (const [child, fk] of CHILDREN[table] ?? []) {
    for (const c of rows(next, child).filter((x) => x[fk] === id)) next = dropRow(next, child, c.id)
  }
  return next
}

export function StoreProvider({ uid, email, children }: { uid: string; email: string; children: ReactNode }) {
  const [data, setData] = useState<Data>(() => {
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey(uid)) || 'null')
      if (c && c.settings) return { ...emptyData(uid), ...c }
    } catch { /* caché dañada: se ignora */ }
    return emptyData(uid)
  })
  const [loading, setLoading] = useState(true)
  const [online, setOnline] = useState(navigator.onLine)
  const [pending, setPending] = useState(0)
  const [error, setError] = useState('')
  const dataRef = useRef(data)
  useEffect(() => { dataRef.current = data }, [data])

  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(cacheKey(uid), JSON.stringify(data)) } catch { /* sin espacio */ }
    }, 300)
    return () => clearTimeout(t)
  }, [data, uid])

  const load = useCallback(async () => {
    try {
      let s = await supabase.from('ros_settings').select('*').eq('user_id', uid).maybeSingle()
      if (s.error) throw s.error
      if (!s.data) {
        const seeded = await supabase.rpc('/* no seed */')
        if (seeded.error) throw seeded.error
        s = await supabase.from('ros_settings').select('*').eq('user_id', uid).maybeSingle()
        if (s.error) throw s.error
      }
      const res = await Promise.all(TABLES.map((t) => supabase.from(t).select('*').limit(20000)))
      const next = emptyData(uid)
      next.settings = { ...next.settings, ...(s.data as Settings) }
      res.forEach((r, i) => {
        if (r.error) throw r.error
        ;(next as unknown as Record<string, unknown>)[TABLES[i]] = r.data
      })
      setData(next)
      setOnline(true)
      setError((e) => (e.startsWith('No se pudieron cargar') ? '' : e))
    } catch (e) {
      console.error(e)
      if (navigator.onLine) setError('No se pudieron cargar los datos. Se muestra lo último guardado.')
      else setOnline(false)
    } finally {
      setLoading(false)
    }
  }, [uid])

  useEffect(() => {
    void load()
    const on = () => { setOnline(true); void load() }
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    const vis = () => { if (document.visibilityState === 'visible' && navigator.onLine) void load() }
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [load])

  // Filas con un guardado propio en curso (o recién terminado). Mientras tanto se ignoran los avisos de
  // Realtime de esa fila —pueden ser el eco atrasado de un guardado anterior y pisarían el valor nuevo—
  // y al terminar se vuelve a leer la fila desde la nube.
  const writing = useRef(new Map<string, { n: number; until: number; timer?: ReturnType<typeof setTimeout> }>())
  const isWriting = useCallback((key: string) => {
    const w = writing.current.get(key)
    return !!w && (w.n > 0 || Date.now() < w.until)
  }, [])
  const refetchLater = useCallback((key: string) => {
    const w = writing.current.get(key)
    if (!w) return
    const tick = async () => {
      if (isWriting(key)) { w.timer = setTimeout(tick, 600); return }
      writing.current.delete(key)
      const [table, id] = key.split(':')
      if (table === 'ros_settings') {
        const r = await supabase.from('ros_settings').select('*').eq('user_id', uid).maybeSingle()
        if (r.data && !isWriting(key)) setData((d) => ({ ...d, settings: { ...d.settings, ...(r.data as Settings) } }))
        return
      }
      const r = await supabase.from(table as TableName).select('*').eq('id', id).maybeSingle()
      if (r.error || isWriting(key)) return
      setData((d) => {
        const list = rows(d, table as TableName)
        if (!r.data) return dropRow(d, table as TableName, id)
        return { ...d, [table]: list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? (r.data as AnyRow) : x)) : [...list, r.data as AnyRow] }
      })
    }
    clearTimeout(w.timer)
    w.timer = setTimeout(tick, 1200)
  }, [uid, isWriting])

  // Sincronización en vivo: cualquier cambio hecho en otro aparato llega por Realtime.
  useEffect(() => {
    let ch = supabase.channel(`dos-${uid}`)
    for (const table of ['ros_settings', ...TABLES]) {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, (p) => {
        const anyRow = (p.eventType === 'DELETE' ? p.old : p.new) as AnyRow
        if (isWriting(`${table}:${table === 'ros_settings' ? '' : anyRow.id}`)) return
        setData((d) => {
          if (table === 'ros_settings') {
            if (p.eventType === 'DELETE') return d
            const row = p.new as unknown as Settings
            return row.user_id === uid ? { ...d, settings: { ...d.settings, ...row } } : d
          }
          const t = table as TableName
          const list = rows(d, t)
          if (p.eventType === 'DELETE') {
            const id = (p.old as AnyRow).id
            return list.some((r) => r.id === id) ? dropRow(d, t, id) : d
          }
          const row = p.new as AnyRow
          if (row.user_id !== uid) return d
          const i = list.findIndex((r) => r.id === row.id)
          return { ...d, [t]: i >= 0 ? list.map((r) => (r.id === row.id ? row : r)) : [...list, row] }
        })
      })
    }
    ch.subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [uid, isWriting])

  const run = useCallback(async (optimistic: (d: Data) => Data, op: () => PromiseLike<{ error: { message: string } | null }>, key?: string) => {
    if (!navigator.onLine) {
      setOnline(false)
      setError('Sin conexión: el cambio no se guardó. Vuelve a intentarlo cuando tengas internet.')
      return false
    }
    const w = key ? writing.current.get(key) ?? { n: 0, until: 0 } : null
    if (key && w) { w.n++; writing.current.set(key, w) }
    setData(optimistic)
    setPending((x) => x + 1)
    try {
      const { error } = await op()
      if (error) throw new Error(error.message)
      return true
    } catch (e) {
      console.error(e)
      setError('No se pudo guardar: ' + (e instanceof Error ? e.message : 'error desconocido'))
      void load()
      return false
    } finally {
      if (key && w) { w.n--; w.until = Date.now() + 1000; refetchLater(key) }
      setPending((x) => x - 1)
    }
  }, [load, refetchLater])

  const store = useMemo<Store>(() => ({
    uid, email, data, loading, online, pending, error,
    clearError: () => setError(''),
    reload: load,
    insert: async (table, row) => {
      const full = { id: crypto.randomUUID(), user_id: uid, ...(NO_CREATED.includes(table) ? {} : { created_at: new Date().toISOString() }), ...row } as AnyRow
      const key = `${table}:${full.id}`
      const ok = await run(
        (d) => ({ ...d, [table]: [...rows(d, table), full] }),
        () => supabase.from(table).insert(full as never).select().single().then((r) => {
          if (r.data) setData((d) => ({ ...d, [table]: rows(d, table).map((x) => (x.id === full.id ? { ...(r.data as AnyRow), ...x } : x)) }))
          return r
        }),
        key,
      )
      return ok ? ((rows(dataRef.current, table).find((x) => x.id === full.id) ?? full) as never) : null
    },
    insertMany: (table, list) => {
      const full = list.map((r) => ({ id: crypto.randomUUID(), user_id: uid, ...r })) as AnyRow[]
      if (!full.length) return Promise.resolve(true)
      return run((d) => ({ ...d, [table]: [...rows(d, table), ...full] }), () => supabase.from(table).insert(full as never).then((r) => { void load(); return r }))
    },
    update: (table, id, patch) => run(
      (d) => ({ ...d, [table]: rows(d, table).map((x) => (x.id === id ? { ...x, ...patch } : x)) }),
      () => supabase.from(table).update(patch as never).eq('id', id),
      `${table}:${id}`,
    ),
    remove: (table, id) => run((d) => dropRow(d, table, id), () => supabase.from(table).delete().eq('id', id), `${table}:${id}`),
    setSettings: (patch) => run(
      (d) => ({ ...d, settings: { ...d.settings, ...patch } }),
      () => supabase.from('ros_settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('user_id', uid),
      'ros_settings:',
    ),
  }), [uid, email, data, loading, online, pending, error, load, run])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
