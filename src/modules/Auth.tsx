import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Field, Seg } from '../ui'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(''); setInfo('')
    const cleanEmail = email.trim()
    if (mode === 'signup') {
      if (pass.length < 6) {
        setErr('La contraseña debe tener al menos 6 caracteres.')
        setBusy(false)
        return
      }
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password: pass })
      if (error) {
        setErr(/already registered/i.test(error.message)
          ? 'Ese correo ya tiene cuenta. Cambia a "Entrar" para iniciar sesión.'
          : /fetch|network/i.test(error.message)
            ? 'No hay internet. Conéctate y prueba de nuevo.'
            : error.message)
      } else if (!data.session) {
        setInfo('Cuenta creada. Revisa tu correo para confirmar el enlace y luego entra aquí.')
        setMode('login')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password: pass })
      if (error) {
        setErr(/invalid/i.test(error.message)
          ? 'Correo o contraseña incorrectos. Si es tu primera vez, toca "Crear cuenta".'
          : /confirm/i.test(error.message)
            ? 'Falta confirmar tu correo. Revisa tu bandeja de entrada.'
            : /fetch|network/i.test(error.message)
              ? 'No hay internet. Conéctate y prueba de nuevo.'
              : error.message)
      }
    }
    setBusy(false)
  }

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <img className="avatar" src="./avatar.jpg" width={84} height={84} alt="Raphael OS" />
        <div>
          <h1>Raphael OS</h1>
          <p className="muted">Tu vida ordenada en un solo lugar</p>
        </div>
        <Seg
          value={mode}
          onChange={(v) => { setMode(v as 'login' | 'signup'); setErr(''); setInfo('') }}
          label="Modo de acceso"
          options={[{ id: 'login', label: 'Entrar' }, { id: 'signup', label: 'Crear cuenta' }]}
        />
        <Field label="Correo">
          <input className="in" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" />
        </Field>
        <Field label="Contraseña" hint={mode === 'signup' ? 'Mínimo 6 caracteres.' : undefined}>
          <input className="in" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={mode === 'signup' ? 6 : undefined} value={pass} onChange={(e) => setPass(e.target.value)} />
        </Field>
        {err && <div className="msg bad" role="alert">{err}</div>}
        {info && <div className="msg" role="status">{info}</div>}
        <button className="btn lg" disabled={busy}>
          {busy ? (mode === 'signup' ? 'Creando cuenta…' : 'Entrando…') : (mode === 'signup' ? 'Crear cuenta' : 'Entrar')}
        </button>
      </form>
    </div>
  )
}
