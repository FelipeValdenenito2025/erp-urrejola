import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// El usuario ya cambió su contraseña temporal: quitar la marca "debe cambiar".
export async function POST(req: NextRequest) {
  try {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { data, error } = await supabaseAdmin.auth.getUser(token)
    if (error || !data.user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { error: errUpd } = await supabaseAdmin.auth.admin.updateUserById(data.user.id, {
      app_metadata: { ...(data.user.app_metadata || {}), debe_cambiar_password: false },
    })
    if (errUpd) throw errUpd
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
