import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://erp-02-two.vercel.app'

// Recuperación de contraseña: genera el enlace con Supabase y lo envía por Resend
// (no depende del SMTP de Supabase, que solo permite correos de prueba).
// Siempre responde OK para no revelar qué correos existen.
export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Correo requerido' }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: email.trim().toLowerCase(),
      options: { redirectTo: `${SITE_URL}/reset-password` },
    })

    if (error || !data?.properties?.action_link) {
      console.warn('recuperar-password: no se generó enlace', error?.message)
      return NextResponse.json({ success: true })
    }

    const link = data.properties.action_link
    const { error: errMail } = await resend.emails.send({
      from: 'ERP Urrejola <erp@aacadvisory.cl>',
      to: email.trim().toLowerCase(),
      subject: 'Restablecer tu contraseña — ERP Urrejola',
      html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;color:#333">
          <div style="background:#003366;padding:20px 28px;border-radius:12px 12px 0 0;text-align:center">
            <h1 style="color:white;margin:0;font-size:20px">Restablecer contraseña</h1>
            <p style="color:rgba(255,255,255,0.7);margin:6px 0 0;font-size:14px">ERP Urrejola</p>
          </div>
          <div style="background:white;padding:28px;border:1px solid #e9ecef;border-top:none;border-radius:0 0 12px 12px">
            <p style="font-size:14px;line-height:1.6">Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el botón para elegir una nueva:</p>
            <p style="text-align:center;margin:28px 0">
              <a href="${link}" style="background:#003366;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">Elegir nueva contraseña</a>
            </p>
            <p style="font-size:12px;color:#6c757d;line-height:1.6">El enlace vence en 1 hora y solo puede usarse una vez. Si no lo solicitaste, ignora este correo: tu contraseña no cambiará.</p>
          </div>
        </div>
      `,
    })
    if (errMail) console.error('recuperar-password: error Resend', errMail)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('recuperar-password:', error)
    return NextResponse.json({ error: 'No se pudo procesar la solicitud.' }, { status: 500 })
  }
}
