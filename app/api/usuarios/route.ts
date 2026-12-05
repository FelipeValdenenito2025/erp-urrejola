import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Cliente con permisos de admin (service role)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const ADMIN_EMAIL = 'fvaldebenito@aacadvisory.cl'

// Solo el administrador principal puede usar esta API.
async function verificarAdmin(req: NextRequest): Promise<boolean> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return false
  const { data, error } = await supabaseAdmin.auth.getUser(token)
  return !error && data.user?.email === ADMIN_EMAIL
}

export async function GET(req: NextRequest) {
  try {
    if (!(await verificarAdmin(req))) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
    if (error) throw error

    const lista = users.map(u => ({
      id:              u.id,
      email:           u.email,
      created_at:      u.created_at,
      last_sign_in:    u.last_sign_in_at,
      confirmed:       !!u.confirmed_at,
      banned:          u.banned_until ? new Date(u.banned_until) > new Date() : false,
      puede_facturas:  u.app_metadata?.puede_enviar_facturas === true,
    }))

    return NextResponse.json({ users: lista })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await verificarAdmin(req))) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { action, email, userId, password, puedeFacturas } = await req.json()

    // Crear usuario con contraseña definida por el admin (no se envía ningún correo)
    if (action === 'create') {
      if (!email || !password) {
        return NextResponse.json({ error: 'Email y contraseña son obligatorios.' }, { status: 400 })
      }
      if (String(password).length < 8) {
        return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 })
      }
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { puede_enviar_facturas: !!puedeFacturas, debe_cambiar_password: true },
      })
      if (error) throw error
      return NextResponse.json({ success: true, user: data.user })
    }

    // Cambiar contraseña de un usuario existente
    if (action === 'set_password') {
      if (!password || String(password).length < 8) {
        return NextResponse.json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, { status: 400 })
      }
      const { data: actual, error: errGet } = await supabaseAdmin.auth.admin.getUserById(userId)
      if (errGet) throw errGet
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        password,
        app_metadata: { ...(actual.user?.app_metadata || {}), debe_cambiar_password: true },
      })
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    // Permitir / quitar el botón de enviar facturas
    if (action === 'set_permiso_facturas') {
      const { data: actual, error: errGet } = await supabaseAdmin.auth.admin.getUserById(userId)
      if (errGet) throw errGet
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        app_metadata: { ...(actual.user?.app_metadata || {}), puede_enviar_facturas: !!puedeFacturas },
      })
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    if (action === 'delete') {
      if (email === ADMIN_EMAIL) {
        return NextResponse.json({ error: 'No puedes eliminar al administrador principal.' }, { status: 400 })
      }
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    if (action === 'ban') {
      if (email === ADMIN_EMAIL) {
        return NextResponse.json({ error: 'No puedes desactivar al administrador principal.' }, { status: 400 })
      }
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: '87600h' // 10 años = desactivado
      })
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    if (action === 'unban') {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: 'none'
      })
      if (error) throw error
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
