import { NextRequest, NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import {
  AllowedProspectAction,
  PROSPECT_COOLDOWN_DAYS,
  verifyProspectActionToken,
} from "@/lib/growth-digest"

export const dynamic = "force-dynamic"

const ACTION_LABELS: Record<AllowedProspectAction, { label: string; color: string; desc: string }> = {
  contactado: {
    label: "Contactado",
    color: "#0f172a",
    desc: `Se registrará la fecha de contacto hoy y no te lo volveremos a sugerir por ${PROSPECT_COOLDOWN_DAYS} días.`,
  },
  en_conversacion: {
    label: "En Conversación",
    color: "#4f46e5",
    desc: "Se marcará como conversación activa y actualizará la fecha de último contacto.",
  },
  pausado: {
    label: "Pausado",
    color: "#64748b",
    desc: "Dejará de aparecer en los radares semanales hasta que decidas reactivarlo.",
  },
  descartado: {
    label: "Descartado",
    color: "#dc2626",
    desc: "Quedará descartado permanentemente del radar semanal.",
  },
}

function getAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (u, options) => fetch(u, { ...options, cache: "no-store" }) },
  })
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function renderHtmlPage(title: string, bodyHtml: string, status = 200) {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0; padding:24px 16px; background:#f1f5f9; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#0f172a; display:flex; align-items:center; justify-content:center; min-height:100vh; box-sizing:border-box;">
  <div style="width:100%; max-width:460px; background:#ffffff; border-radius:24px; border:1px solid #e2e8f0; box-shadow:0 12px 30px -8px rgba(15,23,42,0.12); padding:28px;">
    ${bodyHtml}
  </div>
</body>
</html>`
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  })
}

/**
 * GET: Solo valida firma HMAC + expiración y renderiza pantalla de confirmación con botón POST.
 * NUNCA muta la base de datos en GET (protege contra pre-fetch / escáneres de enlaces de Gmail/Outlook).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id") || ""
  const action = searchParams.get("action") || ""
  const exp = Number(searchParams.get("exp") || "0")
  const sig = searchParams.get("sig") || ""

  const check = verifyProspectActionToken({ id, action, exp, sig })
  if (!check.valid) {
    return renderHtmlPage(
      "Enlace inválido o expirado",
      `
        <div style="font-size:11px; font-weight:900; color:#dc2626; text-transform:uppercase; letter-spacing:1px;">Enlace no válido</div>
        <h1 style="margin:8px 0 10px; font-size:20px; font-weight:900;">No se puede procesar esta acción</h1>
        <p style="margin:0; font-size:14px; color:#475569; line-height:1.5;">${escapeHtml(check.reason || "Firma inválida o enlace vencido.")}</p>
      `,
      400
    )
  }

  const supabase = getAdminSupabaseClient()
  const { data: prospect, error } = await supabase
    .from("crm_prospects")
    .select("id, nombre_agencia, canal_contacto, estado")
    .eq("id", id)
    .maybeSingle()

  if (error || !prospect) {
    return renderHtmlPage(
      "Prospecto no encontrado",
      `
        <div style="font-size:11px; font-weight:900; color:#dc2626; text-transform:uppercase; letter-spacing:1px;">No encontrado</div>
        <h1 style="margin:8px 0 10px; font-size:20px; font-weight:900;">El prospecto ya no existe</h1>
        <p style="margin:0; font-size:14px; color:#475569;">No se encontró el registro en <code>crm_prospects</code>.</p>
      `,
      404
    )
  }

  const meta = ACTION_LABELS[action as AllowedProspectAction]

  return renderHtmlPage(
    `Confirmar: ${prospect.nombre_agencia}`,
    `
      <div style="font-size:10px; font-weight:900; color:#4f46e5; text-transform:uppercase; letter-spacing:1.2px;">🎯 Radar Comercial B2B</div>
      <h1 style="margin:8px 0 4px; font-size:21px; font-weight:900; color:#0f172a;">${escapeHtml(prospect.nombre_agencia)}</h1>
      <p style="margin:0 0 16px; font-size:12px; color:#64748b; font-weight:600;">${escapeHtml(prospect.canal_contacto)} · Estado actual: <strong>${escapeHtml(prospect.estado)}</strong></p>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:14px; margin-bottom:20px;">
        <div style="font-size:11px; font-weight:800; color:#475569; text-transform:uppercase;">Nuevo estado a aplicar</div>
        <div style="font-size:18px; font-weight:900; color:${meta.color}; margin-top:4px;">${escapeHtml(meta.label)}</div>
        <p style="margin:6px 0 0; font-size:12px; color:#64748b; line-height:1.45;">${escapeHtml(meta.desc)}</p>
      </div>

      <form method="POST" action="/api/growth/prospect-action" style="margin:0;">
        <input type="hidden" name="id" value="${escapeHtml(id)}" />
        <input type="hidden" name="action" value="${escapeHtml(action)}" />
        <input type="hidden" name="exp" value="${escapeHtml(String(exp))}" />
        <input type="hidden" name="sig" value="${escapeHtml(sig)}" />
        <button type="submit" style="width:100%; padding:14px 18px; border:none; border-radius:14px; background:${meta.color}; color:#ffffff; font-size:14px; font-weight:900; text-transform:uppercase; letter-spacing:0.8px; cursor:pointer;">
          Confirmar cambio a &ldquo;${escapeHtml(meta.label)}&rdquo;
        </button>
      </form>
      <p style="margin:12px 0 0; font-size:11px; color:#94a3b8; text-align:center;">Podés cerrar esta pestaña si no querés modificar nada.</p>
    `
  )
}

/**
 * POST: Re-valida HMAC (timingSafeEqual + expiración 14 días) y aplica la mutación en crm_prospects.
 */
export async function POST(request: NextRequest) {
  let id = ""
  let action = ""
  let exp = 0
  let sig = ""

  const contentType = request.headers.get("content-type") || ""
  if (contentType.includes("application/json")) {
    const body = await request.json()
    id = String(body?.id || "")
    action = String(body?.action || "")
    exp = Number(body?.exp || 0)
    sig = String(body?.sig || "")
  } else {
    const form = await request.formData()
    id = String(form.get("id") || "")
    action = String(form.get("action") || "")
    exp = Number(form.get("exp") || 0)
    sig = String(form.get("sig") || "")
  }

  const check = verifyProspectActionToken({ id, action, exp, sig })
  if (!check.valid) {
    return renderHtmlPage(
      "Acción rechazada",
      `
        <div style="font-size:11px; font-weight:900; color:#dc2626; text-transform:uppercase; letter-spacing:1px;">No autorizado</div>
        <h1 style="margin:8px 0 10px; font-size:20px; font-weight:900;">Token inválido o expirado</h1>
        <p style="margin:0; font-size:14px; color:#475569;">${escapeHtml(check.reason || "No se pudo verificar la firma.")}</p>
      `,
      400
    )
  }

  const typedAction = action as AllowedProspectAction
  const nowIso = new Date().toISOString()
  const updatePayload: Record<string, any> = {
    estado: typedAction,
    updated_at: nowIso,
  }
  if (typedAction === "contactado" || typedAction === "en_conversacion") {
    updatePayload.ultimo_contacto_at = nowIso
  }

  const supabase = getAdminSupabaseClient()
  const { data: updated, error } = await supabase
    .from("crm_prospects")
    .update(updatePayload)
    .eq("id", id)
    .select("id, nombre_agencia, estado")
    .single()

  if (error || !updated) {
    return renderHtmlPage(
      "Error al actualizar",
      `
        <div style="font-size:11px; font-weight:900; color:#dc2626; text-transform:uppercase; letter-spacing:1px;">Error</div>
        <h1 style="margin:8px 0 10px; font-size:20px; font-weight:900;">No se pudo actualizar el prospecto</h1>
        <p style="margin:0; font-size:14px; color:#475569;">${escapeHtml(error?.message || "Registro no encontrado.")}</p>
      `,
      500
    )
  }

  const meta = ACTION_LABELS[typedAction]
  return renderHtmlPage(
    "Estado actualizado",
    `
      <div style="width:44px; height:44px; border-radius:14px; background:#dcfce7; color:#15803d; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:900; margin-bottom:14px;">✓</div>
      <div style="font-size:10px; font-weight:900; color:#15803d; text-transform:uppercase; letter-spacing:1.2px;">Actualizado correctamente</div>
      <h1 style="margin:6px 0 8px; font-size:21px; font-weight:900; color:#0f172a;">${escapeHtml(updated.nombre_agencia)}</h1>
      <p style="margin:0; font-size:14px; color:#334155; line-height:1.5;">
        Pasó a estado <strong style="color:${meta.color};">${escapeHtml(meta.label)}</strong>. ${escapeHtml(meta.desc)}
      </p>
      <p style="margin:18px 0 0; font-size:11px; color:#94a3b8;">Ya podés cerrar esta ventana.</p>
    `
  )
}
