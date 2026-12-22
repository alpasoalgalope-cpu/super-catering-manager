import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { Resend } from "resend"

function getEmailSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (u, options) => fetch(u, { ...options, cache: "no-store" })
    }
  })
}

interface SendEmailParams {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
  from?: string
  cc?: string[]
  bcc?: string[]
}

export function resolveSender(fromArg?: string): string {
  const verifiedEmail = "ventas@viandas-regreso.com.ar"
  const defaultDisplayName = "Viandas Regreso"
  const defaultSender = `${defaultDisplayName} <${verifiedEmail}>`

  const envFrom = (process.env.EMAIL_FROM || "").trim().replace(/^['"]|['"]$/g, "")
  let chosen = fromArg && !fromArg.includes("alpaso.algalope@gmail.com") ? fromArg : (envFrom || defaultSender)

  if (!chosen.includes("@")) {
    const displayName = chosen || defaultDisplayName
    chosen = `${displayName} <${verifiedEmail}>`
  } else if (!chosen.includes("<")) {
    chosen = `${defaultDisplayName} <${chosen}>`
  }

  if (chosen.includes("@gmail.com")) {
    chosen = defaultSender
  }

  return chosen
}

export async function sendEmail({ to, subject, html, replyTo, from, cc, bcc }: SendEmailParams) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim()

  if (!apiKey) {
    console.error("[Email Error] No se encontró RESEND_API_KEY en las variables de entorno.")
    return { success: false, error: "Credenciales de Resend no configuradas (RESEND_API_KEY)" }
  }

  const fromEmail = resolveSender(from)
  const replyToEmail = replyTo || process.env.SUPPORT_EMAIL || process.env.EMAIL_REPLY_TO || "alpaso.algalope@gmail.com"
  const toList = Array.isArray(to) ? to : [to]

  const cleanCc = cc && cc.length > 0 ? cc : undefined
  const cleanBcc = bcc && bcc.length > 0 ? bcc : undefined

  try {
    const resend = new Resend(apiKey)

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: toList,
      subject,
      html,
      replyTo: replyToEmail,
      cc: cleanCc,
      bcc: cleanBcc
    })

    if (error) {
      console.error("[Resend API Error]", error)
      return { success: false, error: error.message || "Error al enviar correo vía Resend" }
    }

    console.log(`[Resend Success] Email enviado a ${toList.join(', ')} (ID: ${data?.id})`)
    return { success: true, provider: "resend", id: data?.id }
  } catch (resendErr: any) {
    console.error("[Resend Error]", resendErr)
    return { success: false, error: resendErr?.message || "Error al enviar correo por Resend" }
  }
}

export function generateOrderConfirmationHtml(order: {
  id: string
  customer_name: string
  event_title: string
  travel_date: string
  bus_identifier?: string | null
  total_amount: number
  combos: { name: string; qty: number; unit_price: number; subtotal: number }[]
}) {
  const shortId = order.id.slice(0, 8).toUpperCase()
  const formattedTotal = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(order.total_amount)
  const formattedDate = order.travel_date ? new Date(order.travel_date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) : "Fecha a confirmar"
  const busName = order.bus_identifier?.trim() || "Sin especificar / A coordinar"

  const combosRows = order.combos
    .filter(c => c.qty > 0)
    .map(c => `
      <tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #1e293b; font-weight: 600;">
          ${c.qty}x ${c.name}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #475569; text-align: right; font-weight: 700;">
          ${new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(c.subtotal)}
        </td>
      </tr>
    `).join("")

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmación de Pedido #${shortId}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); border: 1px solid #e2e8f0;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); padding: 36px 32px; text-align: center;">
              <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); color: #ffffff; font-size: 10px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; padding: 6px 14px; border-radius: 9999px; margin-bottom: 12px;">
                SUPER CATERING
              </span>
              <h1 style="color: #ffffff; font-size: 26px; font-weight: 900; font-style: italic; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: -0.5px;">
                ¡Tu Pedido está Confirmado!
              </h1>
              <p style="color: #c7d2fe; font-size: 14px; margin: 0; font-weight: 500;">
                Orden #${shortId} • Pago Acreditado
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px;">
              <p style="font-size: 16px; color: #334155; margin: 0 0 24px 0; line-height: 1.5;">
                Hola <strong style="color: #0f172a;">${order.customer_name}</strong>, recibimos tu pago correctamente. Acá tenés todos los detalles de tu compra:
              </p>

              <!-- Event & Travel Info Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 24px; padding: 16px;">
                <tr>
                  <td>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="font-size: 11px; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 4px;">
                          Evento / Show
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 16px; color: #0f172a; font-weight: 900; text-transform: uppercase; padding-bottom: 12px;">
                          ${order.event_title}
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 11px; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 4px;">
                          Fecha de Viaje
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 14px; color: #334155; font-weight: 700; text-transform: capitalize;">
                          ${formattedDate}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- HIGHLIGHTED MICRO / COORDINADOR BOX -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%); border: 2px solid #818cf8; border-radius: 18px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <span style="font-size: 11px; color: #4338ca; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; display: block; margin-bottom: 6px;">
                      🚌 UNIDAD / COORDINADOR ASIGNADO
                    </span>
                    <span style="font-size: 22px; color: #1e1b4b; font-weight: 900; text-transform: uppercase; display: block; letter-spacing: -0.5px;">
                      ${busName}
                    </span>
                  </td>
                </tr>
              </table>

              <!-- Combos Breakdown -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 24px; overflow: hidden;">
                <thead>
                  <tr style="background-color: #f1f5f9;">
                    <th align="left" style="padding: 12px 16px; font-size: 11px; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 1px;">
                      Detalle del Combo
                    </th>
                    <th align="right" style="padding: 12px 16px; font-size: 11px; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 1px;">
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  ${combosRows}
                  <tr style="background-color: #f8fafc;">
                    <td style="padding: 16px; font-size: 15px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                      TOTAL ABONADO
                    </td>
                    <td style="padding: 16px; font-size: 18px; font-weight: 900; color: #059669; text-align: right;">
                      ${formattedTotal}
                    </td>
                  </tr>
                </tbody>
              </table>

              <!-- MANDATORY CORRECTION NOTICE -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fffbeb; border: 1px solid #fef3c7; border-left: 4px solid #f59e0b; border-radius: 12px; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 16px;">
                    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #92400e; font-weight: 600;">
                      ⚠️ <strong>Aviso importante:</strong> Si hay un error en la unidad seleccionada, tenés tiempo de corregirlo hasta las 23:00 hs del día previo al evento escribiendo a <a href="mailto:alpaso.algalope@gmail.com" style="color: #92400e; font-weight: 800; text-decoration: underline;">alpaso.algalope@gmail.com</a> o respondiendo a este correo.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 0 0 8px 0; text-align: center;">
                ¡Gracias por confiar en nosotros y que disfrutes el viaje!
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center;">
              <p style="font-size: 11px; color: #94a3b8; margin: 0 0 6px 0; font-weight: 600;">
                Super Catering Manager • Logística Gastronómica de Eventos
              </p>
              <p style="font-size: 10px; color: #cbd5e1; margin: 0;">
                Este es un comprobante de compra generado automáticamente. Para consultas o modificaciones, escribinos a <a href="mailto:alpaso.algalope@gmail.com" style="color: #64748b; font-weight: 700; text-decoration: underline;">alpaso.algalope@gmail.com</a>.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

export async function sendOrderConfirmationEmail(orderId: string, options?: { force?: boolean }) {
  try {
    const supabase = getEmailSupabaseClient()

    // 1. Fetch order details with customer and store
    const { data: order, error } = await supabase
      .from("online_orders")
      .select(`
        *,
        online_customers (
          id,
          full_name,
          email,
          phone
        ),
        online_store_events (
          id,
          title,
          slug,
          events_master (
            show_name,
            event_date
          )
        )
      `)
      .eq("id", orderId)
      .single()

    if (error || !order) {
      console.error("[Email Dispatcher] Order not found:", orderId, error)
      return { success: false, error: "Pedido no encontrado" }
    }

    const customerEmail = order.online_customers?.email
    if (!customerEmail) {
      console.warn("[Email Dispatcher] No email for customer in order:", orderId)
      return { success: false, error: "El cliente no posee email registrado" }
    }

    // 2. Anti-duplicate check
    // Check if email was already sent (unless force is set)
    const isAlreadySent = order.confirmation_email_sent === true || 
                          (order.mp_detail && order.mp_detail.includes("email_sent"))

    if (isAlreadySent && !options?.force) {
      console.log(`[Email Dispatcher] Email already sent for order ${orderId}. Skipping.`)
      return { success: true, skipped: true, message: "Correo ya enviado previamente" }
    }

    // 3. Prepare order items (prefer flexible items_breakdown when present, fallback to legacy qty_*)
    const breakdownItems = Array.isArray((order as any).items_breakdown)
      ? (order as any).items_breakdown.filter((it: any) => Number(it?.qty) > 0)
      : []

    const combos =
      breakdownItems.length > 0
        ? breakdownItems.map((it: any) => {
            const q = Number(it.qty) || 0
            const uPrice = Number(it.unit_price) || 0
            return {
              name: it.name || "Producto",
              qty: q,
              unit_price: uPrice,
              subtotal: Number(it.subtotal) || q * uPrice,
            }
          })
        : [
            { name: "Combo Tradicional", qty: Number(order.qty_tradicional) || 0, unit_price: Number(order.price_trad_unit) || 0, subtotal: (Number(order.qty_tradicional) || 0) * (Number(order.price_trad_unit) || 0) },
            { name: "Combo Vegetariano", qty: Number(order.qty_vegetariano) || 0, unit_price: Number(order.price_veg_unit) || 0, subtotal: (Number(order.qty_vegetariano) || 0) * (Number(order.price_veg_unit) || 0) },
            { name: "Combo Sin TACC", qty: Number(order.qty_sintacc) || 0, unit_price: Number(order.price_sintacc_unit) || 0, subtotal: (Number(order.qty_sintacc) || 0) * (Number(order.price_sintacc_unit) || 0) },
            { name: "Combo Vegano", qty: Number(order.qty_vegano) || 0, unit_price: Number(order.price_vegan_unit) || 0, subtotal: (Number(order.qty_vegano) || 0) * (Number(order.price_vegan_unit) || 0) },
          ]

    const eventTitle = order.online_store_events?.events_master?.show_name || order.online_store_events?.title || "Evento / Viaje"
    const travelDate = order.travel_date || order.online_store_events?.events_master?.event_date || ""

    const html = generateOrderConfirmationHtml({
      id: order.id,
      customer_name: order.online_customers?.full_name || "Pasajero",
      event_title: eventTitle,
      travel_date: travelDate,
      bus_identifier: order.bus_identifier,
      total_amount: Number(order.total_amount) || 0,
      combos
    })

    const shortId = order.id.slice(0, 8).toUpperCase()
    const subject = `Confirmación de Pedido #${shortId} — ${eventTitle}`

    // 4. Send email
    const sendResult = await sendEmail({
      to: customerEmail,
      bcc: ["fschottenfeld@gmail.com"],
      subject,
      html,
      replyTo: process.env.SUPPORT_EMAIL || process.env.EMAIL_REPLY_TO || "alpaso.algalope@gmail.com"
    })

    // 5. Mark as sent in database
    const timestamp = new Date().toISOString()
    const prevDetail = order.mp_detail || ""
    const newDetail = prevDetail ? `${prevDetail} | email_sent:${timestamp}` : `email_sent:${timestamp}`

    await supabase
      .from("online_orders")
      .update({
        mp_detail: newDetail,
        updated_at: timestamp
      })
      .eq("id", orderId)

    return sendResult
  } catch (err: any) {
    console.error("[Email Dispatcher Exception]", err)
    return { success: false, error: err.message }
  }
}

export function generateOrderPendingHtml(order: {
  id: string
  customer_name: string
  event_title: string
  travel_date: string
  bus_identifier?: string | null
  total_amount: number
  combos: { name: string; qty: number; unit_price: number; subtotal: number }[]
}) {
  const shortId = order.id.slice(0, 8).toUpperCase()
  const formattedTotal = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(order.total_amount)
  const formattedDate = order.travel_date ? new Date(order.travel_date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) : "Fecha a confirmar"
  const busName = order.bus_identifier?.trim() || "Sin especificar / A coordinar"

  const combosRows = order.combos
    .filter(c => c.qty > 0)
    .map(c => `
      <tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #1e293b; font-weight: 600;">
          ${c.qty}x ${c.name}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #475569; text-align: right; font-weight: 700;">
          ${new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(c.subtotal)}
        </td>
      </tr>
    `).join("")

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pago en Proceso #${shortId}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); border: 1px solid #e2e8f0;">
          
          <!-- Header Banner (Amber/Gold for Pending) -->
          <tr>
            <td style="background: linear-gradient(135deg, #78350f 0%, #b45309 100%); padding: 36px 32px; text-align: center;">
              <span style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); color: #ffffff; font-size: 10px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; padding: 6px 14px; border-radius: 9999px; margin-bottom: 12px;">
                SUPER CATERING
              </span>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 900; font-style: italic; text-transform: uppercase; margin: 0 0 8px 0; letter-spacing: -0.5px;">
                Tu Pago está en Proceso
              </h1>
              <p style="color: #fde68a; font-size: 14px; margin: 0; font-weight: 600;">
                Orden #${shortId} • Aguardando Acreditación
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px;">
              <p style="font-size: 16px; color: #334155; margin: 0 0 20px 0; line-height: 1.5;">
                Hola <strong style="color: #0f172a;">${order.customer_name}</strong>, registramos tu pedido y tu pago se encuentra en proceso de verificación por parte de Mercado Pago.
              </p>

              <!-- Anti-duplicate Warning Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #ef4444; border-radius: 12px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px;">
                    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #991b1b; font-weight: 700;">
                      🛑 <strong>IMPORTANTE:</strong> Si ya viste el consumo en tu tarjeta o billetera virtual, <u>NO vuelvas a intentar la compra</u> para evitar pagos duplicados.
                    </p>
                    <p style="margin: 8px 0 0 0; font-size: 13px; line-height: 1.5; color: #7f1d1d;">
                      Tu orden ya está registrada con el identificador <strong>#${shortId}</strong>. En cuanto Mercado Pago nos confirme la acreditación, recibirás automáticamente tu correo de confirmación final con tu comprobante.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Event & Travel Info Card -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 24px; padding: 16px;">
                <tr>
                  <td>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="font-size: 11px; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 4px;">
                          Evento / Show
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 16px; color: #0f172a; font-weight: 900; text-transform: uppercase; padding-bottom: 12px;">
                          ${order.event_title}
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 11px; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding-bottom: 4px;">
                          Fecha de Viaje
                        </td>
                      </tr>
                      <tr>
                        <td style="font-size: 14px; color: #334155; font-weight: 700; text-transform: capitalize;">
                          ${formattedDate}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Micro Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 16px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px; text-align: center;">
                    <span style="font-size: 11px; color: #475569; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">
                      🚌 UNIDAD / COORDINADOR SELECCIONADO
                    </span>
                    <span style="font-size: 18px; color: #1e293b; font-weight: 900; text-transform: uppercase; display: block;">
                      ${busName}
                    </span>
                  </td>
                </tr>
              </table>

              <!-- Combos Breakdown -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; margin-bottom: 24px; overflow: hidden;">
                <thead>
                  <tr style="background-color: #f1f5f9;">
                    <th align="left" style="padding: 12px 16px; font-size: 11px; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 1px;">
                      Detalle de Viandas
                    </th>
                    <th align="right" style="padding: 12px 16px; font-size: 11px; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 1px;">
                      Importe
                    </th>
                  </tr>
                </thead>
                <tbody>
                  ${combosRows}
                  <tr style="background-color: #f8fafc;">
                    <td style="padding: 16px; font-size: 15px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                      MONTO A ACREDITAR
                    </td>
                    <td style="padding: 16px; font-size: 18px; font-weight: 900; color: #d97706; text-align: right;">
                      ${formattedTotal}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 0 0 8px 0; text-align: center;">
                Si tu pago fue rechazado por el banco o tenés el comprobante y querés agilizar la verificación, <strong>respondé directamente a este correo</strong>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; text-align: center;">
              <p style="font-size: 11px; color: #94a3b8; margin: 0 0 6px 0; font-weight: 600;">
                Super Catering Manager • Logística Gastronómica de Eventos
              </p>
              <p style="font-size: 10px; color: #cbd5e1; margin: 0;">
                Para cualquier consulta sobre este pedido #${shortId}, respondé a este mensaje.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

export async function sendOrderPendingEmail(orderId: string) {
  try {
    const supabase = getEmailSupabaseClient()

    const { data: order, error } = await supabase
      .from("online_orders")
      .select(`
        *,
        online_customers (
          id,
          full_name,
          email,
          phone
        ),
        online_store_events (
          id,
          title,
          slug,
          events_master (
            show_name,
            event_date
          )
        )
      `)
      .eq("id", orderId)
      .single()

    if (error || !order) return { success: false, error: "Pedido no encontrado" }

    const customerEmail = order.online_customers?.email
    if (!customerEmail) return { success: false, error: "Sin email" }

    // Check if already paid or notified
    if (order.status === "paid" || (order.mp_detail && order.mp_detail.includes("pending_email_sent"))) {
      return { success: true, skipped: true }
    }

    const pendingBreakdown = Array.isArray((order as any).items_breakdown)
      ? (order as any).items_breakdown.filter((it: any) => Number(it?.qty) > 0)
      : []

    const combos =
      pendingBreakdown.length > 0
        ? pendingBreakdown.map((it: any) => {
            const q = Number(it.qty) || 0
            const uPrice = Number(it.unit_price) || 0
            return {
              name: it.name || "Producto",
              qty: q,
              unit_price: uPrice,
              subtotal: Number(it.subtotal) || q * uPrice,
            }
          })
        : [
            { name: "Combo Tradicional", qty: Number(order.qty_tradicional) || 0, unit_price: Number(order.price_trad_unit) || 0, subtotal: (Number(order.qty_tradicional) || 0) * (Number(order.price_trad_unit) || 0) },
            { name: "Combo Vegetariano", qty: Number(order.qty_vegetariano) || 0, unit_price: Number(order.price_veg_unit) || 0, subtotal: (Number(order.qty_vegetariano) || 0) * (Number(order.price_veg_unit) || 0) },
            { name: "Combo Sin TACC", qty: Number(order.qty_sintacc) || 0, unit_price: Number(order.price_sintacc_unit) || 0, subtotal: (Number(order.qty_sintacc) || 0) * (Number(order.price_sintacc_unit) || 0) },
            { name: "Combo Vegano", qty: Number(order.qty_vegano) || 0, unit_price: Number(order.price_vegan_unit) || 0, subtotal: (Number(order.qty_vegano) || 0) * (Number(order.price_vegan_unit) || 0) },
          ]

    const eventTitle = order.online_store_events?.events_master?.show_name || order.online_store_events?.title || "Evento / Viaje"
    const travelDate = order.travel_date || order.online_store_events?.events_master?.event_date || ""

    const html = generateOrderPendingHtml({
      id: order.id,
      customer_name: order.online_customers?.full_name || "Pasajero",
      event_title: eventTitle,
      travel_date: travelDate,
      bus_identifier: order.bus_identifier,
      total_amount: Number(order.total_amount) || 0,
      combos
    })

    const shortId = order.id.slice(0, 8).toUpperCase()
    const subject = `Pago en Proceso: Pedido #${shortId} — ${eventTitle}`

    const sendResult = await sendEmail({
      to: customerEmail,
      bcc: ["fschottenfeld@gmail.com"],
      subject,
      html,
      replyTo: process.env.SUPPORT_EMAIL || process.env.EMAIL_REPLY_TO || "alpaso.algalope@gmail.com"
    })

    const timestamp = new Date().toISOString()
    const prevDetail = order.mp_detail || ""
    const newDetail = prevDetail ? `${prevDetail} | pending_email_sent:${timestamp}` : `pending_email_sent:${timestamp}`

    await supabase
      .from("online_orders")
      .update({
        mp_detail: newDetail,
        updated_at: timestamp
      })
      .eq("id", orderId)

    return sendResult
  } catch (err: any) {
    console.error("[Pending Email Exception]", err)
    return { success: false, error: err.message }
  }
}

// ============================================================
// PRIMER CORTE PARA PRODUCCIÓN (COCINA TERCERIZADA)
// ============================================================

export interface FirstCutItemSummary {
  showName: string
  venueName: string
  eventDate: string
  eventDateFormatted: string

  // Sandwiches vendidos (confirmados)
  soldTotal: number
  soldTrad: number
  soldVeg: number
  soldSintacc: number
  soldVegan: number
  soldWater: number
  soldSources: { name: string; qty: number; trad: number; veg: number; sintacc: number; vegan: number; water: number }[]

  // Sandwiches proyectados (estadística)
  projTotal: number
  projTrad: number
  projVeg: number
  projSintacc: number
  projVegan: number
  projWater: number
  projBreakdown: { company: string; pax: number; viandas: number; trad: number; veg: number; sintacc: number; water: number }[]

  // Desglose por receta y empresa
  recipeBreakdown?: {
    traditional: { recipeName: string; qty: number; companies: string[] }[]
    vegetarian: { recipeName: string; qty: number; companies: string[] }[]
    vegana: { recipeName: string; qty: number; companies: string[] }[]
    sin_tacc: { recipeName: string; qty: number; companies: string[] }[]
  }

  // Extras / Postres / Chipá (bulto aparte, envueltos individuales)
  extrasBreakdown?: { name: string; category: string; qty: number }[]

  // Gran Total a Elaborar
  grandTotal: number
  grandTrad: number
  grandVeg: number
  grandSintacc: number
  grandVegan: number
  grandWater: number
}

function isPbtRecipe(name: string): boolean {
  const norm = (name || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  return norm.includes("pbt") || norm.includes("pebete")
}

function renderBreadDetail(items?: { recipeName: string; qty: number; companies?: string[] }[]): string {
  if (!items || items.length === 0) return ""

  let ciabatta = 0
  let pbt = 0

  items.forEach(it => {
    if (isPbtRecipe(it.recipeName)) {
      pbt += Number(it.qty) || 0
    } else {
      ciabatta += Number(it.qty) || 0
    }
  })

  if (ciabatta === 0 && pbt === 0) return ""

  // Si hay mezcla de panes (Ciabatta y Pebete PBT):
  if (ciabatta > 0 && pbt > 0) {
    return `
      <div style="margin-top: 6px; padding: 6px 10px; background-color: #f1f5f9; border-radius: 6px; border-left: 3px solid #0f172a; font-size: 11px; line-height: 1.4;">
        <strong style="color: #0f172a; display: block; margin-bottom: 2px;">Tipo de pan:</strong>
        <div style="color: #334155; margin-bottom: 2px;">• <strong>${ciabatta} un.</strong> en Pan Ciabatta</div>
        <div style="color: #991b1b; font-weight: 700;">• <strong>${pbt} un.</strong> en Pan Pebete (PBT)</div>
      </div>
    `
  }

  // Si todos son Pebete (PBT):
  if (pbt > 0 && ciabatta === 0) {
    return `
      <div style="margin-top: 6px; padding: 6px 10px; background-color: #fee2e2; border-radius: 6px; border-left: 3px solid #dc2626; font-size: 11px; line-height: 1.4;">
        <strong style="color: #991b1b; display: block; margin-bottom: 2px;">Tipo de pan:</strong>
        <div style="color: #991b1b; font-weight: 700;">• <strong>${pbt} un.</strong> en Pan Pebete (PBT)</div>
      </div>
    `
  }

  // Si todos son Pan Ciabatta:
  return `
    <div style="margin-top: 6px; padding: 6px 10px; background-color: #f1f5f9; border-radius: 6px; border-left: 3px solid #0f172a; font-size: 11px; line-height: 1.4;">
      <strong style="color: #0f172a; display: block; margin-bottom: 2px;">Tipo de pan:</strong>
      <div style="color: #334155;">• <strong>${ciabatta} un.</strong> en Pan Ciabatta</div>
    </div>
  `
}

function formatTradPackaging(ciabatta: number, pbt: number): string {
  if (ciabatta > 0 && pbt > 0) {
    return `<div>${formatPackaging(ciabatta, 'Ciabatta')}</div><div style="margin-top: 4px; color: #991b1b;">${formatPackaging(pbt, 'Pebete PBT')}</div>`
  }
  if (pbt > 0) {
    return `<span style="color: #991b1b; font-weight: 700;">${formatPackaging(pbt, 'Pebete PBT')}</span>`
  }
  return formatPackaging(ciabatta, 'Tradicional')
}

function formatPackaging(qty: number, label: string): string {
  if (qty <= 0) return `— (Sin producción requerida)`
  const full = Math.floor(qty / 10)
  const rem = qty % 10
  if (full > 0 && rem > 0) {
    return `${full} bulto${full > 1 ? 's' : ''} de 10 un. + 1 bulto de ${rem} un. rotulados "${label}"`
  }
  if (full > 0 && rem === 0) {
    return `${full} bulto${full > 1 ? 's cerrados' : ' cerrado'} de 10 un. rotulado${full > 1 ? 's' : ''} "${label}"`
  }
  return `1 bulto de ${rem} un. rotulado "${label}"`
}

export function generateFirstCutProductionHtml(data: FirstCutItemSummary): string {
  const tradBoxes = Math.ceil(data.grandTrad / 10)
  const vegBoxes = Math.ceil(data.grandVeg / 10)
  const sinBoxes = Math.ceil(data.grandSintacc / 10)
  const veganBoxes = Math.ceil(data.grandVegan / 10)
  const totalBoxes = tradBoxes + vegBoxes + sinBoxes + veganBoxes

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ORDEN DE PRODUCCIÓN — PRIMER CORTE</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 680px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); border: 1px solid #e2e8f0;">
          
          <!-- 1. Encabezado Técnico -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 36px 36px 32px; color: #ffffff;">
              <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); color: #ffffff; font-size: 11px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; padding: 6px 16px; border-radius: 9999px; margin-bottom: 14px;">
                PLANIFICACIÓN OPERATIVA
              </div>
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase;">
                ORDEN DE PRODUCCIÓN — PRIMER CORTE
              </h1>
              
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 16px; font-size: 14px;">
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700; width: 140px;">📅 Servicio:</td>
                  <td style="padding: 4px 0; color: #ffffff; font-weight: 800; text-transform: uppercase;">${data.eventDateFormatted}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700;">📍 Evento / Punto:</td>
                  <td style="padding: 4px 0; color: #ffffff; font-weight: 800; text-transform: uppercase;">${data.showName} — ${data.venueName}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700;">⚡ Estado:</td>
                  <td style="padding: 4px 0; color: #fde047; font-weight: 700;">Previsión de compras y producción (corte definitivo al mediodía previo)</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700;">🚚 Logística:</td>
                  <td style="padding: 4px 0; color: #38bdf8; font-weight: 700;">A confirmar detalles de la logística, estima 19.30 hs.</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 2. Tarjetas de Resumen Global (Visión Rápida) -->
          <tr>
            <td style="padding: 28px 36px 12px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33.3%" style="padding-right: 8px;">
                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 18px; padding: 16px 12px; text-align: center;">
                      <div style="font-size: 10px; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.8px;">Total Sándwiches</div>
                      <div style="font-size: 26px; font-weight: 900; color: #0f172a; margin-top: 4px;">${data.grandTotal} <span style="font-size: 13px; font-weight: 700; color: #64748b;">un.</span></div>
                    </div>
                  </td>
                  <td width="33.3%" style="padding: 0 4px;">
                    <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 18px; padding: 16px 12px; text-align: center;">
                      <div style="font-size: 10px; font-weight: 900; color: #0284c7; text-transform: uppercase; letter-spacing: 0.8px;">Aguas Minerales</div>
                      <div style="font-size: 26px; font-weight: 900; color: #0369a1; margin-top: 4px;">${data.grandWater} <span style="font-size: 13px; font-weight: 700; color: #38bdf8;">un.</span></div>
                    </div>
                  </td>
                  <td width="33.3%" style="padding-left: 8px;">
                    <div style="background-color: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 18px; padding: 16px 12px; text-align: center;">
                      <div style="font-size: 10px; font-weight: 900; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.8px;">Cajas Master</div>
                      <div style="font-size: 26px; font-weight: 900; color: #5b21b6; margin-top: 4px;">${totalBoxes} <span style="font-size: 13px; font-weight: 700; color: #a78bfa;">bultos</span></div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3. Detalle de Producción y Empaque (Agrupado de a 10) -->
          <tr>
            <td style="padding: 16px 36px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px;">
                <h2 style="font-size: 15px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; margin: 0;">
                  Detalle de Producción y Empaque (Agrupado de a 10)
                </h2>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; font-size: 13px;">
                <thead>
                  <tr style="background-color: #f1f5f9; color: #475569; font-weight: 800; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">
                    <th style="padding: 12px 14px; text-align: left; width: 25%;">Producto / Variedad</th>
                    <th style="padding: 12px 14px; text-align: left; width: 33%;">Receta / Especificación</th>
                    <th style="padding: 12px 14px; text-align: center; width: 14%;">Cantidad</th>
                    <th style="padding: 12px 14px; text-align: left; width: 28%;">Fraccionamiento de Empaque</th>
                  </tr>
                </thead>
                <tbody>
                  <!-- Fila Tradicional -->
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 14px; font-weight: 800; color: #1e293b;">
                      🥖 Ciabatta / Vianda Tradicional
                    </td>
                    <td style="padding: 12px 14px; color: #475569; font-size: 12px;">
                      Jamón, queso, lechuga y tomate
                      ${renderBreadDetail(data.recipeBreakdown?.traditional)}
                    </td>
                    <td align="center" style="padding: 12px 14px; font-weight: 900; color: #0f172a; font-size: 15px;">
                      ${data.grandTrad} un.
                    </td>
                    <td style="padding: 12px 14px; color: #334155; font-size: 12px; font-weight: 700;">
                      ${(() => {
                        let c = 0, p = 0
                        data.recipeBreakdown?.traditional?.forEach(it => {
                          if (isPbtRecipe(it.recipeName)) p += Number(it.qty) || 0
                          else c += Number(it.qty) || 0
                        })
                        if (c === 0 && p === 0) c = data.grandTrad
                        return formatTradPackaging(c, p)
                      })()}
                    </td>
                  </tr>

                  <!-- Fila Vegetariana -->
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 14px; font-weight: 800; color: #1e293b;">
                      🥑 Ciabatta Vegetariana
                    </td>
                    <td style="padding: 12px 14px; color: #475569; font-size: 12px;">
                      Queso, huevo, lechuga y tomate
                      ${renderBreadDetail(data.recipeBreakdown?.vegetarian)}
                    </td>
                    <td align="center" style="padding: 12px 14px; font-weight: 900; color: #0f172a; font-size: 15px;">
                      ${data.grandVeg} un.
                    </td>
                    <td style="padding: 12px 14px; color: #334155; font-size: 12px; font-weight: 700;">
                      ${formatPackaging(data.grandVeg, 'Veggie')}
                    </td>
                  </tr>

                  <!-- Fila Sin TACC -->
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 14px; font-weight: 800; color: #1e293b;">
                      🌾 Sándwich Sin TACC
                    </td>
                    <td style="padding: 12px 14px; color: #475569; font-size: 12px;">
                      Elaboración/catering sellado apto celíaco (envasado al vacío certificado)
                    </td>
                    <td align="center" style="padding: 12px 14px; font-weight: 900; color: #0f172a; font-size: 15px;">
                      ${data.grandSintacc} un.
                    </td>
                    <td style="padding: 12px 14px; color: #334155; font-size: 12px; font-weight: 700;">
                      ${formatPackaging(data.grandSintacc, 'Sin TACC')}
                    </td>
                  </tr>

                  <!-- Fila Vegano (si aplica) -->
                  ${data.grandVegan > 0 ? `
                  <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding: 12px 14px; font-weight: 800; color: #1e293b;">
                      🌱 Sándwich Vegano
                    </td>
                    <td style="padding: 12px 14px; color: #475569; font-size: 12px;">
                      Vegetales frescos y aderezo vegano
                      ${renderBreadDetail(data.recipeBreakdown?.vegana)}
                    </td>
                    <td align="center" style="padding: 12px 14px; font-weight: 900; color: #0f172a; font-size: 15px;">
                      ${data.grandVegan} un.
                    </td>
                    <td style="padding: 12px 14px; color: #334155; font-size: 12px; font-weight: 700;">
                      ${formatPackaging(data.grandVegan, 'Vegano')}
                    </td>
                  </tr>
                  ` : ''}

                  <!-- Fila Agua Mineral -->
                  <tr>
                    <td style="padding: 12px 14px; font-weight: 800; color: #0284c7;">
                      💧 Agua Mineral sin gas
                    </td>
                    <td style="padding: 12px 14px; color: #475569; font-size: 12px;">
                      Botellitas individuales 500ml
                    </td>
                    <td align="center" style="padding: 12px 14px; font-weight: 900; color: #0284c7; font-size: 15px;">
                      ${data.grandWater} un.
                    </td>
                    <td style="padding: 12px 14px; color: #0369a1; font-size: 12px; font-weight: 700;">
                      Packs cerrados de fábrica
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>

          ${data.extrasBreakdown && data.extrasBreakdown.length > 0 ? `
          <!-- 3B. Extras / Postres / Chipá (Bulto aparte - Envueltos individuales) -->
          <tr>
            <td style="padding: 8px 36px 16px;">
              <div style="border-bottom: 2px solid #b45309; padding-bottom: 8px; margin-bottom: 14px;">
                <h2 style="font-size: 15px; font-weight: 900; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px; margin: 0;">
                  🍰 Extras / Postres / Chipá — Bulto Aparte (Envueltos Individuales)
                </h2>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #fcd34d; border-radius: 14px; overflow: hidden; font-size: 13px;">
                <thead>
                  <tr style="background-color: #fef3c7; color: #92400e; font-weight: 800; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">
                    <th style="padding: 10px 14px; text-align: left;">Producto</th>
                    <th style="padding: 10px 14px; text-align: left;">Categoría</th>
                    <th style="padding: 10px 14px; text-align: center;">Cantidad</th>
                    <th style="padding: 10px 14px; text-align: left;">Presentación</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.extrasBreakdown.map(ex => `
                  <tr style="border-bottom: 1px solid #fef3c7;">
                    <td style="padding: 10px 14px; font-weight: 800; color: #1e293b;">${ex.name}</td>
                    <td style="padding: 10px 14px; color: #64748b; font-size: 12px; font-weight: 600;">${ex.category || 'Extras'}</td>
                    <td align="center" style="padding: 10px 14px; font-weight: 900; color: #b45309; font-size: 15px;">${ex.qty} un.</td>
                    <td style="padding: 10px 14px; color: #78350f; font-size: 12px; font-weight: 700;">Envuelto individual • Bulto aparte</td>
                  </tr>
                  `).join('')}
                </tbody>
              </table>
            </td>
          </tr>
          ` : ''}

          <!-- 4. Notas Operativas al Pie -->
          <tr>
            <td style="padding: 12px 36px 36px;">
              <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 16px; padding: 20px 24px;">
                <h3 style="margin: 0 0 10px; font-size: 13px; font-weight: 900; color: #92400e; text-transform: uppercase; letter-spacing: 0.5px;">
                  📌 Notas Operativas de Armado y Despacho
                </h3>
                <ul style="margin: 0; padding-left: 18px; color: #78350f; font-size: 12px; line-height: 1.6; font-weight: 600;">
                  <li style="margin-bottom: 6px;">
                    Todos los sándwiches van en su packaging individual (caja media pizza, papel parafinado, servilletas y sobrecitos de mayonesa).
                  </li>
                  ${data.extrasBreakdown && data.extrasBreakdown.length > 0 ? `
                  <li style="margin-bottom: 6px; color: #92400e; font-weight: 800;">
                    🍰 <strong>EXTRAS / POSTRES / CHIPÁ:</strong> Preparar <strong>envueltos individuales en bulto aparte</strong>, rotulados y separados de las cajas de sándwiches.
                  </li>` : ''}
                  ${JSON.stringify(data.recipeBreakdown || {}).toLowerCase().includes('pbt') || JSON.stringify(data.recipeBreakdown || {}).toLowerCase().includes('pebete') ? `
                  <li style="margin-bottom: 8px; color: #991b1b; font-weight: 800; background-color: #fee2e2; padding: 8px 12px; border-radius: 8px; list-style-type: none; margin-left: -18px;">
                    🚨 <strong>ATENCIÓN COCINA / EMPAQUE:</strong> Se incluye producción en <strong>PAN PEBETE (PBT)</strong> para empresas específicas (ej. Terco Tour). Separar, rotular y empaquetar en bultos diferenciados de las Ciabattas.
                  </li>` : ''}
                  <li style="margin-bottom: 6px;">
                    Los bultos master deben quedar agrupados de a <strong>10 unidades del mismo tipo</strong>, debidamente fajados o rotulados para agilizar la carga del reparto.
                  </li>
                  <li>
                    Corte final de cantidades a confirmar el mediodía previo al servicio.
                  </li>
                </ul>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 36px; text-align: center;">
              <p style="margin: 0; color: #64748b; font-size: 11px; font-weight: 700;">
                Super Catering &bull; Sistema de Gestión Operativa
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

export async function sendFirstCutProductionEmail({
  eventId,
  eventDate,
  targetEmail = "graciel.ch@gmail.com",
  ccEmail = "fschottenfeld@gmail.com",
  dryRun = false
}: {
  eventId?: string
  eventDate?: string
  targetEmail?: string
  ccEmail?: string
  dryRun?: boolean
}) {
  try {
    const supabase = getEmailSupabaseClient()

    // 1. Fetch Event Master
    let eventQuery = supabase
      .from("events_master")
      .select(`
        id,
        event_date,
        show_name,
        venues ( name ),
        event_projections (
          id,
          company_name,
          projected_pax
        )
      `)

    if (eventId) {
      eventQuery = eventQuery.eq("id", eventId)
    } else if (eventDate) {
      eventQuery = eventQuery.eq("event_date", eventDate)
    } else {
      return { success: false, error: "Se requiere eventId o eventDate" }
    }

    const { data: events, error: evErr } = await eventQuery
    if (evErr || !events || events.length === 0) {
      return { success: false, error: evErr?.message || "No se encontró el evento para generar el corte" }
    }

    const event = events[0]
    const effectiveEventId = event.id
    const showName = event.show_name || "Evento Especial"
    const venueName = (event.venues as any)?.name || (event.venues as any)?.[0]?.name || "Sede a confirmar"
    const rawDate = event.event_date || ""
    const [y, m, d] = rawDate.split("-").map(Number)
    const dt = new Date(y, m - 1, d, 12, 0, 0)
    const eventDateFormatted = dt.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()

    // 2. Fetch Conversion factors, Rules & Recipes
    const [{ data: clients }, { data: rules }, { data: recetasList }] = await Promise.all([
      supabase.from("clients").select("name, company, sale_type, conversion_factor"),
      supabase.from("commercial_rules").select("company_name, includes_water, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id"),
      supabase.from("recetas").select("id, nombre")
    ])

    const normalizeStr = (str: string) => {
      return (str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
    }

    const recipeNameMap: Record<string, string> = {}
    recetasList?.forEach((r: any) => {
      if (r.id && r.nombre) recipeNameMap[r.id] = r.nombre
    })

    const ruleMap: Record<string, any> = {}
    rules?.forEach((r: any) => {
      if (r.company_name) ruleMap[normalizeStr(r.company_name)] = r
    })

    const getFactor = (companyName: string): number => {
      const clean = normalizeStr(companyName)
      if (!clean) return 1.0

      const found = clients?.find((c: any) => {
        const cn = normalizeStr(c.name)
        const cc = normalizeStr(c.company)
        return cn === clean || cc === clean || (cn && (clean.includes(cn) || cn.includes(clean)))
      })

      if (found) {
        // Business Rule: Mayorista is 100% (1.0). Minorista uses declared conversion_factor.
        if (found.sale_type === 'mayorista') return 1.0
        return Number(found.conversion_factor) ?? 1.0
      }

      return 1.0
    }

    const waterRuleMap: Record<string, boolean> = {}
    rules?.forEach(r => {
      if (r.company_name) waterRuleMap[normalizeStr(r.company_name)] = r.includes_water ?? true
    })

    // 3. Fetch Event Sales Headers (Ventas manuales / por evento)
    let salesHeadersRes = await supabase
      .from("event_sales_headers")
      .select(`
        id,
        company_name,
        event_sales_units (
          traditional,
          vegetarian,
          vegana,
          sin_tacc,
          water_qty,
          water,
          extras_breakdown,
          recipe_trad_id,
          recipe_veg_id,
          recipe_vegan_id,
          recipe_sintacc_id
        )
      `)
      .eq("event_master_id", effectiveEventId)

    if (salesHeadersRes.error && salesHeadersRes.error.message?.includes("extras_breakdown")) {
      salesHeadersRes = await supabase
        .from("event_sales_headers")
        .select(`
          id,
          company_name,
          event_sales_units (
            traditional,
            vegetarian,
            vegana,
            sin_tacc,
            water_qty,
            water,
            recipe_trad_id,
            recipe_veg_id,
            recipe_vegan_id,
            recipe_sintacc_id
          )
        `)
        .eq("event_master_id", effectiveEventId) as any
    }
    const salesHeaders = salesHeadersRes.data

    // 4. Fetch Online Stores & Paid Orders for this event
    const { data: stores } = await supabase
      .from("online_store_events")
      .select("id, title, slug, is_active")
      .eq("event_master_id", effectiveEventId)

    const storeIds = (stores || []).map(s => s.id)
    let onlineOrders: any[] = []
    if (storeIds.length > 0) {
      let ordersRes = await supabase
        .from("online_orders")
        .select("store_event_id, status, qty_tradicional, qty_vegetariano, qty_sintacc, qty_vegano, items_breakdown, bus_identifier")
        .in("store_event_id", storeIds)
        .eq("status", "paid")
      if (ordersRes.error && ordersRes.error.message?.includes("items_breakdown")) {
        ordersRes = await supabase
          .from("online_orders")
          .select("store_event_id, status, qty_tradicional, qty_vegetariano, qty_sintacc, qty_vegano, bus_identifier")
          .in("store_event_id", storeIds)
          .eq("status", "paid") as any
      }
      onlineOrders = ordersRes.data || []
    }

    const extrasAggMap: Record<string, { name: string; category: string; qty: number }> = {}
    const addCutExtra = (name: string, category: string, qty: number) => {
      if (!name || qty <= 0) return
      const key = name.trim().toLowerCase()
      if (!extrasAggMap[key]) {
        extrasAggMap[key] = { name: name.trim(), category: category || "Extras", qty: 0 }
      }
      extrasAggMap[key].qty += qty
    }
    const companiesWithHeaderExtras = new Set<string>()

    // Set of companies with confirmed sales to avoid duplicates in projections!
    const confirmedCompanies = new Set<string>()
    const soldSources: FirstCutItemSummary["soldSources"] = []

    let soldTrad = 0
    let soldVeg = 0
    let soldSintacc = 0
    let soldVegan = 0
    let soldWater = 0

    const breakdownMap: Record<string, Record<string, { recipeName: string; qty: number; companies: Set<string> }>> = {
      traditional: {},
      vegetarian: {},
      vegana: {},
      sin_tacc: {}
    }

    // Process Wholesale / Event Sales Headers
    if (salesHeaders && salesHeaders.length > 0) {
      salesHeaders.forEach(sh => {
        const comp = (sh.company_name || "").trim()
        const compClean = normalizeStr(comp)
        const rule = ruleMap[compClean]
        if (comp) {
          confirmedCompanies.add(comp.toLowerCase())
        }
        let hTrad = 0
        let hVeg = 0
        let hSin = 0
        let hVegana = 0
        let hWater = 0

        sh.event_sales_units?.forEach((u: any) => {
          const tradQty = Number(u.traditional) || 0
          const vegQty = Number(u.vegetarian) || 0
          const sinQty = Number(u.sin_tacc) || 0
          const veganQty = Number(u.vegana) || 0
          const waterQty = Number(u.water_qty) || Number(u.water) || 0

          hTrad += tradQty
          hVeg += vegQty
          hSin += sinQty
          hVegana += veganQty
          hWater += waterQty

          if (tradQty > 0) {
            const rId = u.recipe_trad_id || rule?.recipe_trad_id
            const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Tradicional"
            const rName = isPbtRecipe(rawRName) ? "Pebete Jamón y Queso (PBT)" : "Ciabatta Tradicional"
            if (!breakdownMap.traditional[rName]) {
              breakdownMap.traditional[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.traditional[rName].qty += tradQty
            if (comp) breakdownMap.traditional[rName].companies.add(comp)
          }

          if (vegQty > 0) {
            const rId = u.recipe_veg_id || rule?.recipe_veg_id
            const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Vegetariana"
            const rName = isPbtRecipe(rawRName) ? "Pebete Veggie (PBT)" : "Ciabatta Vegetariana"
            if (!breakdownMap.vegetarian[rName]) {
              breakdownMap.vegetarian[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.vegetarian[rName].qty += vegQty
            if (comp) breakdownMap.vegetarian[rName].companies.add(comp)
          }

          if (veganQty > 0) {
            const rId = u.recipe_vegan_id || rule?.recipe_vegan_id
            const rawRName = (rId && recipeNameMap[rId]) || "Sándwich Vegano"
            const rName = isPbtRecipe(rawRName) ? "Pebete Vegano (PBT)" : "Sándwich Vegano"
            if (!breakdownMap.vegana[rName]) {
              breakdownMap.vegana[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.vegana[rName].qty += veganQty
            if (comp) breakdownMap.vegana[rName].companies.add(comp)
          }

          if (sinQty > 0) {
            const rId = u.recipe_sintacc_id || rule?.recipe_sintacc_id
            const rName = (rId && recipeNameMap[rId]) || "Sándwich Sin TACC"
            if (!breakdownMap.sin_tacc[rName]) {
              breakdownMap.sin_tacc[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.sin_tacc[rName].qty += sinQty
            if (comp) breakdownMap.sin_tacc[rName].companies.add(comp)
          }

          // Extras / Postres cargados en Ventas por Evento
          if (u.extras_breakdown) {
            try {
              const exArr = typeof u.extras_breakdown === "string" ? JSON.parse(u.extras_breakdown) : u.extras_breakdown
              if (Array.isArray(exArr)) {
                let unitHasExtras = false
                exArr.forEach((ex: any) => {
                  const q = Number(ex?.qty) || 0
                  if (q > 0 && ex?.name) {
                    addCutExtra(ex.name, ex.category || "Extras", q)
                    unitHasExtras = true
                  }
                })
                if (unitHasExtras && compClean) {
                  companiesWithHeaderExtras.add(compClean)
                }
              }
            } catch {}
          }
        })

        const hTotal = hTrad + hVeg + hSin + hVegana

        soldTrad += hTrad
        soldVeg += hVeg
        soldSintacc += hSin
        soldVegan += hVegana
        soldWater += hWater

        const compTradRecipe = rule?.recipe_trad_id && recipeNameMap[rule.recipe_trad_id]
        const isPbtWholesale = isPbtRecipe(compTradRecipe || "")
        const sourceLabel = comp
          ? (isPbtWholesale ? `Mayorista: ${comp} (Pebete PBT)` : `Mayorista: ${comp}`)
          : "Ventas por Evento"

        soldSources.push({
          name: sourceLabel,
          qty: hTotal,
          trad: hTrad,
          veg: hVeg,
          sintacc: hSin,
          vegan: hVegana,
          water: hWater
        })
      })
    }

    const hasOnlineStore = Boolean(stores && stores.length > 0)

    // REGLA CLAVE: "Si existe tienda online: Tienda online mata proyección".
    // Si el evento tiene tienda online, la producción de viandas de pasajeros la
    // determina exclusivamente la venta real de la tienda (proyecciones = 0).
    if (hasOnlineStore) {
      const currentProjs = event.event_projections || []
      currentProjs.forEach((p: any) => {
        const comp = (p.company_name || "").trim().toLowerCase()
        if (comp) {
          confirmedCompanies.add(comp)
        }
      })
    }

    // Process Online Orders
    if (onlineOrders.length > 0) {
      let oTrad = 0
      let oVeg = 0
      let oSin = 0
      let oVegana = 0

      const storeTitleById = new Map<string, string>()
      ;(stores || []).forEach((s: any) => storeTitleById.set(s.id, normalizeStr(s.title || s.slug || "")))

      onlineOrders.forEach(o => {
        oTrad += Number(o.qty_tradicional) || 0
        oVeg += Number(o.qty_vegetariano) || 0
        oSin += Number(o.qty_sintacc) || 0
        oVegana += Number(o.qty_vegano) || 0

        const sTitle = storeTitleById.get(o.store_event_id) || ""
        const alreadyInHeader = Array.from(companiesWithHeaderExtras).some(c => sTitle.includes(c))
        if (!alreadyInHeader && Array.isArray(o.items_breakdown)) {
          o.items_breakdown.forEach((it: any) => {
            if (!it?.legacy_slot) {
              addCutExtra(it?.name, it?.category || "Extras", Number(it?.qty) || 0)
            }
          })
        }
      })

      const oTotal = oTrad + oVeg + oSin + oVegana
      const oWater = oTotal // Online combos include 1 mineral water each

      soldTrad += oTrad
      soldVeg += oVeg
      soldSintacc += oSin
      soldVegan += oVegana
      soldWater += oWater

      if (oTrad > 0) {
        if (!breakdownMap.traditional["Ciabatta Tradicional"]) {
          breakdownMap.traditional["Ciabatta Tradicional"] = { recipeName: "Ciabatta Tradicional", qty: 0, companies: new Set() }
        }
        breakdownMap.traditional["Ciabatta Tradicional"].qty += oTrad
        breakdownMap.traditional["Ciabatta Tradicional"].companies.add("Tienda Online")
      }
      if (oVeg > 0) {
        if (!breakdownMap.vegetarian["Ciabatta Vegetariana"]) {
          breakdownMap.vegetarian["Ciabatta Vegetariana"] = { recipeName: "Ciabatta Vegetariana", qty: 0, companies: new Set() }
        }
        breakdownMap.vegetarian["Ciabatta Vegetariana"].qty += oVeg
        breakdownMap.vegetarian["Ciabatta Vegetariana"].companies.add("Tienda Online")
      }
      if (oSin > 0) {
        if (!breakdownMap.sin_tacc["Sándwich Sin TACC"]) {
          breakdownMap.sin_tacc["Sándwich Sin TACC"] = { recipeName: "Sándwich Sin TACC", qty: 0, companies: new Set() }
        }
        breakdownMap.sin_tacc["Sándwich Sin TACC"].qty += oSin
        breakdownMap.sin_tacc["Sándwich Sin TACC"].companies.add("Tienda Online")
      }
      if (oVegana > 0) {
        if (!breakdownMap.vegana["Sándwich Vegano"]) {
          breakdownMap.vegana["Sándwich Vegano"] = { recipeName: "Sándwich Vegano", qty: 0, companies: new Set() }
        }
        breakdownMap.vegana["Sándwich Vegano"].qty += oVegana
        breakdownMap.vegana["Sándwich Vegano"].companies.add("Tienda Online")
      }

      soldSources.push({
        name: "Tienda Online (Pasajeros)",
        qty: oTotal,
        trad: oTrad,
        veg: oVeg,
        sintacc: oSin,
        vegan: oVegana,
        water: oWater
      })
    }

    const soldTotal = soldTrad + soldVeg + soldSintacc + soldVegan

    // 5. Projections for Companies WITHOUT confirmed sales (Avoiding Duplication!)
    const projBreakdown: FirstCutItemSummary["projBreakdown"] = []
    let projTotalTrad = 0
    let projTotalVeg = 0
    let projTotalSintacc = 0
    let projTotalWater = 0

    const projections = event.event_projections || []
    projections.forEach((p: any) => {
      const compName = (p.company_name || "").trim()
      const compClean = normalizeStr(compName)
      if (!compClean) return

      // CHECK: If company already has confirmed sales, DO NOT DUPLICATE in projections!
      const isAlreadyConfirmed = Array.from(confirmedCompanies).some(c => {
        const cNorm = normalizeStr(c)
        return cNorm === compClean || compClean.includes(cNorm) || cNorm.includes(compClean)
      })
      if (isAlreadyConfirmed) {
        return // Skipped to avoid duplicate counting
      }

      const factor = getFactor(compName)
      const basePax = Number(p.projected_pax) || 0
      if (basePax <= 0) return

      const viandas = Math.round(basePax * factor)
      if (viandas <= 0) return

      // Statistical distribution with integer rounding
      const tradRaw = Math.round(viandas * 0.90)
      const vegRaw = Math.round(viandas * 0.05)
      const sinRaw = Math.round(viandas * 0.05)
      const diff = viandas - (tradRaw + vegRaw + sinRaw)
      const trad = tradRaw + diff // Adjust rounding remainder to traditional

      // Water rule for company
      let hasWater = true
      if (compClean.includes("terco") || compClean.includes("circus")) {
        hasWater = false
      } else if (compClean.includes("rock") || compClean.includes("proxima") || compClean.includes("rv traslados")) {
        hasWater = true
      } else if (waterRuleMap[compClean] !== undefined) {
        hasWater = waterRuleMap[compClean]
      }

      const water = hasWater ? viandas : 0

      projTotalTrad += trad
      projTotalVeg += vegRaw
      projTotalSintacc += sinRaw
      projTotalWater += water

      if (trad > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_trad_id
        const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Tradicional"
        const rName = isPbtRecipe(rawRName) ? "Pebete Jamón y Queso (PBT)" : "Ciabatta Tradicional"
        if (!breakdownMap.traditional[rName]) {
          breakdownMap.traditional[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.traditional[rName].qty += trad
        breakdownMap.traditional[rName].companies.add(compName)
      }
      if (vegRaw > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_veg_id
        const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Vegetariana"
        const rName = isPbtRecipe(rawRName) ? "Pebete Veggie (PBT)" : "Ciabatta Vegetariana"
        if (!breakdownMap.vegetarian[rName]) {
          breakdownMap.vegetarian[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.vegetarian[rName].qty += vegRaw
        breakdownMap.vegetarian[rName].companies.add(compName)
      }
      if (sinRaw > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_sintacc_id
        const rName = (rId && recipeNameMap[rId]) || "Sándwich Sin TACC"
        if (!breakdownMap.sin_tacc[rName]) {
          breakdownMap.sin_tacc[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.sin_tacc[rName].qty += sinRaw
        breakdownMap.sin_tacc[rName].companies.add(compName)
      }

      projBreakdown.push({
        company: compName,
        pax: basePax,
        viandas,
        trad,
        veg: vegRaw,
        sintacc: sinRaw,
        water
      })
    })

    const projTotal = projTotalTrad + projTotalVeg + projTotalSintacc

    // 6. Grand Totals
    const grandTotal = soldTotal + projTotal
    const grandTrad = soldTrad + projTotalTrad
    const grandVeg = soldVeg + projTotalVeg
    const grandSintacc = soldSintacc + projTotalSintacc
    const grandVegan = soldVegan
    const grandWater = soldWater + projTotalWater

    const recipeBreakdown = {
      traditional: Object.values(breakdownMap.traditional).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      vegetarian: Object.values(breakdownMap.vegetarian).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      vegana: Object.values(breakdownMap.vegana).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      sin_tacc: Object.values(breakdownMap.sin_tacc).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      }))
    }

    const summaryData: FirstCutItemSummary = {
      showName,
      venueName,
      eventDate: rawDate,
      eventDateFormatted,
      soldTotal,
      soldTrad,
      soldVeg,
      soldSintacc,
      soldVegan,
      soldWater,
      soldSources,
      projTotal,
      projTrad: projTotalTrad,
      projVeg: projTotalVeg,
      projSintacc: projTotalSintacc,
      projVegan: 0,
      projWater: projTotalWater,
      projBreakdown,
      recipeBreakdown,
      extrasBreakdown: Object.values(extrasAggMap).sort((a, b) => b.qty - a.qty),
      grandTotal,
      grandTrad,
      grandVeg,
      grandSintacc,
      grandVegan,
      grandWater
    }

    const html = generateFirstCutProductionHtml(summaryData)
    const subject = `ORDEN DE PRODUCCIÓN — PRIMER CORTE — ${showName} — ${eventDateFormatted}`

    if (dryRun) {
      return {
        success: true,
        dryRun: true,
        summary: summaryData,
        message: "Simulación exitosa: no se envió ningún correo."
      }
    }

    // 7. Send email
    const fromAddress = resolveSender()
    const toRecipients = [targetEmail]
    const ccRecipients = ccEmail ? [ccEmail] : []

    const sendResult = await sendEmail({
      to: toRecipients,
      cc: ccRecipients,
      subject,
      html,
      from: fromAddress,
      replyTo: ccEmail || "fschottenfeld@gmail.com"
    })

    return {
      success: sendResult.success,
      error: sendResult.error,
      summary: summaryData
    }
  } catch (err: any) {
    console.error("[sendFirstCutProductionEmail Error]", err)
    return { success: false, error: err.message }
  }
}

export function generateNoOrderProductionHtml(params: {
  serviceDateFormatted: string
}): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ORDEN DE PRODUCCIÓN — PRIMER CORTE — SIN PEDIDO</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 680px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01); border: 1px solid #e2e8f0;">
          
          <!-- Encabezado Técnico -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 36px 36px 32px; color: #ffffff;">
              <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); color: #ffffff; font-size: 11px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; padding: 6px 16px; border-radius: 9999px; margin-bottom: 14px;">
                PLANIFICACIÓN OPERATIVA
              </div>
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase;">
                ORDEN DE PRODUCCIÓN — PRIMER CORTE
              </h1>
              
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 16px; font-size: 14px;">
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700; width: 140px;">📅 Servicio:</td>
                  <td style="padding: 4px 0; color: #ffffff; font-weight: 800; text-transform: uppercase;">${params.serviceDateFormatted}</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700;">⚡ Estado:</td>
                  <td style="padding: 4px 0; color: #94a3b8; font-weight: 700;">SIN PEDIDO DE PRODUCCIÓN</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Mensaje Central -->
          <tr>
            <td style="padding: 36px;">
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 18px; padding: 32px 24px; text-align: center;">
                <div style="display: inline-block; background-color: #f1f5f9; width: 56px; height: 56px; line-height: 56px; border-radius: 50%; font-size: 28px; margin-bottom: 16px;">
                  📋
                </div>
                <h2 style="margin: 0 0 10px 0; font-size: 20px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: -0.5px;">
                  Sin Pedido Programado
                </h2>
                <p style="margin: 0; color: #64748b; font-size: 14px; font-weight: 600; line-height: 1.6; max-width: 440px; margin: 0 auto;">
                  Para el día de servicio <strong style="color: #1e293b;">${params.serviceDateFormatted}</strong> no se registran eventos ni pedidos de producción de sándwiches.
                </p>
                <div style="margin-top: 20px; display: inline-block; background-color: #e2e8f0; padding: 6px 18px; border-radius: 9999px; font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase;">
                  Producción Requerida: 0 unidades
                </div>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 36px; text-align: center;">
              <p style="margin: 0; color: #64748b; font-size: 11px; font-weight: 700;">
                Super Catering &bull; Sistema de Gestión Operativa
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `
}

export const DEFAULT_PRODUCTION_EMAIL = "graciel.ch@gmail.com"
export const DEFAULT_ADMIN_EMAIL = "fschottenfeld@gmail.com"

export interface ProductionCutLogEntry {
  target_date: string
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED_LOCK'
  total_viandas: number
  recipient: string
  resend_email_id?: string | null
  error_message?: string | null
  metadata?: any
}

export async function recordProductionCutLog(supabase: any, entry: ProductionCutLogEntry) {
  // 1. Inserción en tabla de auditoría production_cut_logs
  try {
    const { error } = await supabase.from('production_cut_logs').insert([{
      target_date: entry.target_date,
      triggered_at: new Date().toISOString(),
      status: entry.status,
      total_viandas: entry.total_viandas,
      resend_email_id: entry.resend_email_id || null,
      recipient: entry.recipient,
      error_message: entry.error_message || null,
      metadata: entry.metadata || null
    }])
    if (error && error.code !== '42P01') {
      console.warn('[recordProductionCutLog] Notice inserting into production_cut_logs:', error.message)
    }
  } catch (err: any) {
    console.warn('[recordProductionCutLog] Table insert error:', err.message)
  }

  // 2. Dual-write en settings para resiliencia y disponibilidad inmediata en dashboard
  try {
    const statusPayload = {
      ...entry,
      triggered_at: new Date().toISOString()
    }
    await supabase.from('settings').upsert({
      key: `production_cut_status_${entry.target_date}`,
      value: JSON.stringify(statusPayload),
      updated_at: new Date().toISOString()
    })
  } catch (settingsErr: any) {
    console.warn('[recordProductionCutLog] Settings backup update error:', settingsErr.message)
  }
}

export async function sendConsolidatedProductionCutEmail({
  targetDate,
  targetEmail = DEFAULT_PRODUCTION_EMAIL,
  ccEmail = DEFAULT_ADMIN_EMAIL,
  dryRun = false,
  force = false
}: {
  targetDate?: string
  targetEmail?: string
  ccEmail?: string
  dryRun?: boolean
  force?: boolean
} = {}) {
  let serviceDateStr = targetDate || ""
  const fromAddress = resolveSender()

  try {
    const supabase = getEmailSupabaseClient()

    // 1. Determinar fecha del servicio (mañana en America/Argentina/Buenos_Aires)
    if (!serviceDateStr) {
      const now = new Date()
      const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      })
      const todayInArg = formatter.format(now)
      const [y, m, d] = todayInArg.split("-").map(Number)
      const tomorrowArg = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0))
      serviceDateStr = formatter.format(tomorrowArg)
    }

    const [y, m, d] = serviceDateStr.split("-").map(Number)
    const dateObj = new Date(Date.UTC(y, m - 1, d, 15, 0, 0))
    const formattedDate = dateObj
      .toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long"
      })
      .toUpperCase()

    // 0. Si no es dryRun ni force, verificar candado anti-duplicados en settings
    if (!dryRun && !force) {
      try {
        const lockKey = `daily_cut_lock_${serviceDateStr}`
        const { data: lockEntry } = await supabase
          .from("settings")
          .select("value")
          .eq("key", lockKey)
          .maybeSingle()

        if (lockEntry && lockEntry.value) {
          const lastSentAt = new Date(lockEntry.value)
          const diffMs = Date.now() - lastSentAt.getTime()
          const diffMinutes = Math.floor(diffMs / 60000)

          if (diffMinutes < 60) {
            console.log(`[sendConsolidatedProductionCutEmail] Bloqueo anti-duplicados activo para ${serviceDateStr}. Enviado hace ${diffMinutes} min.`)
            await recordProductionCutLog(supabase, {
              target_date: serviceDateStr,
              status: 'SKIPPED_LOCK',
              total_viandas: 0,
              recipient: targetEmail,
              error_message: `Omitido: candado anti-duplicados activo (${diffMinutes} min transcurridos)`
            })
            return {
              success: true,
              skipped: true,
              message: `El corte consolidado diario para ${serviceDateStr} ya fue procesado hace ${diffMinutes} minutos. Para forzar use ?force=true.`,
              lastSentAt: lockEntry.value
            }
          }
        }
      } catch (lockErr) {
        console.warn("[sendConsolidatedProductionCutEmail] Error consultando lock anti-duplicados:", lockErr)
      }
    }

    // 2. Consultar eventos para esta fecha
    const { data: events, error: eventsErr } = await supabase
      .from("events_master")
      .select("id, event_date, show_name, venues ( name ), event_projections ( id, company_name, projected_pax )")
      .eq("event_date", serviceDateStr)

    if (eventsErr) {
      console.error("[sendConsolidatedProductionCutEmail] Error querying events:", eventsErr)
      throw eventsErr
    }

    // 3. Caso B: Sin eventos cargados -> Enviar "Sin pedido"
    if (!events || events.length === 0) {
      if (dryRun) {
        return {
          success: true,
          dryRun: true,
          type: "no_order_simulation",
          date: serviceDateStr,
          dateFormatted: formattedDate,
          message: "Simulación: Sin eventos cargados para esta fecha. Correspondería correo 'Sin pedido'."
        }
      }

      console.log(`[sendConsolidatedProductionCutEmail] Sin eventos cargados para ${serviceDateStr}. Enviando correo 'Sin pedido'.`)
      const html = generateNoOrderProductionHtml({ serviceDateFormatted: formattedDate })
      const subject = `ORDEN DE PRODUCCIÓN CONSOLIDADA — PRIMER CORTE — SIN PEDIDO — ${formattedDate}`
      const toRecipients = [targetEmail.trim()]
      const cleanCc = ccEmail && ccEmail.trim().toLowerCase() !== targetEmail.trim().toLowerCase()
        ? [ccEmail.trim()]
        : undefined

      const sendRes = await sendEmail({
        to: toRecipients,
        cc: cleanCc,
        subject,
        html,
        from: fromAddress,
        replyTo: "alpaso.algalope@gmail.com"
      })

      if (!dryRun) {
        if (sendRes.success) {
          try {
            const lockKey = `daily_cut_lock_${serviceDateStr}`
            await supabase
              .from("settings")
              .upsert({
                key: lockKey,
                value: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
          } catch (saveLockErr) {
            console.warn("[sendConsolidatedProductionCutEmail] Error guardando lock anti-duplicados:", saveLockErr)
          }

          await recordProductionCutLog(supabase, {
            target_date: serviceDateStr,
            status: 'SUCCESS',
            total_viandas: 0,
            recipient: targetEmail,
            resend_email_id: sendRes.id || null,
            metadata: { type: 'no_order', cc: cleanCc }
          })
        } else {
          await recordProductionCutLog(supabase, {
            target_date: serviceDateStr,
            status: 'FAILED',
            total_viandas: 0,
            recipient: targetEmail,
            error_message: sendRes.error || 'Error al enviar correo por Resend',
            metadata: { type: 'no_order', cc: cleanCc }
          })
        }
      }

      return {
        success: sendRes.success,
        type: "no_order_sent",
        date: serviceDateStr,
        dateFormatted: formattedDate,
        error: sendRes.error
      }
    }

    // 4. Caso A: Hay eventos cargados -> CONSOLIDAR TODOS EN UN ÚNICO REPORTE
    console.log(`[sendConsolidatedProductionCutEmail] Consolidando ${events.length} evento(s) para ${serviceDateStr}`)
    const eventIds = events.map(e => e.id)
    const distinctShowNames = Array.from(new Set(events.map(e => e.show_name).filter(Boolean)))
    const showsCombined = distinctShowNames.join(" + ") || "Eventos del Día"

    const distinctVenues = Array.from(new Set(events.map(e => (e.venues as any)?.name || (e.venues as any)?.[0]?.name).filter(Boolean)))
    const venuesCombined = distinctVenues.join(" / ") || "Sedes Varias"

    // Factores de conversión, reglas y recetas
    const [{ data: clients }, { data: rules }, { data: recetasList }] = await Promise.all([
      supabase.from("clients").select("name, company, sale_type, conversion_factor"),
      supabase.from("commercial_rules").select("company_name, includes_water, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id"),
      supabase.from("recetas").select("id, nombre")
    ])

    const normalizeStr = (str: string) => {
      return (str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
    }

    const recipeNameMap: Record<string, string> = {}
    recetasList?.forEach((r: any) => {
      if (r.id && r.nombre) recipeNameMap[r.id] = r.nombre
    })

    const ruleMap: Record<string, any> = {}
    rules?.forEach((r: any) => {
      if (r.company_name) ruleMap[normalizeStr(r.company_name)] = r
    })

    const getFactor = (companyName: string): number => {
      const clean = normalizeStr(companyName)
      if (!clean) return 1.0
      const found = clients?.find((c: any) => {
        const cn = normalizeStr(c.name)
        const cc = normalizeStr(c.company)
        return cn === clean || cc === clean || (cn && (clean.includes(cn) || cn.includes(clean)))
      })
      if (found) {
        if (found.sale_type === 'mayorista') return 1.0
        return Number(found.conversion_factor) ?? 1.0
      }
      return 1.0
    }

    const waterRuleMap: Record<string, boolean> = {}
    rules?.forEach(r => {
      if (r.company_name) waterRuleMap[normalizeStr(r.company_name)] = r.includes_water ?? true
    })

    // Consultar ventas por evento de TODOS los eventos del día
    let salesHeadersRes = await supabase
      .from("event_sales_headers")
      .select(`
        id,
        event_master_id,
        company_name,
        event_sales_units (
          traditional,
          vegetarian,
          vegana,
          sin_tacc,
          water_qty,
          water,
          extras_breakdown,
          recipe_trad_id,
          recipe_veg_id,
          recipe_vegan_id,
          recipe_sintacc_id
        )
      `)
      .in("event_master_id", eventIds)

    if (salesHeadersRes.error && salesHeadersRes.error.message?.includes("extras_breakdown")) {
      salesHeadersRes = await supabase
        .from("event_sales_headers")
        .select(`
          id,
          event_master_id,
          company_name,
          event_sales_units (
            traditional,
            vegetarian,
            vegana,
            sin_tacc,
            water_qty,
            water,
            recipe_trad_id,
            recipe_veg_id,
            recipe_vegan_id,
            recipe_sintacc_id
          )
        `)
        .in("event_master_id", eventIds) as any
    }
    const salesHeaders = salesHeadersRes.data

    // Consultar tiendas online y pedidos de TODOS los eventos del día
    const { data: stores } = await supabase
      .from("online_store_events")
      .select("id, event_master_id, title, slug, is_active")
      .in("event_master_id", eventIds)

    const storeIds = (stores || []).map(s => s.id)
    let onlineOrders: any[] = []
    if (storeIds.length > 0) {
      let ordersRes = await supabase
        .from("online_orders")
        .select("store_event_id, status, qty_tradicional, qty_vegetariano, qty_sintacc, qty_vegano, items_breakdown, bus_identifier")
        .in("store_event_id", storeIds)
        .eq("status", "paid")
      if (ordersRes.error && ordersRes.error.message?.includes("items_breakdown")) {
        ordersRes = await supabase
          .from("online_orders")
          .select("store_event_id, status, qty_tradicional, qty_vegetariano, qty_sintacc, qty_vegano, bus_identifier")
          .in("store_event_id", storeIds)
          .eq("status", "paid") as any
      }
      onlineOrders = ordersRes.data || []
    }

    const extrasAggMap: Record<string, { name: string; category: string; qty: number }> = {}
    const addCutExtra = (name: string, category: string, qty: number) => {
      if (!name || qty <= 0) return
      const key = name.trim().toLowerCase()
      if (!extrasAggMap[key]) {
        extrasAggMap[key] = { name: name.trim(), category: category || "Extras", qty: 0 }
      }
      extrasAggMap[key].qty += qty
    }
    const companiesWithHeaderExtras = new Set<string>()

    const confirmedCompanies = new Set<string>()
    const soldSources: FirstCutItemSummary["soldSources"] = []

    let soldTrad = 0
    let soldVeg = 0
    let soldSintacc = 0
    let soldVegan = 0
    let soldWater = 0

    const breakdownMap: Record<string, Record<string, { recipeName: string; qty: number; companies: Set<string> }>> = {
      traditional: {},
      vegetarian: {},
      vegana: {},
      sin_tacc: {}
    }

    // Procesar ventas mayoristas / planillas
    if (salesHeaders && salesHeaders.length > 0) {
      salesHeaders.forEach(sh => {
        const comp = (sh.company_name || "").trim()
        const compClean = normalizeStr(comp)
        const rule = ruleMap[compClean]
        if (comp) confirmedCompanies.add(comp.toLowerCase())

        let hTrad = 0
        let hVeg = 0
        let hSin = 0
        let hVegana = 0
        let hWater = 0

        sh.event_sales_units?.forEach((u: any) => {
          const tradQty = Number(u.traditional) || 0
          const vegQty = Number(u.vegetarian) || 0
          const sinQty = Number(u.sin_tacc) || 0
          const veganQty = Number(u.vegana) || 0
          const waterQty = Number(u.water_qty) || Number(u.water) || 0

          hTrad += tradQty
          hVeg += vegQty
          hSin += sinQty
          hVegana += veganQty
          hWater += waterQty

          if (tradQty > 0) {
            const rId = u.recipe_trad_id || rule?.recipe_trad_id
            const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Tradicional"
            const rName = isPbtRecipe(rawRName) ? "Pebete Jamón y Queso (PBT)" : "Ciabatta Tradicional"
            if (!breakdownMap.traditional[rName]) {
              breakdownMap.traditional[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.traditional[rName].qty += tradQty
            if (comp) breakdownMap.traditional[rName].companies.add(comp)
          }

          if (vegQty > 0) {
            const rId = u.recipe_veg_id || rule?.recipe_veg_id
            const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Vegetariana"
            const rName = isPbtRecipe(rawRName) ? "Pebete Veggie (PBT)" : "Ciabatta Vegetariana"
            if (!breakdownMap.vegetarian[rName]) {
              breakdownMap.vegetarian[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.vegetarian[rName].qty += vegQty
            if (comp) breakdownMap.vegetarian[rName].companies.add(comp)
          }

          if (veganQty > 0) {
            const rId = u.recipe_vegan_id || rule?.recipe_vegan_id
            const rawRName = (rId && recipeNameMap[rId]) || "Sándwich Vegano"
            const rName = isPbtRecipe(rawRName) ? "Pebete Vegano (PBT)" : "Sándwich Vegano"
            if (!breakdownMap.vegana[rName]) {
              breakdownMap.vegana[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.vegana[rName].qty += veganQty
            if (comp) breakdownMap.vegana[rName].companies.add(comp)
          }

          if (sinQty > 0) {
            const rId = u.recipe_sintacc_id || rule?.recipe_sintacc_id
            const rName = (rId && recipeNameMap[rId]) || "Sándwich Sin TACC"
            if (!breakdownMap.sin_tacc[rName]) {
              breakdownMap.sin_tacc[rName] = { recipeName: rName, qty: 0, companies: new Set() }
            }
            breakdownMap.sin_tacc[rName].qty += sinQty
            if (comp) breakdownMap.sin_tacc[rName].companies.add(comp)
          }

          // Extras / Postres cargados en Ventas por Evento
          if (u.extras_breakdown) {
            try {
              const exArr = typeof u.extras_breakdown === "string" ? JSON.parse(u.extras_breakdown) : u.extras_breakdown
              if (Array.isArray(exArr)) {
                let unitHasExtras = false
                exArr.forEach((ex: any) => {
                  const q = Number(ex?.qty) || 0
                  if (q > 0 && ex?.name) {
                    addCutExtra(ex.name, ex.category || "Extras", q)
                    unitHasExtras = true
                  }
                })
                if (unitHasExtras && compClean) {
                  companiesWithHeaderExtras.add(compClean)
                }
              }
            } catch {}
          }
        })

        const hTotal = hTrad + hVeg + hSin + hVegana
        soldTrad += hTrad
        soldVeg += hVeg
        soldSintacc += hSin
        soldVegan += hVegana
        soldWater += hWater

        const compTradRecipe = rule?.recipe_trad_id && recipeNameMap[rule.recipe_trad_id]
        const isPbtWholesale = isPbtRecipe(compTradRecipe || "")
        const sourceLabel = comp
          ? (isPbtWholesale ? `Mayorista: ${comp} (Pebete PBT)` : `Mayorista: ${comp}`)
          : "Ventas por Evento"

        soldSources.push({
          name: sourceLabel,
          qty: hTotal,
          trad: hTrad,
          veg: hVeg,
          sintacc: hSin,
          vegan: hVegana,
          water: hWater
        })
      })
    }

    // Tiendas online
    const hasOnlineStore = Boolean(stores && stores.length > 0)
    if (hasOnlineStore) {
      events.forEach(ev => {
        (ev.event_projections || []).forEach((p: any) => {
          const comp = (p.company_name || "").trim().toLowerCase()
          if (comp) confirmedCompanies.add(comp)
        })
      })
    }

    if (onlineOrders.length > 0) {
      let oTrad = 0
      let oVeg = 0
      let oSin = 0
      let oVegana = 0

      const storeTitleById = new Map<string, string>()
      ;(stores || []).forEach((s: any) => storeTitleById.set(s.id, normalizeStr(s.title || s.slug || "")))

      onlineOrders.forEach(o => {
        oTrad += Number(o.qty_tradicional) || 0
        oVeg += Number(o.qty_vegetariano) || 0
        oSin += Number(o.qty_sintacc) || 0
        oVegana += Number(o.qty_vegano) || 0

        const sTitle = storeTitleById.get(o.store_event_id) || ""
        const alreadyInHeader = Array.from(companiesWithHeaderExtras).some(c => sTitle.includes(c))
        if (!alreadyInHeader && Array.isArray(o.items_breakdown)) {
          o.items_breakdown.forEach((it: any) => {
            if (!it?.legacy_slot) {
              addCutExtra(it?.name, it?.category || "Extras", Number(it?.qty) || 0)
            }
          })
        }
      })

      const oTotal = oTrad + oVeg + oSin + oVegana
      const oWater = oTotal

      soldTrad += oTrad
      soldVeg += oVeg
      soldSintacc += oSin
      soldVegan += oVegana
      soldWater += oWater

      if (oTrad > 0) {
        const rName = "Ciabatta Tradicional"
        if (!breakdownMap.traditional[rName]) {
          breakdownMap.traditional[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.traditional[rName].qty += oTrad
        breakdownMap.traditional[rName].companies.add("Tienda Online")
      }
      if (oVeg > 0) {
        const rName = "Ciabatta Vegetariana"
        if (!breakdownMap.vegetarian[rName]) {
          breakdownMap.vegetarian[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.vegetarian[rName].qty += oVeg
        breakdownMap.vegetarian[rName].companies.add("Tienda Online")
      }
      if (oSin > 0) {
        const rName = "Sándwich Sin TACC"
        if (!breakdownMap.sin_tacc[rName]) {
          breakdownMap.sin_tacc[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.sin_tacc[rName].qty += oSin
        breakdownMap.sin_tacc[rName].companies.add("Tienda Online")
      }
      if (oVegana > 0) {
        const rName = "Sándwich Vegano"
        if (!breakdownMap.vegana[rName]) {
          breakdownMap.vegana[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.vegana[rName].qty += oVegana
        breakdownMap.vegana[rName].companies.add("Tienda Online")
      }

      soldSources.push({
        name: "Tienda Online (Pasajeros Pagados)",
        qty: oTotal,
        trad: oTrad,
        veg: oVeg,
        sintacc: oSin,
        vegan: oVegana,
        water: oWater
      })
    }

    const soldTotal = soldTrad + soldVeg + soldSintacc + soldVegan

    // Procesar proyecciones de empresas pendientes
    const allProjections = events.flatMap(e => e.event_projections || [])
    const pendingProjections = allProjections.filter((p: any) => {
      const comp = (p.company_name || "").trim().toLowerCase()
      return comp && !confirmedCompanies.has(comp)
    })

    const projBreakdown: FirstCutItemSummary["projBreakdown"] = []
    let projTotalTrad = 0
    let projTotalVeg = 0
    let projTotalSintacc = 0
    let projTotalWater = 0

    pendingProjections.forEach((p: any) => {
      const compName = (p.company_name || "").trim()
      const compClean = normalizeStr(compName)
      const basePax = Number(p.projected_pax) || 0
      const factor = getFactor(compName)
      const viandas = Math.round(basePax * factor)
      if (viandas <= 0) return

      const trad = Math.round(viandas * 0.90)
      const vegRaw = Math.round(viandas * 0.08)
      const sinRaw = Math.max(0, viandas - trad - vegRaw)
      const water = (waterRuleMap[compClean] ?? true) ? viandas : 0

      projTotalTrad += trad
      projTotalVeg += vegRaw
      projTotalSintacc += sinRaw
      projTotalWater += water

      if (trad > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_trad_id
        const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Tradicional"
        const rName = isPbtRecipe(rawRName) ? "Pebete Jamón y Queso (PBT)" : "Ciabatta Tradicional"
        if (!breakdownMap.traditional[rName]) {
          breakdownMap.traditional[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.traditional[rName].qty += trad
        breakdownMap.traditional[rName].companies.add(compName)
      }
      if (vegRaw > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_veg_id
        const rawRName = (rId && recipeNameMap[rId]) || "Ciabatta Vegetariana"
        const rName = isPbtRecipe(rawRName) ? "Pebete Veggie (PBT)" : "Ciabatta Vegetariana"
        if (!breakdownMap.vegetarian[rName]) {
          breakdownMap.vegetarian[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.vegetarian[rName].qty += vegRaw
        breakdownMap.vegetarian[rName].companies.add(compName)
      }
      if (sinRaw > 0) {
        const rule = ruleMap[compClean]
        const rId = rule?.recipe_sintacc_id
        const rName = (rId && recipeNameMap[rId]) || "Sándwich Sin TACC"
        if (!breakdownMap.sin_tacc[rName]) {
          breakdownMap.sin_tacc[rName] = { recipeName: rName, qty: 0, companies: new Set() }
        }
        breakdownMap.sin_tacc[rName].qty += sinRaw
        breakdownMap.sin_tacc[rName].companies.add(compName)
      }

      projBreakdown.push({
        company: compName,
        pax: basePax,
        viandas,
        trad,
        veg: vegRaw,
        sintacc: sinRaw,
        water
      })
    })

    const projTotal = projTotalTrad + projTotalVeg + projTotalSintacc
    const grandTotal = soldTotal + projTotal
    const grandTrad = soldTrad + projTotalTrad
    const grandVeg = soldVeg + projTotalVeg
    const grandSintacc = soldSintacc + projTotalSintacc
    const grandVegan = soldVegan
    const grandWater = soldWater + projTotalWater

    const recipeBreakdown = {
      traditional: Object.values(breakdownMap.traditional).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      vegetarian: Object.values(breakdownMap.vegetarian).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      vegana: Object.values(breakdownMap.vegana).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      })),
      sin_tacc: Object.values(breakdownMap.sin_tacc).map(b => ({
        recipeName: b.recipeName,
        qty: b.qty,
        companies: Array.from(b.companies)
      }))
    }

    const summaryData: FirstCutItemSummary = {
      showName: showsCombined,
      venueName: venuesCombined,
      eventDate: serviceDateStr,
      eventDateFormatted: formattedDate,
      soldTotal,
      soldTrad,
      soldVeg,
      soldSintacc,
      soldVegan,
      soldWater,
      soldSources,
      projTotal,
      projTrad: projTotalTrad,
      projVeg: projTotalVeg,
      projSintacc: projTotalSintacc,
      projVegan: 0,
      projWater: projTotalWater,
      projBreakdown,
      recipeBreakdown,
      extrasBreakdown: Object.values(extrasAggMap).sort((a, b) => b.qty - a.qty),
      grandTotal,
      grandTrad,
      grandVeg,
      grandSintacc,
      grandVegan,
      grandWater
    }

    const html = generateFirstCutProductionHtml(summaryData)
    const subject = `ORDEN DE PRODUCCIÓN CONSOLIDADA — PRIMER CORTE — ${formattedDate}`

    if (dryRun) {
      return {
        success: true,
        dryRun: true,
        summary: summaryData,
        message: "Simulación exitosa: no se envió ningún correo."
      }
    }

    // Enviar correo CONSOLIDADO ÚNICO a Graciela (graciel.ch@gmail.com) con copia a Fernando (fschottenfeld@gmail.com)
    const toRecipients = [targetEmail.trim()]
    const cleanCc = ccEmail && ccEmail.trim().toLowerCase() !== targetEmail.trim().toLowerCase()
      ? [ccEmail.trim()]
      : undefined

    const sendResult = await sendEmail({
      to: toRecipients,
      cc: cleanCc,
      subject,
      html,
      from: fromAddress,
      replyTo: "alpaso.algalope@gmail.com"
    })

    if (!dryRun) {
      if (sendResult.success) {
        try {
          const lockKey = `daily_cut_lock_${serviceDateStr}`
          await supabase
            .from("settings")
            .upsert({
              key: lockKey,
              value: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
        } catch (saveLockErr) {
          console.warn("[sendConsolidatedProductionCutEmail] Error guardando lock anti-duplicados:", saveLockErr)
        }

        await recordProductionCutLog(supabase, {
          target_date: serviceDateStr,
          status: 'SUCCESS',
          total_viandas: grandTotal,
          recipient: targetEmail,
          resend_email_id: sendResult.id || null,
          metadata: {
            type: 'consolidated',
            shows: showsCombined,
            grandTrad,
            grandVeg,
            grandSintacc,
            grandVegan,
            grandWater,
            cc: cleanCc
          }
        })
      } else {
        await recordProductionCutLog(supabase, {
          target_date: serviceDateStr,
          status: 'FAILED',
          total_viandas: grandTotal,
          recipient: targetEmail,
          error_message: sendResult.error || 'Error al enviar correo por Resend',
          metadata: {
            type: 'consolidated',
            shows: showsCombined,
            grandTrad,
            grandVeg,
            grandSintacc,
            grandVegan,
            grandWater,
            cc: cleanCc
          }
        })
      }
    }

    return {
      success: sendResult.success,
      type: "consolidated_sent",
      date: serviceDateStr,
      dateFormatted: formattedDate,
      eventsCount: events.length,
      shows: showsCombined,
      error: sendResult.error,
      summary: summaryData
    }
  } catch (err: any) {
    console.error("[sendConsolidatedProductionCutEmail Error]", err)
    if (!dryRun) {
      try {
        const supabase = getEmailSupabaseClient()
        await recordProductionCutLog(supabase, {
          target_date: serviceDateStr || new Date().toISOString().slice(0, 10),
          status: 'FAILED',
          total_viandas: 0,
          recipient: targetEmail || DEFAULT_PRODUCTION_EMAIL,
          error_message: err.message
        })
      } catch (_) {}
    }
    return { success: false, error: err.message }
  }
}

export async function sendDailyProductionCutSchedule(params: {
  targetDate?: string
  targetEmail?: string
  ccEmail?: string
  dryRun?: boolean
  force?: boolean
} = {}) {
  // Envío programado diario oficial (Cron de Netlify / manual) a Graciela con copia a Fernando
  const isCustomTarget = !!params.targetEmail && params.targetEmail.trim().toLowerCase() !== DEFAULT_PRODUCTION_EMAIL.toLowerCase()
  const defaultCc = isCustomTarget ? undefined : DEFAULT_ADMIN_EMAIL

  return sendConsolidatedProductionCutEmail({
    targetDate: params.targetDate,
    targetEmail: params.targetEmail || DEFAULT_PRODUCTION_EMAIL,
    ccEmail: params.ccEmail !== undefined ? params.ccEmail : defaultCc,
    dryRun: params.dryRun,
    force: params.force
  })
}



