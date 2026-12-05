'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

// Pantalla obligatoria al primer ingreso con contraseña temporal.
export default function CambiarPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.replace('/login')
      else setEmail(session.user.email || '')
    })
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return }

    setLoading(true)
    const { error: errUpd } = await supabase.auth.updateUser({ password })
    if (errUpd) {
      setError(errUpd.message.includes('different')
        ? 'La nueva contraseña debe ser distinta a la temporal.'
        : 'No se pudo actualizar la contraseña. Intenta nuevamente.')
      setLoading(false)
      return
    }

    const { data: { session } } = await supabase.auth.getSession()
    await fetch('/api/password-cambiada', {
      method: 'POST',
      headers: { Authorization: `Bearer ${session?.access_token || ''}` },
    })
    await supabase.auth.refreshSession() // actualiza la marca en la sesión
    window.location.href = '/'
  }

  const inputStyle = {
    width: '100%', padding: '10px 14px', fontSize: '14px',
    border: '1px solid #d1d5db', borderRadius: '8px',
    outline: 'none', boxSizing: 'border-box' as const, color: '#111',
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'linear-gradient(135deg, #f4f6f9 0%, #e8ecf0 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Segoe UI', sans-serif",
    }}>
      <div style={{ width: '100%', maxWidth: '420px', padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ color: '#003366', fontSize: '24px', fontWeight: 700, margin: '0 0 4px' }}>Elige tu contraseña</h1>
          <p style={{ color: '#6c757d', fontSize: '14px', margin: 0 }}>
            {email ? `${email} · ` : ''}Por seguridad, debes reemplazar la contraseña temporal.
          </p>
        </div>
        <div style={{ background: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', border: '1px solid #e9ecef' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ background: '#fff5f5', border: '1px solid #fed7d7', borderRadius: '8px', padding: '12px 16px', color: '#c53030', fontSize: '14px', marginBottom: '20px' }}>
                ⚠ {error}
              </div>
            )}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Nueva contraseña</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" required autoComplete="new-password" style={inputStyle} />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>Confirmar contraseña</label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repite la contraseña" required autoComplete="new-password" style={inputStyle} />
            </div>
            <button type="submit" disabled={loading}
              style={{ width: '100%', padding: '12px', background: loading ? '#6b8db5' : '#003366', color: 'white', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Guardando...' : 'Guardar y continuar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
