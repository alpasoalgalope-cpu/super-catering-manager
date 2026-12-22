import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { sendEmail, resolveSender } from "@/lib/email"

export type LogisticsScheduleType = "weekly" | "monthly"

export const DEFAULT_LOGISTICS_EMAIL = "trasladosergio@hotmail.com"
export const DEFAULT_LOGISTICS_CC = "fschottenfeld@gmail.com"
export const LOGISTICS_EMAIL_SETTING_KEY = "logistics_recipient_email"

export interface LogisticsCompanyBusDetail {
  company: string
  projectedPax: number
  projectedViandas: number
  busCount: number
}

export interface LogisticsShowItem {
  id: string
  eventDate: string
  showName: string
  status: string
  isConfirmed: boolean
  statusLabel: "Confirmado" | "A confirmar"
  venueName: string
  venueAddress: string
  projectedViandas: number
  realSold: number
  effectiveViandas: number
  estimatedBoxes: number
  companies: LogisticsCompanyBusDetail[]
  companiesSummaryText: string
  totalBusesAssigned: number
}

export interface LogisticsDayGroup {
  date: string
  dayShortLabel: string
  dayFullLabel: string
  events: LogisticsShowItem[]
  distinctVenuesCount: number
  isMultiVenueDay: boolean
  dayEffectiveViandas: number
  dayEstimatedBoxes: number
}

export interface LogisticsSchedulePreview {
  type: LogisticsScheduleType
  periodStart: string
  periodEnd: string
  periodLabel: string
  generatedAtArg: string
  currentTimeArg: string
  operatingDays: number
  totalEvents: number
  confirmedCount: number
  pendingCount: number
  totalProjectedViandas: number
  totalRealSold: number
  totalEffectiveViandas: number
  totalEstimatedBoxes: number
  multiVenueDaysCount: number
  days: LogisticsDayGroup[]
}

function getLogisticsSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (u, options) => fetch(u, { ...options, cache: "no-store" }),
    },
  })
}

export function getArgentinaDateParts(refDate: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
  const parts = formatter.formatToParts(refDate)
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "00"
  const year = parseInt(get("year"), 10)
  const month = parseInt(get("month"), 10)
  const day = parseInt(get("day"), 10)
  const hour = parseInt(get("hour"), 10)
  const minute = parseInt(get("minute"), 10)
  const isoDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  const timeStr = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
  // Noon UTC on that exact YYYY-MM-DD avoids any DST/midnight edge case when computing weekday
  const weekday = new Date(`${isoDate}T12:00:00Z`).getUTCDay() // 0 = Sun, 1 = Mon, ... 6 = Sat

  return { year, month, day, hour, minute, isoDate, timeStr, weekday }
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

/**
 * Checks whether today in America/Argentina/Buenos_Aires is the true last day of the month
 * (28/29 Feb, 30 Apr/Jun/Sep/Nov, 31 Jan/Mar/May/Jul/Aug/Oct/Dec) by checking if tomorrow is day 1.
 */
export function isLastDayOfMonthInArgentina(refDate: Date = new Date()): boolean {
  const today = getArgentinaDateParts(refDate)
  const tomorrowIso = addDaysIso(today.isoDate, 1)
  return tomorrowIso.endsWith("-01")
}

export function computeLogisticsPeriod(
  type: LogisticsScheduleType,
  options: { referenceDate?: Date; startDate?: string; endDate?: string; targetMonth?: string } = {}
): { periodStart: string; periodEnd: string; periodLabel: string; lockSuffix: string } {
  const nowArg = getArgentinaDateParts(options.referenceDate)

  if (options.startDate && options.endDate) {
    const startFmt = formatShortDateEs(options.startDate)
    const endFmt = formatShortDateEs(options.endDate)
    return {
      periodStart: options.startDate,
      periodEnd: options.endDate,
      periodLabel: `Del ${startFmt} al ${endFmt}`,
      lockSuffix: options.startDate,
    }
  }

  if (type === "weekly") {
    // Domingo (0) -> Lun (+1) a Dom (+7)
    // Lunes (1) -> este Lun (+0) a Dom (+6) (útil si se dispara manualmente el lunes)
    // Mar–Sáb (2..6) -> próximo Lun a Dom
    let offsetToMonday: number
    if (nowArg.weekday === 0) offsetToMonday = 1
    else if (nowArg.weekday === 1) offsetToMonday = 0
    else offsetToMonday = 8 - nowArg.weekday

    const periodStart = addDaysIso(nowArg.isoDate, offsetToMonday)
    const periodEnd = addDaysIso(periodStart, 6)
    const periodLabel = `Del ${formatWeekdayDayMonth(periodStart)} al ${formatWeekdayDayMonth(periodEnd)}`
    return { periodStart, periodEnd, periodLabel, lockSuffix: periodStart }
  }

  // Monthly: covers the entire NEXT calendar month (or explicit YYYY-MM)
  let targetYear = nowArg.year
  let targetMonth = nowArg.month + 1
  if (targetMonth > 12) {
    targetMonth = 1
    targetYear += 1
  }

  if (options.targetMonth && /^\d{4}-\d{2}$/.test(options.targetMonth)) {
    const [yStr, mStr] = options.targetMonth.split("-")
    targetYear = parseInt(yStr, 10)
    targetMonth = parseInt(mStr, 10)
  }

  const mm = String(targetMonth).padStart(2, "0")
  const lastDayNum = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate()
  const periodStart = `${targetYear}-${mm}-01`
  const periodEnd = `${targetYear}-${mm}-${String(lastDayNum).padStart(2, "0")}`
  const monthName = new Date(`${periodStart}T12:00:00Z`).toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1)

  return {
    periodStart,
    periodEnd,
    periodLabel: capitalizedMonth,
    lockSuffix: `${targetYear}-${mm}`,
  }
}

function formatShortDateEs(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: "UTC" })
}

function formatWeekdayDayMonth(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  const raw = d.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function formatFullDayEs(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  const raw = d.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: "UTC",
  })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function formatCompaniesSummary(companies: LogisticsCompanyBusDetail[]): {
  text: string
  totalBuses: number
} {
  if (!companies || companies.length === 0) {
    return { text: "A definir", totalBuses: 0 }
  }
  const totalBuses = companies.reduce((sum, c) => sum + c.busCount, 0)
  const prefix = `${companies.length} emp.: `

  if (totalBuses === 0) {
    const names = companies.map((c) => c.company).join(" · ")
    return { text: `${prefix}${names} (Micros: A definir)`, totalBuses: 0 }
  }

  const parts = companies.map((c) => `${c.company} (${c.busCount > 0 ? c.busCount : "A definir"})`)
  return { text: `${prefix}${parts.join(" · ")}`, totalBuses }
}

export async function getConfiguredLogisticsRecipient(): Promise<string> {
  try {
    const supabase = getLogisticsSupabaseClient()
    const { data, error } = await supabase
      .from("settings")
      .select("value")
      .eq("key", LOGISTICS_EMAIL_SETTING_KEY)
      .maybeSingle()
    if (!error && data?.value && data.value.trim().includes("@")) {
      return data.value.trim()
    }
  } catch (err) {
    console.warn("[getConfiguredLogisticsRecipient] Fallback a default:", err)
  }
  return (process.env.LOGISTICS_EMAIL || DEFAULT_LOGISTICS_EMAIL).trim()
}

export async function buildLogisticsSchedulePreview(params: {
  type: LogisticsScheduleType
  referenceDate?: Date
  startDate?: string
  endDate?: string
  targetMonth?: string
}): Promise<LogisticsSchedulePreview> {
  const supabase = getLogisticsSupabaseClient()
  const nowArg = getArgentinaDateParts(params.referenceDate)
  const { periodStart, periodEnd, periodLabel } = computeLogisticsPeriod(params.type, {
    referenceDate: params.referenceDate,
    startDate: params.startDate,
    endDate: params.endDate,
    targetMonth: params.targetMonth,
  })

  // 1. Fetch events in range (exclude cancelled)
  const { data: rawEvents, error: evErr } = await supabase
    .from("events_master")
    .select(`
      id, event_date, show_name, status,
      venues ( name, address, meeting_point ),
      event_projections ( id, company_name, projected_pax )
    `)
    .gte("event_date", periodStart)
    .lte("event_date", periodEnd)
    .order("event_date", { ascending: true })

  if (evErr) throw evErr

  const activeEvents = (rawEvents || []).filter(
    (ev: any) => !String(ev.status || "").toLowerCase().includes("cancel")
  )
  const eventIds = activeEvents.map((e: any) => e.id)

  // 2. Fetch clients, bus assignments, sales units, and paid online orders for these events
  const [clientsRes, busRes, headersRes, storesRes] = await Promise.all([
    supabase.from("clients").select("id, name, conversion_factor"),
    eventIds.length > 0
      ? supabase
          .from("event_bus_assignments")
          .select("event_id, client_id, vehicle_id, coordinator_id")
          .in("event_id", eventIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    eventIds.length > 0
      ? supabase
          .from("event_sales_headers")
          .select("id, event_master_id, company_name, company")
          .in("event_master_id", eventIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    eventIds.length > 0
      ? supabase
          .from("online_store_events")
          .select("id, event_master_id")
          .in("event_master_id", eventIds)
      : Promise.resolve({ data: [] as any[], error: null }),
  ])

  const clients = clientsRes.data || []
  const clientByName = new Map<string, any>()
  const clientById = new Map<string, any>()
  clients.forEach((c: any) => {
    const clean = String(c.name || "").trim().toLowerCase()
    if (clean) clientByName.set(clean, c)
    if (c.id) clientById.set(c.id, c)
  })

  const busAssignments = busRes.data || []
  const headers = headersRes.data || []
  const stores = storesRes.data || []

  const headerIds = headers.map((h: any) => h.id)
  const storeIds = stores.map((s: any) => s.id)

  const [unitsRes, onlineOrdersRes] = await Promise.all([
    headerIds.length > 0
      ? supabase
          .from("event_sales_units")
          .select("header_id, sold_qty, liberated_qty")
          .in("header_id", headerIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    storeIds.length > 0
      ? supabase
          .from("online_orders")
          .select("store_event_id, qty_tradicional, qty_vegetariano, qty_vegano, qty_sintacc")
          .in("store_event_id", storeIds)
          .eq("status", "paid")
      : Promise.resolve({ data: [] as any[], error: null }),
  ])

  // Real sold from event_sales_units grouped by event_master_id
  const headerToEvent = new Map<string, string>()
  headers.forEach((h: any) => {
    if (h.id && h.event_master_id) headerToEvent.set(h.id, h.event_master_id)
  })
  const unitsSoldByEvent = new Map<string, number>()
  ;(unitsRes.data || []).forEach((u: any) => {
    const evId = headerToEvent.get(u.header_id)
    if (!evId) return
    const qty = (Number(u.sold_qty) || 0) + (Number(u.liberated_qty) || 0)
    unitsSoldByEvent.set(evId, (unitsSoldByEvent.get(evId) || 0) + qty)
  })

  // Real sold from paid online_orders grouped by event_master_id
  const storeToEvent = new Map<string, string>()
  stores.forEach((s: any) => {
    if (s.id && s.event_master_id) storeToEvent.set(s.id, s.event_master_id)
  })
  const onlineSoldByEvent = new Map<string, number>()
  ;(onlineOrdersRes.data || []).forEach((o: any) => {
    const evId = storeToEvent.get(o.store_event_id)
    if (!evId) return
    const qty =
      (Number(o.qty_tradicional) || 0) +
      (Number(o.qty_vegetariano) || 0) +
      (Number(o.qty_vegano) || 0) +
      (Number(o.qty_sintacc) || 0)
    onlineSoldByEvent.set(evId, (onlineSoldByEvent.get(evId) || 0) + qty)
  })

  // Bus counts by (event_id, client_id)
  const busCountByEventClient = new Map<string, number>()
  const clientIdsByEventFromBuses = new Map<string, Set<string>>()
  busAssignments.forEach((b: any) => {
    if (!b.event_id || !b.client_id) return
    const k = `${b.event_id}|${b.client_id}`
    busCountByEventClient.set(k, (busCountByEventClient.get(k) || 0) + 1)
    if (!clientIdsByEventFromBuses.has(b.event_id)) clientIdsByEventFromBuses.set(b.event_id, new Set())
    clientIdsByEventFromBuses.get(b.event_id)!.add(b.client_id)
  })

  // 3. Build show items
  const showItems: LogisticsShowItem[] = activeEvents.map((ev: any) => {
    const venueObj = Array.isArray(ev.venues) ? ev.venues[0] : ev.venues
    const venueName = (venueObj?.name || "Venue a confirmar").trim()
    const venueAddress = (venueObj?.address || venueObj?.meeting_point || "").trim()

    const statusRaw = String(ev.status || "pendiente").toLowerCase()
    const isConfirmed = statusRaw.includes("confirmado") || statusRaw.includes("ejecutado")
    const statusLabel: "Confirmado" | "A confirmar" = isConfirmed ? "Confirmado" : "A confirmar"

    const seenCompanyKeys = new Set<string>()
    const companies: LogisticsCompanyBusDetail[] = []

    const projs = Array.isArray(ev.event_projections) ? ev.event_projections : []
    projs.forEach((p: any) => {
      const compName = String(p.company_name || "").trim()
      if (!compName) return
      const cleanKey = compName.toLowerCase()
      seenCompanyKeys.add(cleanKey)

      const client = clientByName.get(cleanKey)
      const factor = Number(client?.conversion_factor) || 1.0
      const pax = Number(p.projected_pax) || 0
      const projectedViandas = Math.round(pax * factor)
      const busCount = client?.id ? busCountByEventClient.get(`${ev.id}|${client.id}`) || 0 : 0

      companies.push({
        company: client?.name || compName,
        projectedPax: pax,
        projectedViandas,
        busCount,
      })
    })

    // Include any client present in event_bus_assignments that wasn't in event_projections
    const busClients = clientIdsByEventFromBuses.get(ev.id)
    if (busClients) {
      busClients.forEach((cid) => {
        const client = clientById.get(cid)
        const name = String(client?.name || "").trim()
        if (!name || seenCompanyKeys.has(name.toLowerCase())) return
        seenCompanyKeys.add(name.toLowerCase())
        companies.push({
          company: name,
          projectedPax: 0,
          projectedViandas: 0,
          busCount: busCountByEventClient.get(`${ev.id}|${cid}`) || 0,
        })
      })
    }

    const projectedViandas = companies.reduce((s, c) => s + c.projectedViandas, 0)
    // Avoid double counting if online orders were already imported to event_sales_units
    const realSold = Math.max(unitsSoldByEvent.get(ev.id) || 0, onlineSoldByEvent.get(ev.id) || 0)
    const effectiveViandas = Math.max(projectedViandas, realSold)
    const estimatedBoxes = effectiveViandas > 0 ? Math.ceil(effectiveViandas / 10) : 0
    const { text: companiesSummaryText, totalBuses } = formatCompaniesSummary(companies)

    return {
      id: ev.id,
      eventDate: String(ev.event_date).slice(0, 10),
      showName: String(ev.show_name || "Show sin nombre").trim(),
      status: ev.status || "pendiente",
      isConfirmed,
      statusLabel,
      venueName,
      venueAddress,
      projectedViandas,
      realSold,
      effectiveViandas,
      estimatedBoxes,
      companies,
      companiesSummaryText,
      totalBusesAssigned: totalBuses,
    }
  })

  // 4. Group by date and detect multi-venue days (2+ shows in distinct venues on the same day)
  const dayMap = new Map<string, LogisticsShowItem[]>()
  showItems.forEach((item) => {
    if (!dayMap.has(item.eventDate)) dayMap.set(item.eventDate, [])
    dayMap.get(item.eventDate)!.push(item)
  })

  const sortedDates = Array.from(dayMap.keys()).sort((a, b) => a.localeCompare(b))
  const days: LogisticsDayGroup[] = sortedDates.map((date) => {
    const evs = dayMap.get(date) || []
    const distinctVenues = new Set(
      evs.map((e) => e.venueName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim())
    )
    const distinctVenuesCount = distinctVenues.size
    const isMultiVenueDay = evs.length >= 2 && distinctVenuesCount >= 2

    return {
      date,
      dayShortLabel: formatWeekdayDayMonth(date),
      dayFullLabel: formatFullDayEs(date),
      events: evs,
      distinctVenuesCount,
      isMultiVenueDay,
      dayEffectiveViandas: evs.reduce((s, e) => s + e.effectiveViandas, 0),
      dayEstimatedBoxes: evs.reduce((s, e) => s + e.estimatedBoxes, 0),
    }
  })

  const confirmedCount = showItems.filter((s) => s.isConfirmed).length
  const pendingCount = showItems.length - confirmedCount
  const totalProjectedViandas = showItems.reduce((s, e) => s + e.projectedViandas, 0)
  const totalRealSold = showItems.reduce((s, e) => s + e.realSold, 0)
  const totalEffectiveViandas = showItems.reduce((s, e) => s + e.effectiveViandas, 0)
  const totalEstimatedBoxes = showItems.reduce((s, e) => s + e.estimatedBoxes, 0)
  const multiVenueDaysCount = days.filter((d) => d.isMultiVenueDay).length

  return {
    type: params.type,
    periodStart,
    periodEnd,
    periodLabel,
    generatedAtArg: `${formatShortDateEs(nowArg.isoDate)} ${nowArg.timeStr} hs`,
    currentTimeArg: nowArg.timeStr,
    operatingDays: days.length,
    totalEvents: showItems.length,
    confirmedCount,
    pendingCount,
    totalProjectedViandas,
    totalRealSold,
    totalEffectiveViandas,
    totalEstimatedBoxes,
    multiVenueDaysCount,
    days,
  }
}

export function generateLogisticsScheduleHtml(preview: LogisticsSchedulePreview): string {
  const isWeekly = preview.type === "weekly"
  const badgeText = isWeekly ? "AGENDA LOGÍSTICA SEMANAL" : "CALENDARIO LOGÍSTICO MENSUAL"
  const heading = isWeekly ? "PROYECCIÓN DE LA SEMANA" : `PROYECCIÓN DE ${preview.periodLabel.toUpperCase()}`
  const subtitle = isWeekly
    ? `${preview.periodLabel} · Planificación de recorridos y carga estimada`
    : `Del ${formatShortDateEs(preview.periodStart)} al ${formatShortDateEs(preview.periodEnd)} · Panorama mensual de recitales y logística`

  const rowsHtml =
    preview.days.length === 0
      ? `
        <tr>
          <td colspan="5" style="padding: 36px 24px; text-align: center; color: #64748b; font-size: 14px;">
            <strong style="display: block; color: #0f172a; font-size: 16px; margin-bottom: 6px;">Sin eventos cargados para este período</strong>
            Por el momento no hay shows registrados en agenda para ${escapeHtml(preview.periodLabel)}. Te avisamos apenas se sume alguna fecha.
          </td>
        </tr>
      `
      : preview.days
          .map((day) => {
            const multiVenueAlert = day.isMultiVenueDay
              ? `
                <tr>
                  <td colspan="5" style="background-color: #fff7ed; border-top: 2px solid #fb923c; border-bottom: 1px solid #fed7aa; padding: 9px 14px; font-size: 12px; color: #9a3412; font-weight: 800;">
                    ⚠️ JORNADA MÚLTIPLE (${escapeHtml(day.dayShortLabel)}): ${day.events.length} shows en ${day.distinctVenuesCount} venues distintos — prever doble recorrido o refuerzo (${day.dayEffectiveViandas} u. · ~${day.dayEstimatedBoxes} bultos)
                  </td>
                </tr>
              `
              : ""

            const eventRows = day.events
              .map((ev, idx) => {
                const isFirstOfDay = idx === 0
                const statusBadge = ev.isConfirmed
                  ? `<span style="display: inline-block; background-color: #dcfce7; color: #166534; border: 1px solid #86efac; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.4px; margin-top: 4px;">Confirmado</span>`
                  : `<span style="display: inline-block; background-color: #fef3c7; color: #92400e; border: 1px solid #fcd34d; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.4px; margin-top: 4px;">A confirmar</span>`

                const ordersText =
                  ev.realSold > 0
                    ? ev.projectedViandas > 0
                      ? `<strong style="color: #0f172a; font-size: 14px;">~${ev.projectedViandas} u.</strong><div style="font-size: 11px; color: #059669; font-weight: 700; margin-top: 2px;">(${ev.realSold} ya vendidas)</div>`
                      : `<strong style="color: #059669; font-size: 14px;">${ev.realSold} u.</strong><div style="font-size: 11px; color: #059669; font-weight: 700; margin-top: 2px;">(vendidas)</div>`
                    : `<strong style="color: #0f172a; font-size: 14px;">~${ev.projectedViandas} u.</strong>`

                const boxesPill =
                  ev.estimatedBoxes > 0
                    ? `<div style="margin-top: 4px; display: inline-block; background-color: #eef2ff; color: #3730a3; border: 1px solid #c7d2fe; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 6px;">${ev.estimatedBoxes} ${ev.estimatedBoxes === 1 ? "bulto" : "bultos"}</div>`
                    : `<div style="margin-top: 4px; font-size: 10px; color: #94a3b8; font-weight: 700;">A definir</div>`

                const companiesHtml =
                  ev.companies.length === 0
                    ? `<span style="color: #94a3b8; font-style: italic; font-size: 12px;">A definir</span>`
                    : `<div style="font-size: 12px; color: #1e293b; font-weight: 700; line-height: 1.45;">
                        <span style="color: #4f46e5; font-weight: 900;">${ev.companies.length} emp.:</span>
                        ${ev.companies
                          .map((c) => {
                            const microTag =
                              c.busCount > 0
                                ? `<strong style="color: #0f172a;">(${c.busCount})</strong>`
                                : `<span style="color: #b45309; font-weight: 700;">(A definir)</span>`
                            return `${escapeHtml(c.company)} ${microTag}`
                          })
                          .join(" · ")}
                      </div>`

                const borderTopStyle = isFirstOfDay && !day.isMultiVenueDay ? "border-top: 2px solid #e2e8f0;" : "border-top: 1px solid #f1f5f9;"

                return `
                  <tr style="${borderTopStyle} background-color: ${day.isMultiVenueDay ? "#fffbf7" : "#ffffff"};">
                    <td style="padding: 13px 12px; vertical-align: top; white-space: nowrap;">
                      ${
                        isFirstOfDay
                          ? `<div style="font-weight: 900; color: #0f172a; font-size: 13px;">${escapeHtml(day.dayShortLabel)}</div>
                             ${day.isMultiVenueDay ? `<div style="font-size: 9px; font-weight: 900; color: #c2410c; text-transform: uppercase; margin-top: 3px;">Múltiple</div>` : ""}`
                          : `<span style="color: #cbd5e1; font-size: 11px;">↳ mismo día</span>`
                      }
                    </td>
                    <td style="padding: 13px 12px; vertical-align: top;">
                      <div style="font-weight: 900; color: #0f172a; font-size: 13px; text-transform: uppercase;">${escapeHtml(ev.showName)}</div>
                      ${statusBadge}
                    </td>
                    <td style="padding: 13px 12px; vertical-align: top;">
                      <div style="font-weight: 800; color: #1e293b; font-size: 13px;">📍 ${escapeHtml(ev.venueName)}</div>
                      ${ev.venueAddress ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(ev.venueAddress)}</div>` : ""}
                    </td>
                    <td style="padding: 13px 12px; vertical-align: top; text-align: center; white-space: nowrap;">
                      ${ordersText}
                      ${boxesPill}
                    </td>
                    <td style="padding: 13px 12px; vertical-align: top;">
                      ${companiesHtml}
                    </td>
                  </tr>
                `
              })
              .join("")

            return `${multiVenueAlert}${eventRows}`
          })
          .join("")

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(badgeText)} — ${escapeHtml(preview.periodLabel)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 28px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 760px; background-color: #ffffff; border-radius: 22px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 32px 32px 28px; color: #ffffff;">
              <div style="display: inline-block; background-color: rgba(56, 189, 248, 0.2); border: 1px solid rgba(56, 189, 248, 0.4); color: #bae6fd; font-size: 10px; font-weight: 900; letter-spacing: 1.8px; text-transform: uppercase; padding: 5px 14px; border-radius: 999px; margin-bottom: 12px;">
                🚚 ${escapeHtml(badgeText)}
              </div>
              <h1 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.4px; color: #ffffff;">
                ${escapeHtml(heading)}
              </h1>
              <p style="margin: 8px 0 0; font-size: 13px; color: #cbd5e1; font-weight: 600;">
                ${escapeHtml(subtitle)}
              </p>
              <p style="margin: 14px 0 0; font-size: 12px; color: #94a3b8;">
                Hola Sergio, te compartimos el calendario actualizado de eventos para organizar la logística. Emitido el ${escapeHtml(preview.generatedAtArg)} (ARG).
              </p>
            </td>
          </tr>

          <!-- KPI Cards -->
          <tr>
            <td style="padding: 24px 28px 10px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="25%" style="padding-right: 6px;">
                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px 10px; text-align: center;">
                      <div style="font-size: 9px; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.7px;">Días Operativos</div>
                      <div style="font-size: 24px; font-weight: 900; color: #0f172a; margin-top: 4px;">${preview.operatingDays}</div>
                      <div style="font-size: 10px; font-weight: 700; color: ${preview.multiVenueDaysCount > 0 ? "#c2410c" : "#64748b"}; margin-top: 2px;">
                        ${preview.multiVenueDaysCount > 0 ? `${preview.multiVenueDaysCount} jornada(s) múlt.` : "Sin solapamientos"}
                      </div>
                    </div>
                  </td>
                  <td width="25%" style="padding: 0 4px;">
                    <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 16px; padding: 14px 10px; text-align: center;">
                      <div style="font-size: 9px; font-weight: 900; color: #15803d; text-transform: uppercase; letter-spacing: 0.7px;">Shows en Agenda</div>
                      <div style="font-size: 24px; font-weight: 900; color: #14532d; margin-top: 4px;">${preview.totalEvents}</div>
                      <div style="font-size: 10px; font-weight: 700; color: #166534; margin-top: 2px;">
                        ${preview.confirmedCount} Conf. · ${preview.pendingCount} A conf.
                      </div>
                    </div>
                  </td>
                  <td width="25%" style="padding: 0 4px;">
                    <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 16px; padding: 14px 10px; text-align: center;">
                      <div style="font-size: 9px; font-weight: 900; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.7px;">Pedidos Posibles</div>
                      <div style="font-size: 24px; font-weight: 900; color: #1e3a8a; margin-top: 4px;">~${preview.totalEffectiveViandas} <span style="font-size: 12px; font-weight: 700;">u.</span></div>
                      <div style="font-size: 10px; font-weight: 700; color: #2563eb; margin-top: 2px;">
                        ${preview.totalRealSold > 0 ? `${preview.totalRealSold} ya vendidas` : "Proyección estimada"}
                      </div>
                    </div>
                  </td>
                  <td width="25%" style="padding-left: 6px;">
                    <div style="background-color: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 16px; padding: 14px 10px; text-align: center;">
                      <div style="font-size: 9px; font-weight: 900; color: #6d28d9; text-transform: uppercase; letter-spacing: 0.7px;">Bultos Estimados</div>
                      <div style="font-size: 24px; font-weight: 900; color: #4c1d95; margin-top: 4px;">${preview.totalEstimatedBoxes}</div>
                      <div style="font-size: 10px; font-weight: 700; color: #7c3aed; margin-top: 2px;">Cajas aprox. (x10 u.)</div>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Detail Table -->
          <tr>
            <td style="padding: 16px 28px 24px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px;">
                <h2 style="margin: 0; font-size: 14px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                  Detalle Cronológico de Eventos
                </h2>
              </div>

              <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; border-collapse: collapse;">
                <thead>
                  <tr style="background-color: #f1f5f9; color: #475569; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px;">
                    <th style="padding: 11px 12px; text-align: left;">Fecha</th>
                    <th style="padding: 11px 12px; text-align: left;">Show / Estado</th>
                    <th style="padding: 11px 12px; text-align: left;">Venue / Zona</th>
                    <th style="padding: 11px 12px; text-align: center;">Pedidos / Bultos</th>
                    <th style="padding: 11px 12px; text-align: left;">Empresas y Micros</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                </tbody>
              </table>
            </td>
          </tr>

          <!-- Footer note -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 28px; font-size: 11px; color: #64748b; line-height: 1.5;">
              <strong style="color: #0f172a;">Aclaraciones operativas:</strong>
              <ul style="margin: 6px 0 0; padding-left: 18px;">
                <li>Los eventos marcados como <strong>A confirmar</strong> son shows proyectados en agenda para ir reservando disponibilidad.</li>
                <li>Los bultos estimados se calculan a razón de 10 viandas por caja (tomando el mayor valor entre proyección y venta real).</li>
                <li>Horarios exactos de retiro, remitos y micros definitivos se confirman el día previo a cada show.</li>
              </ul>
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

async function recordLogisticsScheduleLog(
  supabase: ReturnType<typeof getLogisticsSupabaseClient>,
  entry: {
    schedule_type: "WEEKLY" | "MONTHLY"
    period_start: string
    period_end: string
    status: "SUCCESS" | "FAILED" | "SKIPPED_LOCK" | "SKIPPED_NOT_LAST_DAY"
    events_count: number
    estimated_viandas: number
    estimated_boxes: number
    recipient: string
    cc_recipient?: string | null
    resend_email_id?: string | null
    error_message?: string | null
    metadata?: any
  }
) {
  try {
    const { error } = await supabase.from("logistics_schedule_logs").insert([entry])
    if (error) {
      console.warn("[recordLogisticsScheduleLog] No se pudo guardar log (¿falta migración 041?):", error.message)
    }
  } catch (err) {
    console.warn("[recordLogisticsScheduleLog] Excepción al registrar log:", err)
  }
}

export async function sendLogisticsScheduleEmail(params: {
  type: LogisticsScheduleType
  targetEmail?: string
  ccEmail?: string | null
  dryRun?: boolean
  force?: boolean
  startDate?: string
  endDate?: string
  targetMonth?: string
}) {
  const supabase = getLogisticsSupabaseClient()
  const scheduleTypeUpper: "WEEKLY" | "MONTHLY" = params.type === "weekly" ? "WEEKLY" : "MONTHLY"

  try {
    // 1. Guard de último día real del mes para el cron mensual (solo cuando no es force ni dryRun)
    if (params.type === "monthly" && !params.force && !params.dryRun) {
      const isLastDay = isLastDayOfMonthInArgentina()
      if (!isLastDay) {
        const nowArg = getArgentinaDateParts()
        return {
          success: true,
          skipped: true,
          reason: "NOT_LAST_DAY_OF_MONTH",
          argentinaDate: nowArg.isoDate,
          message: `Hoy (${nowArg.isoDate}) no es el último día del mes en Argentina. Envío mensual omitido.`,
        }
      }
    }

    const { periodStart, periodEnd, lockSuffix } = computeLogisticsPeriod(params.type, {
      startDate: params.startDate,
      endDate: params.endDate,
      targetMonth: params.targetMonth,
    })

    const recipient = (params.targetEmail || (await getConfiguredLogisticsRecipient())).trim()
    const isTestToAdmin = recipient.toLowerCase() === DEFAULT_LOGISTICS_CC.toLowerCase()
    const resolvedCc =
      params.ccEmail === null
        ? undefined
        : params.ccEmail !== undefined
        ? params.ccEmail.trim() || undefined
        : isTestToAdmin
        ? undefined
        : DEFAULT_LOGISTICS_CC

    // 2. Lock anti-duplicados (cuando no es force ni dryRun)
    const lockKey = `logistics_${params.type}_lock_${lockSuffix}`
    if (!params.force && !params.dryRun) {
      try {
        const { data: existingLock } = await supabase
          .from("settings")
          .select("value")
          .eq("key", lockKey)
          .maybeSingle()

        if (existingLock?.value) {
          await recordLogisticsScheduleLog(supabase, {
            schedule_type: scheduleTypeUpper,
            period_start: periodStart,
            period_end: periodEnd,
            status: "SKIPPED_LOCK",
            events_count: 0,
            estimated_viandas: 0,
            estimated_boxes: 0,
            recipient,
            cc_recipient: resolvedCc || null,
            metadata: { lockKey, lockedAt: existingLock.value },
          })
          return {
            success: true,
            skipped: true,
            reason: "LOCK_ACTIVE",
            lockKey,
            message: `Ya se registró un envío ${params.type} para el período ${periodStart}..${periodEnd}. Usá force=true para reenviar.`,
          }
        }
      } catch (lockErr) {
        console.warn("[sendLogisticsScheduleEmail] Error consultando lock:", lockErr)
      }
    }

    // 3. Build preview + HTML
    const preview = await buildLogisticsSchedulePreview({
      type: params.type,
      startDate: params.startDate,
      endDate: params.endDate,
      targetMonth: params.targetMonth,
    })

    const html = generateLogisticsScheduleHtml(preview)
    const subject =
      params.type === "weekly"
        ? `🚚 PROYECCIÓN LOGÍSTICA SEMANAL — ${preview.periodLabel}`
        : `📅 CALENDARIO LOGÍSTICO MENSUAL — ${preview.periodLabel.toUpperCase()}`

    if (params.dryRun) {
      return {
        success: true,
        dryRun: true,
        recipient,
        cc: resolvedCc || null,
        subject,
        preview,
      }
    }

    const ccList =
      resolvedCc && resolvedCc.toLowerCase() !== recipient.toLowerCase() ? [resolvedCc] : undefined

    const sendRes = await sendEmail({
      to: [recipient],
      cc: ccList,
      subject,
      html,
      from: resolveSender("Logística Viandas Regreso"),
      replyTo: "alpaso.algalope@gmail.com",
    })

    if (sendRes.success) {
      // Only lock official sends (not test emails sent solely to admin)
      if (!isTestToAdmin) {
        try {
          await supabase.from("settings").upsert({
            key: lockKey,
            value: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        } catch (saveLockErr) {
          console.warn("[sendLogisticsScheduleEmail] Error guardando lock:", saveLockErr)
        }
      }

      await recordLogisticsScheduleLog(supabase, {
        schedule_type: scheduleTypeUpper,
        period_start: preview.periodStart,
        period_end: preview.periodEnd,
        status: "SUCCESS",
        events_count: preview.totalEvents,
        estimated_viandas: preview.totalEffectiveViandas,
        estimated_boxes: preview.totalEstimatedBoxes,
        recipient,
        cc_recipient: ccList?.[0] || null,
        resend_email_id: sendRes.id || null,
        metadata: {
          periodLabel: preview.periodLabel,
          operatingDays: preview.operatingDays,
          confirmedCount: preview.confirmedCount,
          pendingCount: preview.pendingCount,
          multiVenueDaysCount: preview.multiVenueDaysCount,
          isTestToAdmin,
        },
      })
    } else {
      await recordLogisticsScheduleLog(supabase, {
        schedule_type: scheduleTypeUpper,
        period_start: preview.periodStart,
        period_end: preview.periodEnd,
        status: "FAILED",
        events_count: preview.totalEvents,
        estimated_viandas: preview.totalEffectiveViandas,
        estimated_boxes: preview.totalEstimatedBoxes,
        recipient,
        cc_recipient: ccList?.[0] || null,
        error_message: sendRes.error || "Error al enviar vía Resend",
        metadata: { periodLabel: preview.periodLabel },
      })
    }

    return {
      success: sendRes.success,
      type: params.type,
      recipient,
      cc: ccList?.[0] || null,
      resendId: sendRes.id || null,
      error: sendRes.error,
      preview,
    }
  } catch (err: any) {
    console.error("[sendLogisticsScheduleEmail Error]", err)
    return { success: false, error: err.message || "Error inesperado al enviar proyección logística" }
  }
}
