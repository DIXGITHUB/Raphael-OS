import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Field } from '../ui'

export default function Auth() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
    if (error) setErr(/invalid/i.test(error.message) ? 'El correo o la contraseña no calzan. Revisa y prueba de nuevo.' : /fetch|network/i.test(error.message) ? 'No hay internet. Conéctate y prueba de nuevo.' : error.message)
    setBusy(false)
  }
  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <img className="avatar" src="/avatar.png" width={84} height={84} alt="" />
        <div><h1>Raphael OS</h1><p className="muted">Tu vida ordenada en un solo lugar</p></div>
        <Field label="Correo"><input className="in" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" /></Field>
        <Field label="Contraseña" hint="Es la misma cuenta que usas en Tus Peluditos OS."><input className="in" type="password" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
        {err && <div className="msg bad" role="alert">{err}</div>}
        <button className="btn lg" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}
