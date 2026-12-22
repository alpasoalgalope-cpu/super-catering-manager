import crypto from "crypto"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { sendEmail, resolveSender } from "@/lib/email"
import { isGeminiConfigured, generateContentWithFallback } from "@/lib/gemini"
import { getArgentinaDateParts } from "@/lib/logistics-email"

// Destinatario único e inmutable: aprobación humana obligatoria.
// NUNCA envía correos a clientes ni prospectos.
export const GROWTH_DIGEST_RECIPIENT = "fschottenfeld@gmail.com"

export const PROSPECT_COOLDOWN_DAYS = 21
export const DORMANT_CLIENT_DAYS = 35
export const POST_SHOW_LOOKBACK_DAYS = 7
export const POST_SHOW_MIN_VIANDAS = 50
export const PROSPECT_ACTION_TTL_DAYS = 14
const GEMINI_BATCH_TIMEOUT_MS = 9500

export type ProspectStatus = "nuevo" | "contactado" | "en_conversacion" | "pausado" | "descartado"
export type AllowedProspectAction = "contactado" | "en_conversacion" | "pausado" | "descartado"

export const ALLOWED_PROSPECT_ACTIONS: AllowedProspectAction[] = [
  "contactado",
  "en_conversacion",
  "pausado",
  "descartado",
]

export interface MirrorDateItem {
  eventId: string
  eventDate: string
  showName: string
  venueName: string
  status: string
  isConfirmed: boolean
}

export interface ProspectSuggestion {
  id: string
  nombreAgencia: string
  canalContacto: string
  tipoServicio: string
  venuesHabituales: string[]
  estado: ProspectStatus
  ultimoContactoAt: string | null
  notas: string | null
  matchedEvent: MirrorDateItem | null
  matchReason: string
  draftMessage: string
}

export interface PortfolioFollowupSuggestion {
  kind: "post_show" | "dormant"
  companyName: string
  recipientHint: string
  reason: string
  contextDate: string
  showOrVenueRef: string
  viandasRef?: number
  suggestedUpcomingEvent?: MirrorDateItem | null
  draftMessage: string
}

export interface CommsIdea {
  channel: string
  title: string
  copy: string
}

export interface CommsMetricsSnapshot {
  periodLabel: string
  showsLast30d: number
  viandasLast30d: number
  ytdShows: number
  ytdViandas: number
  avgSatisfactionPct: number | null
}

export interface GrowthDigestData {
  generatedAtArg: string
  digestDateIso: string
  weekKey: string
  tuesdayOccurrenceInMonth: number
  includeCommsBlock: boolean
  prospectsTableAvailable: boolean
  aiModelUsed: string
  mirrorDates: MirrorDateItem[]
  prospects: ProspectSuggestion[]
  genericMirrorDraft: string | null
  followups: PortfolioFollowupSuggestion[]
  commsMetrics: CommsMetricsSnapshot | null
  commsIdeas: CommsIdea[]
}

function getGrowthSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (u, options) => fetch(u, { ...options, cache: "no-store" }),
    },
  })
}

function getSiteUrl(): string {
  return (process.env.URL || process.env.NEXT_PUBLIC_SITE_URL || "https://alpasoalgalope.netlify.app").replace(/\/$/, "")
}

function getHmacSecret(): string {
  const secret = (process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim()
  if (!secret) {
    throw new Error("No se encontró CRON_SECRET ni SUPABASE_SERVICE_ROLE_KEY para firmar links de prospectos.")
  }
  return secret
}

export function signProspectActionToken(params: {
  id: string
  action: AllowedProspectAction
  exp?: number
}): { exp: number; sig: string } {
  const exp = params.exp ?? Date.now() + PROSPECT_ACTION_TTL_DAYS * 24 * 60 * 60 * 1000
  const payload = `${params.id}.${params.action}.${exp}`
  const sig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("base64url")
  return { exp, sig }
}

export function verifyProspectActionToken(params: {
  id: string
  action: string
  exp: number
  sig: string
}): { valid: boolean; reason?: string } {
  if (!params.id || !params.sig || !Number.isFinite(params.exp)) {
    return { valid: false, reason: "Parámetros incompletos." }
  }
  if (!ALLOWED_PROSPECT_ACTIONS.includes(params.action as AllowedProspectAction)) {
    return { valid: false, reason: "Acción no permitida." }
  }
  if (Date.now() > params.exp) {
    return { valid: false, reason: "El enlace expiró (validez máxima: 14 días)." }
  }
  try {
    const payload = `${params.id}.${params.action}.${params.exp}`
    const expected = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("base64url")
    const expectedBuf = Buffer.from(expected, "utf8")
    const providedBuf = Buffer.from(params.sig, "utf8")
    if (expectedBuf.length !== providedBuf.length) {
      return { valid: false, reason: "Firma inválida." }
    }
    const ok = crypto.timingSafeEqual(expectedBuf, providedBuf)
    return ok ? { valid: true } : { valid: false, reason: "Firma inválida." }
  } catch {
    return { valid: false, reason: "Error verificando firma." }
  }
}

export function buildProspectActionUrl(id: string, action: AllowedProspectAction): string {
  const { exp, sig } = signProspectActionToken({ id, action })
  const qs = new URLSearchParams({ id, action, exp: String(exp), sig })
  return `${getSiteUrl()}/api/growth/prospect-action?${qs.toString()}`
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function daysBetweenIso(olderIso: string, newerIso: string): number {
  const a = new Date(`${olderIso.slice(0, 10)}T12:00:00Z`).getTime()
  const b = new Date(`${newerIso.slice(0, 10)}T12:00:00Z`).getTime()
  return Math.round((b - a) / (1000 * 60 * 60 * 24))
}

function normalizeText(value?: string | null): string {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
}

function venuesMatch(a: string, b: string): boolean {
  const na = normalizeText(a)
  const nb = normalizeText(b)
  if (!na || !nb) return false
  return na === nb || na.includes(nb) || nb.includes(na)
}

function formatDayMonthEs(isoDate: string): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`)
  const raw = d.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function formatShortDateEs(isoDate: string): string {
  if (!isoDate || !isoDate.includes("-")) return isoDate || "S/D"
  const [y, m, d] = isoDate.slice(0, 10).split("-")
  return `${d}/${m}/${y}`
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * Deterministic Argentine-Spanish fallback drafts (no fluff, ready to copy/paste).
 */
function buildFallbackProspectDraft(p: {
  nombreAgencia: string
  matchedEvent: MirrorDateItem | null
}): string {
  if (p.matchedEvent) {
    const fecha = formatDayMonthEs(p.matchedEvent.eventDate)
    return `Hola! ¿Cómo andan? Vi que arman traslados para shows en ${p.matchedEvent.venueName}. Nosotros ya vamos a estar operando viandas de regreso ahí el ${fecha} (${p.matchedEvent.showName}) con otras agencias y entregamos en mano al coordinador antes de salir. Si les sirve sumar el servicio sin costo operativo para ustedes, les paso cómo trabajamos.`
  }
  return `Hola! ¿Cómo andan? Somos Viandas Regreso: proveemos viandas listas para el regreso de recitales en AMBA (entrega directa en puerta de micro/combi al coordinador, con opción tradicional, veggie y sin TACC). Si les sirve tenerlo como opción para las próximas fechas que armen, les paso propuesta y valores.`
}

function buildFallbackFollowupDraft(f: Omit<PortfolioFollowupSuggestion, "draftMessage">): string {
  const isRV = normalizeText(f.companyName).includes("rv traslados")
  const greeting = isRV ? "Hola Ricardo, ¿cómo andás?" : `Hola equipo de ${f.companyName}, ¿cómo andan?`

  if (f.kind === "post_show") {
    const nextLine = f.suggestedUpcomingEvent
      ? ` Ya estamos organizando ${f.suggestedUpcomingEvent.showName} (${formatDayMonthEs(f.suggestedUpcomingEvent.eventDate)} en ${f.suggestedUpcomingEvent.venueName}), avisame cuando quieran que dejemos reservada la logística.`
      : " Cuando tengan confirmadas las próximas fechas, avisame y lo coordinamos con tiempo."
    return `${greeting} Te escribo para chequear cómo salió todo con las viandas de ${f.showOrVenueRef} (${formatShortDateEs(f.contextDate)}). ¿Algún comentario de los coordinadores o algo para ajustar?${nextLine}`
  }

  const upcomingLine = f.suggestedUpcomingEvent
    ? ` Te escribo porque el ${formatDayMonthEs(f.suggestedUpcomingEvent.eventDate)} ya estamos operando en ${f.suggestedUpcomingEvent.venueName} (${f.suggestedUpcomingEvent.showName}) y podemos sumar sus unidades sin problema.`
    : " Te escribo para dejarles la agenda abierta de cara a los próximos recitales."

  return `${greeting} Hace un tiempo que no coordinamos fecha juntos.${upcomingLine} Si arman micros para las próximas fechas, avisame y lo organizamos.`
}

function buildFallbackCommsIdeas(metrics: CommsMetricsSnapshot): CommsIdea[] {
  const satLine =
    metrics.avgSatisfactionPct != null
      ? ` con ${metrics.avgSatisfactionPct}% de satisfacción medida`
      : ""

  return [
    {
      channel: "Estado WhatsApp / IG Story",
      title: "Actividad operativa reciente",
      copy: `Últimos 30 días en ruta: ${metrics.showsLast30d} fechas operadas y ${metrics.viandasLast30d.toLocaleString("es-AR")} viandas entregadas al regreso de recitales${satLine}. Entrega directa en puerta de micro, en tiempo y forma. ¿Armás traslados en AMBA? Escribinos y coordinamos tus próximas fechas.`,
    },
    {
      channel: "LinkedIn / IG Post B2B",
      title: "Confiabilidad para agencias de traslados",
      copy: `En lo que va del año ya entregamos ${metrics.ytdViandas.toLocaleString("es-AR")} viandas en ${metrics.ytdShows} shows de AMBA, trabajando codo a codo con agencias de combis y micros. Menús tradicionales, vegetarianos y Sin TACC listos para repartir en el regreso, sin carga operativa para el organizador. Si operás traslados a recitales, conversemos para sumarte a las fechas que ya cubrimos.`,
    },
  ]
}

/**
 * Single batched Gemini call (timeout <= 9.5s) returning JSON for ALL drafts together.
 * Never throws; returns static-fallback cleanly on any error or timeout.
 */
async function refineDraftsWithGeminiBatch(input: {
  prospects: ProspectSuggestion[]
  followups: PortfolioFollowupSuggestion[]
  includeCommsBlock: boolean
  commsMetrics: CommsMetricsSnapshot | null
  commsIdeas: CommsIdea[]
}): Promise<{
  prospects: ProspectSuggestion[]
  followups: PortfolioFollowupSuggestion[]
  commsIdeas: CommsIdea[]
  modelUsed: string
}> {
  if (!isGeminiConfigured()) {
    return {
      prospects: input.prospects,
      followups: input.followups,
      commsIdeas: input.commsIdeas,
      modelUsed: "static-fallback",
    }
  }

  if (input.prospects.length === 0 && input.followups.length === 0 && !input.includeCommsBlock) {
    return {
      prospects: input.prospects,
      followups: input.followups,
      commsIdeas: input.commsIdeas,
      modelUsed: "static-fallback",
    }
  }

  const prompt = `Sos el asistente comercial de Fernando (Viandas Regreso / Al Paso Al Galope), un servicio B2B de viandas para pasajeros que viajan en combis/micros a recitales en AMBA (Buenos Aires, Argentina).
Reglas estrictas de tono y negocio:
- Español rioplatense natural, profesional, directo, corto y SIN HUMO ni frases de venta agresiva ("oferta imperdible", "revolucionario", emojis excesivos).
- PROHIBIDO mencionar o contactar pasajeros de RV Traslados; si hay un seguimiento a RV Traslados, siempre hablarle directo a Ricardo (relación B2B).
- En Comunicación (si se pide), usar únicamente cifras agregadas reales, SIN nombrar clientes ni artistas específicos.

Devolvé ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "prospectDrafts": [ { "id": "...", "draft": "texto corto de 3-4 líneas listo para copiar y pegar en WhatsApp o IG" } ],
  "followupDrafts": [ { "companyName": "...", "draft": "texto corto y cálido de 2-4 líneas listo para WhatsApp" } ],
  "commsIdeas": [ { "channel": "Estado WhatsApp / IG Story", "title": "...", "copy": "..." }, { "channel": "LinkedIn / IG Post B2B", "title": "...", "copy": "..." } ]
}

Datos reales para redactar:
1) PROSPECTOS B2B (Calendario Espejo):
${JSON.stringify(
  input.prospects.map((p) => ({
    id: p.id,
    agencia: p.nombreAgencia,
    canal: p.canalContacto,
    servicio: p.tipoServicio,
    estado: p.estado,
    notas: p.notas,
    fechaEspejo: p.matchedEvent
      ? `${formatDayMonthEs(p.matchedEvent.eventDate)} — ${p.matchedEvent.showName} en ${p.matchedEvent.venueName}`
      : "Agenda AMBA abierta",
  }))
)}

2) SEGUIMIENTOS CARTERA ACTUAL:
${JSON.stringify(
  input.followups.map((f) => ({
    tipo: f.kind,
    companyName: f.companyName,
    destinatario: f.recipientHint,
    motivo: f.reason,
    proximaFechaAfin: f.suggestedUpcomingEvent
      ? `${formatDayMonthEs(f.suggestedUpcomingEvent.eventDate)} — ${f.suggestedUpcomingEvent.showName} en ${f.suggestedUpcomingEvent.venueName}`
      : null,
  }))
)}

3) BLOQUE COMUNICACIÓN (${input.includeCommsBlock ? "GENERAR 2 IDEAS" : "OMITIR: devolver array vacío []"}):
${input.includeCommsBlock && input.commsMetrics ? JSON.stringify(input.commsMetrics) : "null"}`

  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Gemini batch timeout")), GEMINI_BATCH_TIMEOUT_MS)
    )
    const aiRes = await Promise.race([
      generateContentWithFallback(prompt, { responseMimeType: "application/json" }),
      timeoutPromise,
    ])

    const cleaned = aiRes.text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim()

    const parsed = JSON.parse(cleaned)

    const prospectDraftMap = new Map<string, string>()
    if (Array.isArray(parsed?.prospectDrafts)) {
      parsed.prospectDrafts.forEach((d: any) => {
        if (d?.id && typeof d?.draft === "string" && d.draft.trim().length > 15) {
          prospectDraftMap.set(String(d.id), d.draft.trim())
        }
      })
    }

    const followupDraftMap = new Map<string, string>()
    if (Array.isArray(parsed?.followupDrafts)) {
      parsed.followupDrafts.forEach((d: any) => {
        if (d?.companyName && typeof d?.draft === "string" && d.draft.trim().length > 15) {
          followupDraftMap.set(normalizeText(d.companyName), d.draft.trim())
        }
      })
    }

    const refinedProspects = input.prospects.map((p) => ({
      ...p,
      draftMessage: prospectDraftMap.get(p.id) || p.draftMessage,
    }))

    const refinedFollowups = input.followups.map((f) => ({
      ...f,
      draftMessage: followupDraftMap.get(normalizeText(f.companyName)) || f.draftMessage,
    }))

    let refinedComms = input.commsIdeas
    if (input.includeCommsBlock && Array.isArray(parsed?.commsIdeas) && parsed.commsIdeas.length > 0) {
      const valid = parsed.commsIdeas
        .filter((c: any) => typeof c?.copy === "string" && c.copy.trim().length > 20)
        .slice(0, 2)
        .map((c: any) => ({
          channel: String(c.channel || "WhatsApp / Redes").trim(),
          title: String(c.title || "Presencia operativa").trim(),
          copy: String(c.copy).trim(),
        }))
      if (valid.length > 0) refinedComms = valid
    }

    return {
      prospects: refinedProspects,
      followups: refinedFollowups,
      commsIdeas: refinedComms,
      modelUsed: aiRes.modelUsed,
    }
  } catch (err: any) {
    console.warn("[growth-digest] Gemini batch fallback a plantillas estáticas:", err?.message || err)
    return {
      prospects: input.prospects,
      followups: input.followups,
      commsIdeas: input.commsIdeas,
      modelUsed: "static-fallback",
    }
  }
}

export async function buildGrowthDigest(options: {
  referenceDate?: Date
  forceComms?: boolean
  skipAi?: boolean
} = {}): Promise<GrowthDigestData> {
  const supabase = getGrowthSupabaseClient()
  const nowArg = getArgentinaDateParts(options.referenceDate)
  const todayIso = nowArg.isoDate
  const plus30Iso = addDaysIso(todayIso, 30)
  const minus7Iso = addDaysIso(todayIso, -7)
  const minus30Iso = addDaysIso(todayIso, -30)
  const ytdStartIso = `${nowArg.year}-01-01`
  const cooldownCutoffMs =
    new Date(`${todayIso}T12:00:00Z`).getTime() - PROSPECT_COOLDOWN_DAYS * 24 * 60 * 60 * 1000

  // 1er y 3er martes del mes calculado estrictamente en hora ARG
  const tuesdayOccurrenceInMonth = Math.ceil(nowArg.day / 7)
  const includeCommsBlock =
    Boolean(options.forceComms) || tuesdayOccurrenceInMonth === 1 || tuesdayOccurrenceInMonth === 3

  // Fetch all required operational & CRM data in parallel (NEVER querying online_customers / passenger PII!)
  const [
    upcomingEventsRes,
    prospectsRes,
    clientsRes,
    salesHeadersRes,
    futureProjectionsRes,
    satisfactionRes,
  ] = await Promise.all([
    supabase
      .from("events_master")
      .select("id, event_date, show_name, status, venues(name)")
      .gte("event_date", todayIso)
      .lte("event_date", plus30Iso)
      .order("event_date", { ascending: true }),
    supabase
      .from("crm_prospects")
      .select("*")
      .in("estado", ["nuevo", "contactado", "en_conversacion"]),
    supabase.from("clients").select("id, name, contact_name, phone, email"),
    supabase
      .from("event_sales_headers")
      .select(`
        id, event_master_id, company_name, company, event_date, total_amount,
        events_master ( id, event_date, show_name, status, venues(name) )
      `)
      .gte("event_date", addDaysIso(todayIso, -365)),
    supabase
      .from("event_projections")
      .select("company_name, events_master!inner(event_date, status)")
      .gte("events_master.event_date", todayIso),
    includeCommsBlock
      ? supabase
          .from("event_satisfaction")
          .select("respuestas_excelente, respuestas_muy_bueno, respuestas_bueno, respuestas_regular, respuestas_malo")
      : Promise.resolve({ data: [] as any[], error: null }),
  ])

  // --- Mirror dates (next 30 days, confirmed prioritized, excluding cancelled) ---
  const rawUpcoming = (upcomingEventsRes.data || []).filter(
    (e: any) => !normalizeText(e.status).includes("cancel")
  )
  const mirrorDates: MirrorDateItem[] = rawUpcoming
    .map((e: any) => {
      const v = Array.isArray(e.venues) ? e.venues[0] : e.venues
      const st = normalizeText(e.status)
      return {
        eventId: e.id,
        eventDate: String(e.event_date).slice(0, 10),
        showName: String(e.show_name || "Show").trim(),
        venueName: String(v?.name || "Venue AMBA").trim(),
        status: e.status || "pendiente",
        isConfirmed: st.includes("confirmado"),
      }
    })
    .sort((a, b) => Number(b.isConfirmed) - Number(a.isConfirmed) || a.eventDate.localeCompare(b.eventDate))

  const confirmedMirrorDates = mirrorDates.filter((m) => m.isConfirmed)
  const effectiveMirrorPool = confirmedMirrorDates.length > 0 ? confirmedMirrorDates : mirrorDates

  // --- BLOCK 1: Radar de Prospectos (max 3, 21-day cooldown) ---
  let prospectsTableAvailable = true
  let rawProspects: any[] = []
  if (prospectsRes.error) {
    if (
      prospectsRes.error.code === "PGRST205" ||
      prospectsRes.error.code === "42P01" ||
      prospectsRes.error.message?.includes("crm_prospects")
    ) {
      prospectsTableAvailable = false
    } else {
      console.warn("[growth-digest] Error consultando crm_prospects:", prospectsRes.error.message)
    }
  } else {
    rawProspects = prospectsRes.data || []
  }

  const eligibleProspects = rawProspects.filter((p) => {
    if (!p.ultimo_contacto_at) return true
    const lastMs = new Date(p.ultimo_contacto_at).getTime()
    return Number.isNaN(lastMs) || lastMs <= cooldownCutoffMs
  })

  const scoredProspects = eligibleProspects.map((p) => {
    const venuesHab: string[] = Array.isArray(p.venues_habituales) ? p.venues_habituales : []
    // Find nearest upcoming mirror event matching any of the prospect's usual venues
    const sortedByDate = [...effectiveMirrorPool].sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    const matched =
      sortedByDate.find((ev) => venuesHab.some((vh) => venuesMatch(vh, ev.venueName))) ||
      sortedByDate[0] ||
      null

    const hasExactVenueMatch = Boolean(
      matched && venuesHab.some((vh) => venuesMatch(vh, matched.venueName))
    )

    let score = 0
    if (hasExactVenueMatch) score += 35
    if (matched?.isConfirmed) score += 10
    if (p.estado === "nuevo") score += 15
    else if (p.estado === "en_conversacion") score += 12
    else if (p.estado === "contactado") score += 5
    if (/combi|minibus|traslado|amba/i.test(String(p.tipo_servicio || ""))) score += 10

    const matchReason = hasExactVenueMatch && matched
      ? `Coincide con ${matched.venueName} — ya operamos ${matched.showName} el ${formatDayMonthEs(matched.eventDate)}`
      : matched
      ? `Próxima fecha espejo: ${matched.showName} (${formatDayMonthEs(matched.eventDate)} en ${matched.venueName})`
      : "Agencia priorizada para abrir conversación B2B"

    const item: ProspectSuggestion = {
      id: p.id,
      nombreAgencia: String(p.nombre_agencia || "Agencia").trim(),
      canalContacto: String(p.canal_contacto || "WhatsApp / IG").trim(),
      tipoServicio: String(p.tipo_servicio || "Combis / Minibuses AMBA").trim(),
      venuesHabituales: venuesHab,
      estado: p.estado as ProspectStatus,
      ultimoContactoAt: p.ultimo_contacto_at || null,
      notas: p.notas || null,
      matchedEvent: matched,
      matchReason,
      draftMessage: buildFallbackProspectDraft({
        nombreAgencia: String(p.nombre_agencia || "Agencia").trim(),
        matchedEvent: matched,
      }),
    }

    return { item, score }
  })

  scoredProspects.sort((a, b) => b.score - a.score)
  const prospects = scoredProspects.slice(0, 3).map((s) => s.item)

  const nearestMirror = [...effectiveMirrorPool].sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0] || null
  const genericMirrorDraft =
    prospects.length === 0
      ? buildFallbackProspectDraft({ nombreAgencia: "Agencia", matchedEvent: nearestMirror })
      : null

  // --- BLOCK 2: Seguimiento y Reactivación de Cartera Actual (max 2) ---
  const salesHeaders = salesHeadersRes.data || []
  const headerIds = salesHeaders.map((h: any) => h.id)
  const soldByHeader = new Map<string, number>()

  if (headerIds.length > 0) {
    const batchSize = 80
    for (let i = 0; i < headerIds.length; i += batchSize) {
      const batch = headerIds.slice(i, i + batchSize)
      const { data: uRows } = await supabase
        .from("event_sales_units")
        .select("header_id, sold_qty, liberated_qty")
        .in("header_id", batch)
      ;(uRows || []).forEach((u: any) => {
        const qty = (Number(u.sold_qty) || 0) + (Number(u.liberated_qty) || 0)
        soldByHeader.set(u.header_id, (soldByHeader.get(u.header_id) || 0) + qty)
      })
    }
  }

  // Track future scheduled companies (so we don't call an agency "dormant" if it already has an upcoming show booked!)
  const companiesWithFutureShows = new Set<string>()
  ;(futureProjectionsRes.data || []).forEach((p: any) => {
    const em = Array.isArray(p.events_master) ? p.events_master[0] : p.events_master
    if (em && !normalizeText(em.status).includes("cancel")) {
      const k = normalizeText(p.company_name)
      if (k) companiesWithFutureShows.add(k)
    }
  })

  const clientContactMap = new Map<string, { name: string; contact?: string; phone?: string }>()
  ;(clientsRes.data || []).forEach((c: any) => {
    const k = normalizeText(c.name)
    if (k) {
      clientContactMap.set(k, {
        name: String(c.name).trim(),
        contact: c.contact_name || undefined,
        phone: c.phone || undefined,
      })
    }
  })

  // Aggregate per-company history & detect Post-Show candidates (last 7 days)
  const companyHistory = new Map<
    string,
    {
      displayName: string
      lastEventDate: string
      lastShowName: string
      lastVenueName: string
      lastViandas: number
      totalEvents: number
      totalViandas: number
      venues: Set<string>
    }
  >()

  const postShowCandidates: Array<{
    companyName: string
    eventDate: string
    showName: string
    venueName: string
    viandas: number
  }> = []

  // Aggregate metrics for Block 3
  const shows30Set = new Set<string>()
  let viandas30 = 0
  const showsYtdSet = new Set<string>()
  let viandasYtd = 0

  salesHeaders.forEach((h: any) => {
    const em = Array.isArray(h.events_master) ? h.events_master[0] : h.events_master
    const evDate = String(em?.event_date || h.event_date || "").slice(0, 10)
    if (!evDate || evDate >= todayIso) return
    if (normalizeText(em?.status).includes("cancel")) return

    const compRaw = String(h.company_name || h.company || "").trim()
    if (!compRaw) return
    const compKey = normalizeText(compRaw)
    const displayName = clientContactMap.get(compKey)?.name || compRaw
    const viandas = soldByHeader.get(h.id) || 0
    if (viandas <= 0) return

    const venueObj = em?.venues ? (Array.isArray(em.venues) ? em.venues[0] : em.venues) : null
    const venueName = String(venueObj?.name || "S/D").trim()
    const showName = String(em?.show_name || "Show").trim()

    // Comms metrics aggregation (strictly anonymized counts)
    if (evDate >= minus30Iso && evDate < todayIso) {
      if (h.event_master_id) shows30Set.add(h.event_master_id)
      viandas30 += viandas
    }
    if (evDate >= ytdStartIso && evDate < todayIso) {
      if (h.event_master_id) showsYtdSet.add(h.event_master_id)
      viandasYtd += viandas
    }

    // Company history
    const prev = companyHistory.get(compKey)
    if (!prev) {
      companyHistory.set(compKey, {
        displayName,
        lastEventDate: evDate,
        lastShowName: showName,
        lastVenueName: venueName,
        lastViandas: viandas,
        totalEvents: 1,
        totalViandas: viandas,
        venues: new Set(venueName !== "S/D" ? [venueName] : []),
      })
    } else {
      prev.totalEvents += 1
      prev.totalViandas += viandas
      if (venueName !== "S/D") prev.venues.add(venueName)
      if (evDate > prev.lastEventDate) {
        prev.lastEventDate = evDate
        prev.lastShowName = showName
        prev.lastVenueName = venueName
        prev.lastViandas = viandas
      }
    }

    // Post-show candidate (last 7 days, >= 50 viandas)
    if (evDate >= minus7Iso && evDate < todayIso && viandas >= POST_SHOW_MIN_VIANDAS) {
      postShowCandidates.push({
        companyName: displayName,
        eventDate: evDate,
        showName,
        venueName,
        viandas,
      })
    }
  })

  postShowCandidates.sort((a, b) => b.viandas - a.viandas || b.eventDate.localeCompare(a.eventDate))

  const sortedMirrorAsc = [...effectiveMirrorPool].sort((a, b) => a.eventDate.localeCompare(b.eventDate))

  const buildRecipientHint = (companyName: string): string => {
    if (normalizeText(companyName).includes("rv traslados")) {
      return "Ricardo (RV Traslados — B2B directo, nunca pasajeros)"
    }
    const c = clientContactMap.get(normalizeText(companyName))
    if (c?.contact && c?.phone) return `${c.contact} (${c.phone})`
    if (c?.contact) return c.contact
    if (c?.phone) return c.phone
    return `Contacto comercial de ${companyName}`
  }

  const dormantCandidates: Array<{
    companyName: string
    daysSinceLast: number
    lastEventDate: string
    lastShowName: string
    lastVenueName: string
    lastViandas: number
    totalEvents: number
    suggestedUpcoming: MirrorDateItem | null
  }> = []

  companyHistory.forEach((hist, compKey) => {
    const daysSinceLast = daysBetweenIso(hist.lastEventDate, todayIso)
    if (daysSinceLast < DORMANT_CLIENT_DAYS) return
    if (companiesWithFutureShows.has(compKey)) return

    const histVenues = Array.from(hist.venues)
    const suggestedUpcoming =
      sortedMirrorAsc.find((ev) => histVenues.some((v) => venuesMatch(v, ev.venueName))) ||
      sortedMirrorAsc[0] ||
      null

    dormantCandidates.push({
      companyName: hist.displayName,
      daysSinceLast,
      lastEventDate: hist.lastEventDate,
      lastShowName: hist.lastShowName,
      lastVenueName: hist.lastVenueName,
      lastViandas: hist.lastViandas,
      totalEvents: hist.totalEvents,
      suggestedUpcoming,
    })
  })

  // Prioritize frequent clients who haven't ordered in 35+ days
  dormantCandidates.sort((a, b) => b.totalEvents - a.totalEvents || a.daysSinceLast - b.daysSinceLast)

  const followups: PortfolioFollowupSuggestion[] = []
  const usedCompanies = new Set<string>()

  const pushPostShow = (ps: (typeof postShowCandidates)[number]) => {
    const k = normalizeText(ps.companyName)
    if (usedCompanies.has(k)) return
    usedCompanies.add(k)
    const nextEvent =
      sortedMirrorAsc.find((ev) => venuesMatch(ev.venueName, ps.venueName)) || sortedMirrorAsc[0] || null
    const base: Omit<PortfolioFollowupSuggestion, "draftMessage"> = {
      kind: "post_show",
      companyName: ps.companyName,
      recipientHint: buildRecipientHint(ps.companyName),
      reason: `Post-show reciente: ${ps.viandas} viandas en ${ps.showName} (${ps.venueName}) el ${formatShortDateEs(ps.eventDate)}.`,
      contextDate: ps.eventDate,
      showOrVenueRef: `${ps.showName} (${ps.venueName})`,
      viandasRef: ps.viandas,
      suggestedUpcomingEvent: nextEvent,
    }
    followups.push({ ...base, draftMessage: buildFallbackFollowupDraft(base) })
  }

  const pushDormant = (dc: (typeof dormantCandidates)[number]) => {
    const k = normalizeText(dc.companyName)
    if (usedCompanies.has(k)) return
    usedCompanies.add(k)
    const base: Omit<PortfolioFollowupSuggestion, "draftMessage"> = {
      kind: "dormant",
      companyName: dc.companyName,
      recipientHint: buildRecipientHint(dc.companyName),
      reason: `Sin pedidos hace ${dc.daysSinceLast} días (último: ${dc.lastShowName} en ${dc.lastVenueName} · ${dc.lastViandas} u.; ${dc.totalEvents} shows históricos).`,
      contextDate: dc.lastEventDate,
      showOrVenueRef: `${dc.lastShowName} (${dc.lastVenueName})`,
      viandasRef: dc.lastViandas,
      suggestedUpcomingEvent: dc.suggestedUpcoming,
    }
    followups.push({ ...base, draftMessage: buildFallbackFollowupDraft(base) })
  }

  // Up to 2 followups total: prefer 1 post-show + 1 dormant, then fill up to 2
  if (postShowCandidates.length > 0) pushPostShow(postShowCandidates[0])
  if (dormantCandidates.length > 0 && followups.length < 2) pushDormant(dormantCandidates[0])
  if (followups.length < 2 && postShowCandidates.length > 1) pushPostShow(postShowCandidates[1])
  if (followups.length < 2 && dormantCandidates.length > 1) pushDormant(dormantCandidates[1])

  // --- BLOCK 3: Comunicación y Presencia Mínima (ONLY 1st & 3rd Tuesday of the month) ---
  let commsMetrics: CommsMetricsSnapshot | null = null
  let commsIdeas: CommsIdea[] = []

  if (includeCommsBlock) {
    let avgSatisfactionPct: number | null = null
    const satRows = satisfactionRes.data || []
    if (satRows.length > 0) {
      let weightedSum = 0
      let totalVotes = 0
      satRows.forEach((r: any) => {
        const e = Number(r.respuestas_excelente) || 0
        const mb = Number(r.respuestas_muy_bueno) || 0
        const b = Number(r.respuestas_bueno) || 0
        const reg = Number(r.respuestas_regular) || 0
        const m = Number(r.respuestas_malo) || 0
        const tot = e + mb + b + reg + m
        if (tot > 0) {
          weightedSum += e * 100 + mb * 80 + b * 60 + reg * 40 + m * 10
          totalVotes += tot
        }
      })
      if (totalVotes > 0) avgSatisfactionPct = Math.round(weightedSum / totalVotes)
    }

    commsMetrics = {
      periodLabel: `Últimos 30 días (${formatShortDateEs(minus30Iso)} al ${formatShortDateEs(todayIso)})`,
      showsLast30d: shows30Set.size,
      viandasLast30d: viandas30,
      ytdShows: showsYtdSet.size,
      ytdViandas: viandasYtd,
      avgSatisfactionPct,
    }
    commsIdeas = buildFallbackCommsIdeas(commsMetrics)
  }

  // --- Single batched Gemini call (with <= 9.5s timeout + deterministic static fallback) ---
  let finalProspects = prospects
  let finalFollowups = followups
  let finalCommsIdeas = commsIdeas
  let aiModelUsed = "static-fallback"

  if (!options.skipAi) {
    const aiOut = await refineDraftsWithGeminiBatch({
      prospects,
      followups,
      includeCommsBlock,
      commsMetrics,
      commsIdeas,
    })
    finalProspects = aiOut.prospects
    finalFollowups = aiOut.followups
    finalCommsIdeas = aiOut.commsIdeas
    aiModelUsed = aiOut.modelUsed
  }

  return {
    generatedAtArg: `${formatShortDateEs(todayIso)} ${nowArg.timeStr} hs`,
    digestDateIso: todayIso,
    weekKey: todayIso,
    tuesdayOccurrenceInMonth,
    includeCommsBlock,
    prospectsTableAvailable,
    aiModelUsed,
    mirrorDates: mirrorDates.slice(0, 8),
    prospects: finalProspects,
    genericMirrorDraft,
    followups: finalFollowups,
    commsMetrics,
    commsIdeas: finalCommsIdeas,
  }
}

export function generateGrowthDigestHtml(digest: GrowthDigestData): string {
  const mirrorChipsHtml =
    digest.mirrorDates.length === 0
      ? `<span style="font-size: 12px; color: #94a3b8;">Sin shows cargados en los próximos 30 días.</span>`
      : digest.mirrorDates
          .map(
            (m) => `
          <span style="display:inline-block; margin: 3px 4px 3px 0; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; background-color: ${
            m.isConfirmed ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)"
          }; border: 1px solid ${
              m.isConfirmed ? "rgba(52, 211, 153, 0.45)" : "rgba(251, 191, 36, 0.45)"
            }; color: ${m.isConfirmed ? "#a7f3d0" : "#fde68a"};">
            ${escapeHtml(formatDayMonthEs(m.eventDate))} · ${escapeHtml(m.venueName)} (${escapeHtml(m.showName)})
          </span>`
          )
          .join("")

  const prospectsHtml =
    digest.prospects.length === 0
      ? `
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 18px;">
          <p style="margin: 0 0 8px; font-size: 13px; color: #334155; font-weight: 700;">
            ${
              digest.prospectsTableAvailable
                ? "No hay prospectos elegibles esta semana (o todos fueron contactados en los últimos 21 días)."
                : "Todavía falta ejecutar la migración 042_growth_prospects_and_digest_logs.sql en Supabase."
            }
          </p>
          ${
            digest.genericMirrorDraft
              ? `<div style="margin-top: 10px; background:#ffffff; border: 1px dashed #94a3b8; border-radius: 12px; padding: 12px 14px; font-size: 13px; color: #0f172a; line-height: 1.5;">
                  <div style="font-size: 10px; font-weight: 900; color: #4f46e5; text-transform: uppercase; margin-bottom: 4px;">Borrador base para nueva agencia (Calendario Espejo):</div>
                  ${escapeHtml(digest.genericMirrorDraft)}
                </div>`
              : ""
          }
        </div>`
      : digest.prospects
          .map((p, idx) => {
            let actionsHtml = ""
            try {
              const urlContactado = buildProspectActionUrl(p.id, "contactado")
              const urlConv = buildProspectActionUrl(p.id, "en_conversacion")
              const urlPausar = buildProspectActionUrl(p.id, "pausado")
              actionsHtml = `
                <div style="margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0;">
                  <span style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; margin-right: 8px;">Actualizar estado (con confirmación):</span>
                  <a href="${urlContactado}" style="display:inline-block; margin: 3px 4px 3px 0; padding: 5px 10px; background:#0f172a; color:#ffffff; border-radius: 8px; font-size: 11px; font-weight: 800; text-decoration: none;">✓ Marcar Contactado</a>
                  <a href="${urlConv}" style="display:inline-block; margin: 3px 4px 3px 0; padding: 5px 10px; background:#4f46e5; color:#ffffff; border-radius: 8px; font-size: 11px; font-weight: 800; text-decoration: none;">💬 En Conversación</a>
                  <a href="${urlPausar}" style="display:inline-block; margin: 3px 0; padding: 5px 10px; background:#f1f5f9; color:#475569; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11px; font-weight: 800; text-decoration: none;">⏸ Pausar</a>
                </div>`
            } catch {
              actionsHtml = ""
            }

            return `
              <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 18px; margin-bottom: 12px;">
                <div style="font-size: 10px; font-weight: 900; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.6px;">
                  PROSPECTO #${idx + 1} · ${escapeHtml(p.estado)} · ${escapeHtml(p.tipoServicio)}
                </div>
                <div style="font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 3px;">
                  ${escapeHtml(p.nombreAgencia)}
                  <span style="font-size: 12px; font-weight: 700; color: #0369a1; margin-left: 6px;">(${escapeHtml(p.canalContacto)})</span>
                </div>
                <div style="font-size: 12px; color: #166534; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 6px 10px; margin-top: 8px; font-weight: 700;">
                  📅 ${escapeHtml(p.matchReason)}
                </div>
                ${
                  p.notas
                    ? `<div style="font-size: 11px; color: #64748b; margin-top: 6px;">Nota interna: ${escapeHtml(p.notas)}</div>`
                    : ""
                }
                <div style="margin-top: 10px; background-color: #f8fafc; border-left: 4px solid #4f46e5; border-radius: 8px; padding: 12px 14px; font-size: 13px; color: #0f172a; line-height: 1.55;">
                  <div style="font-size: 9px; font-weight: 900; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Borrador listo para copiar y pegar:</div>
                  ${escapeHtml(p.draftMessage)}
                </div>
                ${actionsHtml}
              </div>`
          })
          .join("")

  const followupsHtml =
    digest.followups.length === 0
      ? `<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 18px; font-size: 13px; color: #475569; font-weight: 600;">
           ✓ Sin seguimientos urgentes esta semana (sin eventos &gt;${POST_SHOW_MIN_VIANDAS} u. en los últimos ${POST_SHOW_LOOKBACK_DAYS} días ni clientes habituales dormidos hace más de ${DORMANT_CLIENT_DAYS} días).
         </div>`
      : digest.followups
          .map((f) => {
            const isPostShow = f.kind === "post_show"
            const badgeBg = isPostShow ? "#dbeafe" : "#fef3c7"
            const badgeColor = isPostShow ? "#1e40af" : "#92400e"
            const badgeLabel = isPostShow ? "POST-SHOW (ÚLT. 7 DÍAS)" : "REACTIVACIÓN CARTERA"

            return `
              <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px 18px; margin-bottom: 12px;">
                <div>
                  <span style="display:inline-block; background:${badgeBg}; color:${badgeColor}; font-size: 10px; font-weight: 900; padding: 3px 8px; border-radius: 999px; letter-spacing: 0.5px;">
                    ${badgeLabel}
                  </span>
                </div>
                <div style="font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 6px;">
                  ${escapeHtml(f.companyName)}
                </div>
                <div style="font-size: 11px; color: #475569; font-weight: 700; margin-top: 2px;">
                  Contacto: ${escapeHtml(f.recipientHint)}
                </div>
                <div style="font-size: 12px; color: #334155; margin-top: 6px;">
                  ${escapeHtml(f.reason)}
                </div>
                <div style="margin-top: 10px; background-color: #f8fafc; border-left: 4px solid ${isPostShow ? "#0284c7" : "#d97706"}; border-radius: 8px; padding: 12px 14px; font-size: 13px; color: #0f172a; line-height: 1.55;">
                  <div style="font-size: 9px; font-weight: 900; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Borrador listo para copiar y pegar:</div>
                  ${escapeHtml(f.draftMessage)}
                </div>
              </div>`
          })
          .join("")

  const commsBlockHtml = digest.includeCommsBlock
    ? `
      <tr>
        <td style="padding: 8px 28px 20px;">
          <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 12px;">
            <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
              3. Comunicación y Presencia Mínima (${digest.tuesdayOccurrenceInMonth}° martes del mes)
            </h2>
          </div>
          ${
            digest.commsMetrics
              ? `<div style="background:#f5f3ff; border: 1px solid #ddd6fe; border-radius: 12px; padding: 10px 14px; margin-bottom: 12px; font-size: 12px; color: #4c1d95; font-weight: 700;">
                  Métricas reales agregadas (sin datos sensibles): <strong>${digest.commsMetrics.showsLast30d} shows / ${digest.commsMetrics.viandasLast30d.toLocaleString("es-AR")} viandas</strong> en los últimos 30 días · <strong>${digest.commsMetrics.ytdShows} shows / ${digest.commsMetrics.ytdViandas.toLocaleString("es-AR")} viandas</strong> acumuladas este año${
                    digest.commsMetrics.avgSatisfactionPct != null
                      ? ` · Satisfacción promedio: <strong>${digest.commsMetrics.avgSatisfactionPct}%</strong>`
                      : ""
                  }.
                </div>`
              : ""
          }
          ${digest.commsIdeas
            .map(
              (idea) => `
            <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; margin-bottom: 10px;">
              <div style="font-size: 10px; font-weight: 900; color: #7c3aed; text-transform: uppercase; letter-spacing: 0.6px;">
                📣 ${escapeHtml(idea.channel)} — ${escapeHtml(idea.title)}
              </div>
              <div style="margin-top: 8px; font-size: 13px; color: #0f172a; line-height: 1.55; background: #fafafa; padding: 10px 12px; border-radius: 8px; border: 1px solid #f1f5f9;">
                ${escapeHtml(idea.copy)}
              </div>
            </div>`
            )
            .join("")}
        </td>
      </tr>`
    : ""

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Radar Comercial Semanal — ${formatShortDateEs(digest.digestDateIso)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 28px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 720px; background-color: #ffffff; border-radius: 22px; overflow: hidden; border: 1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #312e81 100%); padding: 30px 32px; color: #ffffff;">
              <div style="display:inline-block; background-color: rgba(251, 191, 36, 0.2); border: 1px solid rgba(251, 191, 36, 0.45); color: #fde68a; font-size: 10px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; padding: 5px 13px; border-radius: 999px; margin-bottom: 10px;">
                🎯 RADAR COMERCIAL B2B · SOLO BORRADORES (APROBACIÓN HUMANA)
              </div>
              <h1 style="margin: 0; font-size: 23px; font-weight: 900; color: #ffffff;">
                Oportunidades de Martes — 5 Minutos de Acción
              </h1>
              <p style="margin: 6px 0 0; font-size: 12px; color: #cbd5e1;">
                Emitido el ${escapeHtml(digest.generatedAtArg)} (ARG) · Exclusivo para ${GROWTH_DIGEST_RECIPIENT} · Nada fue enviado a clientes ni prospectos.
              </p>

              <!-- Calendario Espejo Strip -->
              <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.12);">
                <div style="font-size: 10px; font-weight: 900; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
                  Calendario Espejo (próximos 30 días en operación):
                </div>
                ${mirrorChipsHtml}
              </div>
            </td>
          </tr>

          <!-- Block 1: Prospectos -->
          <tr>
            <td style="padding: 24px 28px 12px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 12px;">
                <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                  1. Radar de Prospectos B2B — &ldquo;Calendario Espejo&rdquo; (${digest.prospects.length})
                </h2>
              </div>
              ${prospectsHtml}
            </td>
          </tr>

          <!-- Block 2: Cartera Actual -->
          <tr>
            <td style="padding: 12px 28px 16px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 12px;">
                <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                  2. Seguimiento y Reactivación de Cartera Actual (${digest.followups.length})
                </h2>
              </div>
              ${followupsHtml}
            </td>
          </tr>

          <!-- Block 3: Comms (only 1st & 3rd Tuesday) -->
          ${commsBlockHtml}

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 28px; font-size: 11px; color: #64748b; line-height: 1.5;">
              <strong>Reglas activas:</strong> Aprobación humana 100% manual · Enfoque densificar fechas confirmadas AMBA · Cero uso de datos de pasajeros de RV Traslados · Cooldown prospectos: ${PROSPECT_COOLDOWN_DAYS} días · Clientes dormidos: ${DORMANT_CLIENT_DAYS} días · Motor redacción: <code>${escapeHtml(digest.aiModelUsed)}</code>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

async function recordGrowthDigestLog(
  supabase: ReturnType<typeof getGrowthSupabaseClient>,
  entry: {
    week_key: string
    digest_date: string
    status: "SUCCESS" | "FAILED" | "SKIPPED_LOCK"
    recipient: string
    included_comms_block: boolean
    prospects_suggested: number
    followups_suggested: number
    ai_model_used: string | null
    resend_email_id?: string | null
    error_message?: string | null
    metadata?: any
  }
) {
  try {
    const { error } = await supabase.from("growth_digest_logs").insert([entry])
    if (error) {
      console.warn("[recordGrowthDigestLog] No se pudo insertar log (¿falta migración 042?):", error.message)
    }
  } catch (err) {
    console.warn("[recordGrowthDigestLog] Excepción al guardar log:", err)
  }
}

export async function sendGrowthDigestEmail(params: {
  dryRun?: boolean
  force?: boolean
  forceComms?: boolean
  skipAi?: boolean
} = {}) {
  const supabase = getGrowthSupabaseClient()
  const nowArg = getArgentinaDateParts()
  const weekKey = nowArg.isoDate
  const lockKey = `growth_digest_lock_${weekKey}`

  try {
    // 1. Anti-duplicate lock check (growth_digest_logs + settings fallback)
    if (!params.force && !params.dryRun) {
      let alreadySent = false
      const { data: logHit, error: logErr } = await supabase
        .from("growth_digest_logs")
        .select("id, triggered_at")
        .eq("week_key", weekKey)
        .eq("status", "SUCCESS")
        .limit(1)
        .maybeSingle()

      if (!logErr && logHit?.id) {
        alreadySent = true
      } else {
        const { data: settingLock } = await supabase
          .from("settings")
          .select("value")
          .eq("key", lockKey)
          .maybeSingle()
        if (settingLock?.value) alreadySent = true
      }

      if (alreadySent) {
        await recordGrowthDigestLog(supabase, {
          week_key: `${weekKey}_skip_${Date.now()}`,
          digest_date: weekKey,
          status: "SKIPPED_LOCK",
          recipient: GROWTH_DIGEST_RECIPIENT,
          included_comms_block: false,
          prospects_suggested: 0,
          followups_suggested: 0,
          ai_model_used: null,
          metadata: { originalWeekKey: weekKey },
        })
        return {
          success: true,
          skipped: true,
          reason: "LOCK_ACTIVE",
          message: `El Radar Comercial de hoy (${weekKey}) ya fue enviado. Usá force=true para reenviar.`,
        }
      }
    }

    // 2. Build digest + HTML
    const digest = await buildGrowthDigest({
      forceComms: params.forceComms,
      skipAi: params.skipAi,
    })
    const html = generateGrowthDigestHtml(digest)
    const commsTag = digest.includeCommsBlock ? " · 📣 Comunicación" : ""
    const subject = `🎯 Radar Comercial (${formatShortDateEs(digest.digestDateIso)}) — ${digest.prospects.length} prospectos · ${digest.followups.length} seguimientos${commsTag}`

    if (params.dryRun) {
      return {
        success: true,
        dryRun: true,
        recipient: GROWTH_DIGEST_RECIPIENT,
        subject,
        digest,
        html,
      }
    }

    // 3. Send exclusively to fschottenfeld@gmail.com via Resend
    const sendRes = await sendEmail({
      to: [GROWTH_DIGEST_RECIPIENT],
      subject,
      html,
      from: resolveSender("Radar Comercial Viandas Regreso"),
      replyTo: "alpaso.algalope@gmail.com",
    })

    if (sendRes.success) {
      try {
        await supabase.from("settings").upsert({
          key: lockKey,
          value: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      } catch {}

      await recordGrowthDigestLog(supabase, {
        week_key: params.force ? `${weekKey}_force_${Date.now()}` : weekKey,
        digest_date: digest.digestDateIso,
        status: "SUCCESS",
        recipient: GROWTH_DIGEST_RECIPIENT,
        included_comms_block: digest.includeCommsBlock,
        prospects_suggested: digest.prospects.length,
        followups_suggested: digest.followups.length,
        ai_model_used: digest.aiModelUsed,
        resend_email_id: sendRes.id || null,
        metadata: {
          prospectIds: digest.prospects.map((p) => p.id),
          followupCompanies: digest.followups.map((f) => f.companyName),
        },
      })
    } else {
      await recordGrowthDigestLog(supabase, {
        week_key: `${weekKey}_fail_${Date.now()}`,
        digest_date: digest.digestDateIso,
        status: "FAILED",
        recipient: GROWTH_DIGEST_RECIPIENT,
        included_comms_block: digest.includeCommsBlock,
        prospects_suggested: digest.prospects.length,
        followups_suggested: digest.followups.length,
        ai_model_used: digest.aiModelUsed,
        error_message: sendRes.error || "Error al enviar vía Resend",
      })
    }

    return {
      success: sendRes.success,
      recipient: GROWTH_DIGEST_RECIPIENT,
      resendId: sendRes.id || null,
      error: sendRes.error,
      digest,
    }
  } catch (err: any) {
    console.error("[sendGrowthDigestEmail Error]", err)
    return { success: false, error: err.message || "Error inesperado en Growth Digest" }
  }
}
