'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [listo, setListo] = useState(false)
  const [sesionLista, setSesionLista] = useState(false)

  const [enlaceInvalido, setEnlaceInvalido] = useState(false)

  useEffect(() => {
    // El enlace trae el token en la URL; Supabase lo convierte en sesión al cargar.
    // El evento PASSWORD_RECOVERY puede dispararse antes de suscribirnos, por eso
    // también revisamos la sesión directamente y damos un plazo antes de marcar error.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setSesionLista(true)
      }
    })

    const revisar = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) setSesionLista(true)
    }
    revisar()
    const t1 = setTimeout(revisar, 1500)
    const t2 = setTimeout(() => setEnlaceInvalido(true), 6000)

    return () => { subscription.unsubscribe(); clearTimeout(t1); clearTimeout(t2) }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setError('Error al actualizar la contraseña. Intenta solicitar un nuevo enlace.')
    } else {
      setListo(true)
      setTimeout(() => router.replace('/login'), 3000)
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f4f6f9 0%, #e8ecf0 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: "'Segoe UI', sans-serif"
    }}>
      <div style={{ width: '100%', maxWidth: '420px', padding: '0 20px' }}>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '60px', height: '60px', borderRadius: '16px',
            background: '#003366', display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center', marginBottom: '16px'
          }}>
            <span style={{ color: 'white', fontSize: '24px', fontWeight: 'bold' }}>U</span>
          </div>
          <h1 style={{ color: '#003366', fontSize: '24px', fontWeight: '700', margin: '0 0 4px' }}>
            Nueva contraseña
          </h1>
          <p style={{ color: '#6c757d', fontSize: '14px', margin: 0 }}>
            ERP Urrejola
          </p>
        </div>

        <div style={{
          background: 'white', borderRadius: '16px', padding: '32px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)', border: '1px solid #e9ecef'
        }}>
          {listo ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
              <h3 style={{ color: '#003366', marginBottom: '8px' }}>¡Contraseña actualizada!</h3>
              <p style={{ color: '#6c757d', fontSize: '14px' }}>
                Redirigiendo al login en unos segundos...
              </p>
            </div>
          ) : !sesionLista && enlaceInvalido ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚠️</div>
              <p style={{ color: '#6c757d', fontSize: '14px', marginBottom: '16px' }}>
                El enlace no es válido o ya venció. Solicita uno nuevo desde el login.
              </p>
              <button onClick={() => router.replace('/login')}
                style={{ background: 'none', border: 'none', color: '#003366', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
                ← Ir al login
              </button>
            </div>
          ) : !sesionLista ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏳</div>
              <p style={{ color: '#6c757d', fontSize: '14px' }}>
                Verificando enlace de recuperación...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div style={{
                  background: '#fff5f5', border: '1px solid #fed7d7',
                  borderRadius: '8px', padding: '12px 16px',
                  color: '#c53030', fontSize: '14px', marginBottom: '20px'
                }}>
                  ⚠ {error}
                </div>
              )}

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                  style={{
                    width: '100%', padding: '10px 14px', fontSize: '14px',
                    border: '1px solid #d1d5db', borderRadius: '8px',
                    outline: 'none', boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                  Confirmar contraseña
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Repite la contraseña"
                  required
                  style={{
                    width: '100%', padding: '10px 14px', fontSize: '14px',
                    border: '1px solid #d1d5db', borderRadius: '8px',
                    outline: 'none', boxSizing: 'border-box'
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%', padding: '12px',
                  background: loading ? '#6b8db5' : '#003366',
                  color: 'white', border: 'none', borderRadius: '8px',
                  fontSize: '15px', fontWeight: '600',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
              >
                {loading ? 'Guardando...' : 'Guardar nueva contraseña'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
