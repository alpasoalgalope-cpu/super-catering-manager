import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { sendEmail, resolveSender } from "@/lib/email"
import { FAZON_WATER_PRODUCT_ID, FAZON_DEFAULT_PACK_SIZE } from "@/lib/business-mode"
import { getArgentinaDateParts } from "@/lib/logistics-email"

export const DEFAULT_ADMIN_DIGEST_EMAIL = "fschottenfeld@gmail.com"
const SITE_URL = (process.env.URL || process.env.NEXT_PUBLIC_SITE_URL || "https://alpasoalgalope.netlify.app").replace(/\/$/, "")

export interface WaterUpcomingShow {
  eventId: string
  eventDate: string
  showName: string
  venueName: string
  pendingWater: number
  alreadyDeductedWater: number
  companiesLabel: string
}

export interface WaterStockForecast {
  productId: string
  productName: string
  currentStock: number
  packSize: number
  currentPacksFull: number
  currentBottlesRemainder: number
  daysAhead: number
  periodStart: string
  periodEnd: string
  pendingDemandBottles: number
  alreadyDeductedBottles: number
  projectedBalance: number
  missingBottles: number
  packsToBuy: number
  status: "OK" | "LOW" | "CRITICAL"
  upcomingShows: WaterUpcomingShow[]
}

export interface PendingEventToExecute {
  id: string
  eventDate: string
  showName: string
  venueName: string
  status: string
  hasSalesLoaded: boolean
}

export interface PendingCommissionSummaryRow {
  referente: string
  alias: string
  viajes: number
  vendidos: number
  totalPendiente: number
}

export interface PendingSatisfactionItem {
  eventMasterId: string
  eventDate: string
  showName: string
  venueName: string
  companyName: string
  soldQty: number
}

export interface WeeklyAdminDigest {
  generatedAtArg: string
  todayIso: string
  water: WaterStockForecast
  pendingToExecute: PendingEventToExecute[]
  pendingCommissions: {
    totalPendingAmount: number
    pendingRowsCount: number
    byCoordinator: PendingCommissionSummaryRow[]
  }
  pendingSatisfaction: PendingSatisfactionItem[]
}

function getAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
  return createSupabaseClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (u, options) => fetch(u, { ...options, cache: "no-store" }),
    },
  })
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + deltaDays)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function formatShortDateEs(isoDate: string): string {
  if (!isoDate || !isoDate.includes("-")) return isoDate || "S/D"
  const [y, m, d] = isoDate.slice(0, 10).split("-")
  return `${d}/${m}/${y}`
}

function formatDayMonthEs(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  const raw = d.toLocaleDateString("es-AR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Math.round(n || 0))
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * Computes live Water stock vs next N days demand (excluding already-deducted sales headers
 * and excluding companies whose commercial_rules specify no water like Terco / Circus).
 */
export async function computeWaterStockForecast(daysAhead = 7): Promise<WaterStockForecast> {
  const supabase = getAdminSupabaseClient()
  const nowArg = getArgentinaDateParts()
  const periodStart = nowArg.isoDate
  const periodEnd = addDaysIso(periodStart, daysAhead)
  const packSize = FAZON_DEFAULT_PACK_SIZE

  const [prodRes, eventsRes, clientsRes, rulesRes] = await Promise.all([
    supabase
      .from("productos")
      .select("id, nombre, stock_actual")
      .eq("id", FAZON_WATER_PRODUCT_ID)
      .maybeSingle(),
    supabase
      .from("events_master")
      .select("id, event_date, show_name, status, venues(name), event_projections(company_name, projected_pax)")
      .gte("event_date", periodStart)
      .lte("event_date", periodEnd)
      .order("event_date", { ascending: true }),
    supabase.from("clients").select("id, name, conversion_factor"),
    supabase.from("commercial_rules").select("company_name, client_id, includes_water, water_on_sold"),
  ])

  const currentStock = Number(prodRes.data?.stock_actual) || 0
  const productName = prodRes.data?.nombre || "Agua sin Gas"

  const activeEvents = (eventsRes.data || []).filter(
    (e: any) => !String(e.status || "").toLowerCase().includes("cancel")
  )
  const eventIds = activeEvents.map((e: any) => e.id)

  const [headersRes, storesRes] = await Promise.all([
    eventIds.length > 0
      ? supabase
          .from("event_sales_headers")
          .select("id, event_master_id, company_name, company")
          .in("event_master_id", eventIds)
      : Promise.resolve({ data: [] as any[] }),
    eventIds.length > 0
      ? supabase
          .from("online_store_events")
          .select("id, event_master_id, title, slug")
          .in("event_master_id", eventIds)
      : Promise.resolve({ data: [] as any[] }),
  ])

  const headers = headersRes.data || []
  const stores = storesRes.data || []
  const headerIds = headers.map((h: any) => h.id)
  const storeIds = stores.map((s: any) => s.id)

  const [unitsRes, onlineRes] = await Promise.all([
    headerIds.length > 0
      ? supabase.from("event_sales_units").select("header_id, water_qty").in("header_id", headerIds)
      : Promise.resolve({ data: [] as any[] }),
    storeIds.length > 0
      ? supabase
          .from("online_orders")
          .select("store_event_id, qty_tradicional, qty_vegetariano, qty_vegano, qty_sintacc")
          .in("store_event_id", storeIds)
          .eq("status", "paid")
      : Promise.resolve({ data: [] as any[] }),
  ])

  const clientByName = new Map<string, any>()
  ;(clientsRes.data || []).forEach((c: any) => {
    const k = String(c.name || "").trim().toLowerCase()
    if (k) clientByName.set(k, c)
  })

  // Rule water check
  const ruleByName = new Map<string, any>()
  const ruleByClientId = new Map<string, any>()
  ;(rulesRes.data || []).forEach((r: any) => {
    const k = String(r.company_name || "").trim().toLowerCase()
    if (k) ruleByName.set(k, r)
    if (r.client_id) ruleByClientId.set(r.client_id, r)
  })

  const companyIncludesWater = (companyName: string): boolean => {
    const clean = companyName.trim().toLowerCase()
    if (clean.includes("terco") || clean.includes("circus")) return false
    const c = clientByName.get(clean)
    const rule = (c?.id && ruleByClientId.get(c.id)) || ruleByName.get(clean)
    if (rule) {
      if (rule.water_on_sold !== undefined && rule.water_on_sold !== null) return Boolean(rule.water_on_sold)
      if (rule.includes_water !== undefined && rule.includes_water !== null) return Boolean(rule.includes_water)
    }
    return true
  }

  // Already-saved water by (event_master_id, companyLower)
  const waterByHeaderId = new Map<string, number>()
  ;(unitsRes.data || []).forEach((u: any) => {
    waterByHeaderId.set(u.header_id, (waterByHeaderId.get(u.header_id) || 0) + (Number(u.water_qty) || 0))
  })
  const savedHeaderByEventComp = new Map<string, number>()
  headers.forEach((h: any) => {
    const comp = String(h.company_name || h.company || "").trim().toLowerCase()
    const key = `${h.event_master_id}|${comp}`
    savedHeaderByEventComp.set(key, (savedHeaderByEventComp.get(key) || 0) + (waterByHeaderId.get(h.id) || 0))
  })

  // Online paid viandas by store -> event_master_id
  const onlineQtyByStore = new Map<string, number>()
  ;(onlineRes.data || []).forEach((o: any) => {
    const q =
      (Number(o.qty_tradicional) || 0) +
      (Number(o.qty_vegetariano) || 0) +
      (Number(o.qty_vegano) || 0) +
      (Number(o.qty_sintacc) || 0)
    onlineQtyByStore.set(o.store_event_id, (onlineQtyByStore.get(o.store_event_id) || 0) + q)
  })

  const upcomingShows: WaterUpcomingShow[] = []
  let pendingDemandBottles = 0
  let alreadyDeductedBottles = 0

  activeEvents.forEach((ev: any) => {
    const venueObj = Array.isArray(ev.venues) ? ev.venues[0] : ev.venues
    const projs = Array.isArray(ev.event_projections) ? ev.event_projections : []

    let showPendingWater = 0
    let showAlreadyDeducted = 0
    const compLabels: string[] = []

    projs.forEach((p: any) => {
      const compName = String(p.company_name || "").trim()
      if (!compName) return
      const cleanComp = compName.toLowerCase()
      const savedKey = `${ev.id}|${cleanComp}`

      if (savedHeaderByEventComp.has(savedKey)) {
        // Already loaded in Ventas por Evento -> stock_movements already deducted this water!
        const deducted = savedHeaderByEventComp.get(savedKey) || 0
        showAlreadyDeducted += deducted
        if (deducted > 0) compLabels.push(`${compName} (${deducted} ya desc.)`)
        return
      }

      if (!companyIncludesWater(compName)) return

      const client = clientByName.get(cleanComp)
      const factor = Number(client?.conversion_factor) || 1.0
      const projectedViandas = Math.round((Number(p.projected_pax) || 0) * factor)

      // Check if an online store for this event+company already exceeded projection
      const matchingOnlineQty = stores
        .filter((s: any) => s.event_master_id === ev.id)
        .filter((s: any) => {
          const titleClean = String(s.title || "").toLowerCase()
          const slugClean = String(s.slug || "").toLowerCase()
          return titleClean.includes(cleanComp) || slugClean.includes(cleanComp.replace(/\s+/g, "-"))
        })
        .reduce((acc: number, s: any) => acc + (onlineQtyByStore.get(s.id) || 0), 0)

      const needed = Math.max(projectedViandas, matchingOnlineQty)
      if (needed > 0) {
        showPendingWater += needed
        compLabels.push(`${compName} (~${needed})`)
      }
    })

    if (showPendingWater > 0 || showAlreadyDeducted > 0) {
      pendingDemandBottles += showPendingWater
      alreadyDeductedBottles += showAlreadyDeducted
      upcomingShows.push({
        eventId: ev.id,
        eventDate: String(ev.event_date).slice(0, 10),
        showName: String(ev.show_name || "Show").trim(),
        venueName: venueObj?.name || "S/D",
        pendingWater: showPendingWater,
        alreadyDeductedWater: showAlreadyDeducted,
        companiesLabel: compLabels.join(" · "),
      })
    }
  })

  const projectedBalance = currentStock - pendingDemandBottles
  const missingBottles = Math.max(0, pendingDemandBottles - currentStock)
  const packsToBuy = missingBottles > 0 ? Math.ceil(missingBottles / packSize) : 0
  const status: "OK" | "LOW" | "CRITICAL" =
    missingBottles > 0 ? "CRITICAL" : projectedBalance < packSize * 2 ? "LOW" : "OK"

  return {
    productId: FAZON_WATER_PRODUCT_ID,
    productName,
    currentStock,
    packSize,
    currentPacksFull: Math.floor(Math.max(0, currentStock) / packSize),
    currentBottlesRemainder: Math.max(0, currentStock) % packSize,
    daysAhead,
    periodStart,
    periodEnd,
    pendingDemandBottles,
    alreadyDeductedBottles,
    projectedBalance,
    missingBottles,
    packsToBuy,
    status,
    upcomingShows,
  }
}

/**
 * Builds the complete Monday 10:00 AM Admin Closing Digest:
 * 1. Water stock & next 7 days alert
 * 2. Past events pending status -> 'ejecutado'
 * 3. Unpaid RV Traslados coordinator commissions (grouped by coordinator + alias)
 * 4. Recently executed shows missing satisfaction survey entries
 */
export async function buildWeeklyAdminDigest(): Promise<WeeklyAdminDigest> {
  const supabase = getAdminSupabaseClient()
  const nowArg = getArgentinaDateParts()
  const todayIso = nowArg.isoDate
  const lookback21 = addDaysIso(todayIso, -21)
  const lookback30 = addDaysIso(todayIso, -30)

  const [water, pastUnclosedRes, recentExecutedRes, rvHeadersRes, rvRuleRes, coordsRes, paymentsRes] =
    await Promise.all([
      computeWaterStockForecast(7),
      // 1. Past events (last 21 days) not marked ejecutado or cancelado
      supabase
        .from("events_master")
        .select("id, event_date, show_name, status, venues(name)")
        .gte("event_date", lookback21)
        .lt("event_date", todayIso)
        .order("event_date", { ascending: false }),
      // 2. Executed events (last 30 days) to check missing satisfaction surveys
      supabase
        .from("events_master")
        .select("id, event_date, show_name, status, venues(name)")
        .gte("event_date", lookback30)
        .lte("event_date", todayIso)
        .ilike("status", "%ejecutado%")
        .order("event_date", { ascending: false }),
      // 3. RV Traslados executed sales headers (for unpaid commissions)
      supabase
        .from("event_sales_headers")
        .select(`
          id, event_master_id, pax_projected, coordinator_name,
          events_master!event_master_id!inner ( id, event_date, show_name, status )
        `)
        .ilike("company_name", "%RV Traslados%")
        .ilike("events_master.status", "%ejecutado%"),
      supabase
        .from("commercial_rules")
        .select("commission_per_unit, tier_70_enabled, tier_70_bonus")
        .ilike("company_name", "%RV Traslados%")
        .limit(1)
        .maybeSingle(),
      supabase.from("coordinators").select("id, name, alias"),
      supabase.from("rv_commission_payments").select("*"),
    ])

  // --- A. Past events pending to mark as 'ejecutado' ---
  const rawPastUnclosed = (pastUnclosedRes.data || []).filter((e: any) => {
    const s = String(e.status || "").toLowerCase()
    return !s.includes("ejecutado") && !s.includes("cancel")
  })
  const unclosedIds = rawPastUnclosed.map((e: any) => e.id)
  let unclosedWithSales = new Set<string>()
  if (unclosedIds.length > 0) {
    const { data: hdrs } = await supabase
      .from("event_sales_headers")
      .select("event_master_id")
      .in("event_master_id", unclosedIds)
    unclosedWithSales = new Set((hdrs || []).map((h: any) => h.event_master_id))
  }

  const pendingToExecute: PendingEventToExecute[] = rawPastUnclosed.map((e: any) => {
    const v = Array.isArray(e.venues) ? e.venues[0] : e.venues
    return {
      id: e.id,
      eventDate: String(e.event_date).slice(0, 10),
      showName: String(e.show_name || "Show").trim(),
      venueName: v?.name || "S/D",
      status: e.status || "pendiente",
      hasSalesLoaded: unclosedWithSales.has(e.id),
    }
  })

  // --- B. Unpaid RV Traslados commissions ---
  const rvHeaders = rvHeadersRes.data || []
  const rvHeaderIds = rvHeaders.map((h: any) => h.id)
  let rvUnits: any[] = []
  if (rvHeaderIds.length > 0) {
    const batchSize = 80
    for (let i = 0; i < rvHeaderIds.length; i += batchSize) {
      const batch = rvHeaderIds.slice(i, i + batchSize)
      const resWithPax = await supabase
        .from("event_sales_units")
        .select("id, header_id, sold_qty, pax_projected, coordinator_id, coordinators(name)")
        .in("header_id", batch)
      if (resWithPax.error && resWithPax.error.message?.includes("pax_projected")) {
        const resLegacy = await supabase
          .from("event_sales_units")
          .select("id, header_id, sold_qty, coordinator_id, coordinators(name)")
          .in("header_id", batch)
        rvUnits.push(...(resLegacy.data || []))
      } else {
        rvUnits.push(...(resWithPax.data || []))
      }
    }
  }

  const commissionPerUnit =
    rvRuleRes.data?.commission_per_unit != null ? Number(rvRuleRes.data.commission_per_unit) : 1000
  const bonusEnabled =
    rvRuleRes.data?.tier_70_enabled != null ? Boolean(rvRuleRes.data.tier_70_enabled) : true
  const bonusAmount =
    rvRuleRes.data?.tier_70_bonus != null ? Number(rvRuleRes.data.tier_70_bonus) : 10000

  const coordById = new Map<string, any>()
  const coordIdByName = new Map<string, string>()
  ;(coordsRes.data || []).forEach((c: any) => {
    coordById.set(c.id, c)
    const k = String(c.name || "").trim().toLowerCase()
    if (k && !coordIdByName.has(k)) coordIdByName.set(k, c.id)
  })

  const paymentMap = new Map<string, any>()
  ;(paymentsRes.data || []).forEach((p: any) => {
    paymentMap.set(`${p.event_master_id}|${p.coordinator_key}`, p)
  })

  const unitsByHeader = new Map<string, any[]>()
  rvUnits.forEach((u) => {
    if (!unitsByHeader.has(u.header_id)) unitsByHeader.set(u.header_id, [])
    unitsByHeader.get(u.header_id)!.push(u)
  })

  const NON_COORD_REGEX = /chofer|^trafic|^traffic|micro\s*\d/i
  const isRealCoord = (name?: string | null) => {
    const n = (name || "").trim()
    if (!n || /^sin coordinador$/i.test(n) || /^s\/d$/i.test(n)) return false
    return !NON_COORD_REGEX.test(n)
  }

  const commAcc = new Map<
    string,
    {
      eventMasterId: string
      coordinatorKey: string
      coordinatorId: string | null
      referente: string
      sold: number
      paxShare: number
      realPaxSum: number
      allUnitsHavePax: boolean
    }
  >()

  rvHeaders.forEach((h: any) => {
    const hUnits = unitsByHeader.get(h.id) || []
    if (hUnits.length === 0) return
    const headerPax = Number(h.pax_projected) || 0
    const headerCoordValid = isRealCoord(h.coordinator_name)

    hUnits.forEach((u: any) => {
      const unitCoordName = (u.coordinators as any)?.name as string | undefined
      let key = "sin-coordinador"
      let coordId: string | null = null
      let name = "Sin Coordinador"

      if (u.coordinator_id && isRealCoord(unitCoordName)) {
        key = u.coordinator_id
        coordId = u.coordinator_id
        name = (unitCoordName || "").trim()
      } else if (headerCoordValid) {
        const hName = String(h.coordinator_name).trim()
        const foundId = coordIdByName.get(hName.toLowerCase())
        if (foundId) {
          key = foundId
          coordId = foundId
        } else {
          key = `name:${hName.toLowerCase()}`
        }
        name = hName
      }

      const accKey = `${h.event_master_id}|${key}`
      if (!commAcc.has(accKey)) {
        commAcc.set(accKey, {
          eventMasterId: h.event_master_id,
          coordinatorKey: key,
          coordinatorId: coordId,
          referente: name,
          sold: 0,
          paxShare: 0,
          realPaxSum: 0,
          allUnitsHavePax: true,
        })
      }
      const a = commAcc.get(accKey)!
      a.sold += Number(u.sold_qty) || 0
      a.paxShare += headerPax / hUnits.length
      const unitPax = u.pax_projected != null ? Number(u.pax_projected) : 0
      if (unitPax > 0) a.realPaxSum += unitPax
      else a.allUnitsHavePax = false
    })
  })

  const pendingByCoordMap = new Map<string, PendingCommissionSummaryRow>()
  let totalPendingAmount = 0
  let pendingRowsCount = 0

  commAcc.forEach((a, accKey) => {
    if (a.sold <= 0) return
    const pay = paymentMap.get(accKey)
    if (pay?.is_paid) return

    const paxOverride = pay?.pax_override != null ? Number(pay.pax_override) : null
    const hasCompleteRealPax = a.allUnitsHavePax && a.realPaxSum > 0
    const pax = paxOverride != null ? paxOverride : hasCompleteRealPax ? a.realPaxSum : Math.round(a.paxShare)
    const ratio = pax > 0 ? (a.sold / pax) * 100 : 0
    const base = a.sold * commissionPerUnit
    const bonus = bonusEnabled && a.coordinatorKey !== "sin-coordinador" && ratio >= 70 ? bonusAmount : 0
    const total = base + bonus

    totalPendingAmount += total
    pendingRowsCount += 1

    const coord = a.coordinatorId ? coordById.get(a.coordinatorId) : null
    const alias = (coord?.alias || "").trim()
    if (!pendingByCoordMap.has(a.referente)) {
      pendingByCoordMap.set(a.referente, {
        referente: a.referente,
        alias,
        viajes: 0,
        vendidos: 0,
        totalPendiente: 0,
      })
    }
    const row = pendingByCoordMap.get(a.referente)!
    if (!row.alias && alias) row.alias = alias
    row.viajes += 1
    row.vendidos += a.sold
    row.totalPendiente += total
  })

  const byCoordinator = Array.from(pendingByCoordMap.values()).sort(
    (a, b) => b.totalPendiente - a.totalPendiente
  )

  // --- C. Executed shows (last 30 days) missing satisfaction surveys ---
  const recentExecuted = recentExecutedRes.data || []
  const recentExecIds = recentExecuted.map((e: any) => e.id)
  const pendingSatisfaction: PendingSatisfactionItem[] = []

  if (recentExecIds.length > 0) {
    const [execHeadersRes, existingSatRes] = await Promise.all([
      supabase
        .from("event_sales_headers")
        .select("id, event_master_id, company_name, company")
        .in("event_master_id", recentExecIds),
      supabase
        .from("event_satisfaction")
        .select("event_master_id, company_name")
        .in("event_master_id", recentExecIds),
    ])

    const execHeaders = execHeadersRes.data || []
    const execHeaderIds = execHeaders.map((h: any) => h.id)
    const { data: execUnits } =
      execHeaderIds.length > 0
        ? await supabase
            .from("event_sales_units")
            .select("header_id, sold_qty")
            .in("header_id", execHeaderIds)
        : { data: [] as any[] }

    const soldByHeader = new Map<string, number>()
    ;(execUnits || []).forEach((u: any) => {
      soldByHeader.set(u.header_id, (soldByHeader.get(u.header_id) || 0) + (Number(u.sold_qty) || 0))
    })

    const satSet = new Set(
      (existingSatRes.data || []).map(
        (s: any) => `${s.event_master_id}|${String(s.company_name || "").trim().toLowerCase()}`
      )
    )
    const execEventMap = new Map<string, any>()
    recentExecuted.forEach((e: any) => execEventMap.set(e.id, e))

    // Focus on RV Traslados / retail agencies that send Google Forms surveys (or any executed header with sold > 0)
    execHeaders.forEach((h: any) => {
      const compName = String(h.company_name || h.company || "").trim()
      if (!compName) return
      const soldQty = soldByHeader.get(h.id) || 0
      if (soldQty <= 0) return
      const satKey = `${h.event_master_id}|${compName.toLowerCase()}`
      if (satSet.has(satKey)) return
      const ev = execEventMap.get(h.event_master_id)
      if (!ev) return
      const v = Array.isArray(ev.venues) ? ev.venues[0] : ev.venues
      pendingSatisfaction.push({
        eventMasterId: ev.id,
        eventDate: String(ev.event_date).slice(0, 10),
        showName: String(ev.show_name || "Show").trim(),
        venueName: v?.name || "S/D",
        companyName: compName,
        soldQty,
      })
    })

    pendingSatisfaction.sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  }

  return {
    generatedAtArg: `${formatShortDateEs(todayIso)} ${nowArg.timeStr} hs`,
    todayIso,
    water,
    pendingToExecute,
    pendingCommissions: {
      totalPendingAmount,
      pendingRowsCount,
      byCoordinator,
    },
    pendingSatisfaction,
  }
}

export function generateWeeklyAdminDigestHtml(digest: WeeklyAdminDigest): string {
  const { water, pendingToExecute, pendingCommissions, pendingSatisfaction } = digest

  const waterBannerBg =
    water.status === "CRITICAL"
      ? "#fef2f2"
      : water.status === "LOW"
      ? "#fffbeb"
      : "#f0fdf4"
  const waterBannerBorder =
    water.status === "CRITICAL"
      ? "#fca5a5"
      : water.status === "LOW"
      ? "#fcd34d"
      : "#86efac"
  const waterBannerTitleColor =
    water.status === "CRITICAL"
      ? "#991b1b"
      : water.status === "LOW"
      ? "#92400e"
      : "#166534"

  const waterHeadline =
    water.status === "CRITICAL"
      ? `⚠️ FALTAN ${water.missingBottles} BOTELLAS (${water.packsToBuy} PACKS DE ${water.packSize}) PARA LOS PRÓXIMOS 7 DÍAS`
      : water.status === "LOW"
      ? `⚡ STOCK JUSTO: QUEDARÍAN ${water.projectedBalance} BOTELLAS TRAS LOS PRÓXIMOS 7 DÍAS`
      : `✓ STOCK DE AGUAS OK: SOBRAN ${water.projectedBalance} BOTELLAS TRAS LOS PRÓXIMOS 7 DÍAS`

  const waterShowsHtml =
    water.upcomingShows.length === 0
      ? `<p style="margin: 8px 0 0; font-size: 12px; color: #64748b;">No hay demanda de aguas registrada para los próximos 7 días.</p>`
      : `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 10px; border-collapse: collapse; font-size: 12px;">
          ${water.upcomingShows
            .map(
              (s) => `
            <tr style="border-top: 1px solid #e2e8f0;">
              <td style="padding: 6px 4px; font-weight: 800; color: #0f172a; white-space: nowrap;">${escapeHtml(formatDayMonthEs(s.eventDate))}</td>
              <td style="padding: 6px 8px; color: #1e293b;"><strong>${escapeHtml(s.showName)}</strong> <span style="color:#64748b;">(${escapeHtml(s.venueName)})</span></td>
              <td style="padding: 6px 4px; text-align: right; font-weight: 800; color: #0369a1; white-space: nowrap;">
                ${s.pendingWater > 0 ? `~${s.pendingWater} u. pend.` : ""}${s.pendingWater > 0 && s.alreadyDeductedWater > 0 ? " · " : ""}${s.alreadyDeductedWater > 0 ? `${s.alreadyDeductedWater} desc.` : ""}
              </td>
            </tr>`
            )
            .join("")}
         </table>`

  const pendingExecuteHtml =
    pendingToExecute.length === 0
      ? `<p style="margin: 0; font-size: 13px; color: #15803d; font-weight: 700;">✓ ¡Todo al día! No tenés shows pasados pendientes de pasar a Ejecutado.</p>`
      : `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 12px;">
          ${pendingToExecute
            .map(
              (ev) => `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 8px 6px; font-weight: 800; color: #0f172a; white-space: nowrap;">${formatShortDateEs(ev.eventDate)}</td>
              <td style="padding: 8px 8px;">
                <strong style="color: #0f172a;">${escapeHtml(ev.showName)}</strong>
                <span style="color: #64748b;"> — ${escapeHtml(ev.venueName)}</span>
                <span style="display:inline-block; margin-left:6px; font-size:10px; font-weight:800; padding:1px 6px; border-radius:999px; background:#fef3c7; color:#92400e; text-transform:uppercase;">${escapeHtml(ev.status)}</span>
              </td>
              <td style="padding: 8px 6px; text-align: right; white-space: nowrap;">
                <a href="${SITE_URL}/settings/eventos?eventId=${ev.id}" style="color: #4f46e5; font-weight: 800; text-decoration: none;">Abrir →</a>
              </td>
            </tr>`
            )
            .join("")}
        </table>`

  const commissionsHtml =
    pendingCommissions.byCoordinator.length === 0
      ? `<p style="margin: 0; font-size: 13px; color: #15803d; font-weight: 700;">✓ ¡Sin comisiones pendientes! Todas las comisiones de RV Traslados están al día.</p>`
      : `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #f8fafc; color: #64748b; font-size: 10px; text-transform: uppercase;">
              <th style="padding: 8px; text-align: left;">Referente</th>
              <th style="padding: 8px; text-align: left;">Alias</th>
              <th style="padding: 8px; text-align: center;">Viajes</th>
              <th style="padding: 8px; text-align: right;">Pendiente</th>
            </tr>
          </thead>
          <tbody>
            ${pendingCommissions.byCoordinator
              .map(
                (c) => `
              <tr style="border-top: 1px solid #f1f5f9;">
                <td style="padding: 8px; font-weight: 800; color: #0f172a;">${escapeHtml(c.referente)}</td>
                <td style="padding: 8px; font-family: monospace; color: #4f46e5; font-weight: 700;">${escapeHtml(c.alias || "Sin alias")}</td>
                <td style="padding: 8px; text-align: center; color: #475569; font-weight: 700;">${c.viajes} (${c.vendidos} v.)</td>
                <td style="padding: 8px; text-align: right; font-weight: 900; color: #b45309;">${formatCurrency(c.totalPendiente)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`

  const satisfactionHtml =
    pendingSatisfaction.length === 0
      ? `<p style="margin: 0; font-size: 13px; color: #15803d; font-weight: 700;">✓ Todas las encuestas de los shows ejecutados recientes están cargadas.</p>`
      : `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 12px;">
          ${pendingSatisfaction
            .slice(0, 10)
            .map(
              (s) => `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 7px 6px; font-weight: 800; color: #0f172a; white-space: nowrap;">${formatShortDateEs(s.eventDate)}</td>
              <td style="padding: 7px 8px;"><strong>${escapeHtml(s.showName)}</strong> <span style="color:#64748b;">(${escapeHtml(s.companyName)} · ${s.soldQty} u.)</span></td>
              <td style="padding: 7px 6px; text-align: right;">
                <a href="${SITE_URL}/informes/satisfaccion" style="color: #4f46e5; font-weight: 800; text-decoration: none;">Cargar →</a>
              </td>
            </tr>`
            )
            .join("")}
        </table>${
          pendingSatisfaction.length > 10
            ? `<p style="margin: 8px 0 0; font-size: 11px; color: #64748b;">+ ${pendingSatisfaction.length - 10} registro(s) adicionales en el panel de Satisfacción.</p>`
            : ""
        }`

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cierre Semanal Administrativo — ${formatShortDateEs(digest.todayIso)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 28px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 720px; background-color: #ffffff; border-radius: 22px; overflow: hidden; border: 1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #312e81 100%); padding: 30px 32px; color: #ffffff;">
              <div style="display: inline-block; background-color: rgba(129, 140, 248, 0.25); border: 1px solid rgba(165, 180, 252, 0.4); color: #e0e7ff; font-size: 10px; font-weight: 900; letter-spacing: 1.8px; text-transform: uppercase; padding: 5px 14px; border-radius: 999px; margin-bottom: 10px;">
                📋 CIERRE SEMANAL ADMINISTRATIVO
              </div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 900; color: #ffffff;">
                Tu resumen de lunes en 2 minutos
              </h1>
              <p style="margin: 6px 0 0; font-size: 12px; color: #cbd5e1;">
                Emitido el ${escapeHtml(digest.generatedAtArg)} (ARG) · Solo para administración (${DEFAULT_ADMIN_DIGEST_EMAIL})
              </p>
            </td>
          </tr>

          <!-- 1. Stock de Aguas -->
          <tr>
            <td style="padding: 24px 28px 12px;">
              <div style="background-color: ${waterBannerBg}; border: 1px solid ${waterBannerBorder}; border-radius: 16px; padding: 16px 18px;">
                <div style="font-size: 11px; font-weight: 900; color: ${waterBannerTitleColor}; letter-spacing: 0.4px;">
                  💧 ${waterHeadline}
                </div>
                <div style="margin-top: 8px; font-size: 12px; color: #334155;">
                  Stock actual: <strong>${water.currentStock} botellas</strong> (${water.currentPacksFull} packs de ${water.packSize}${water.currentBottlesRemainder > 0 ? ` + ${water.currentBottlesRemainder} u.` : ""}) ·
                  Demanda pendiente próx. 7 días: <strong>~${water.pendingDemandBottles} botellas</strong>
                  ${water.alreadyDeductedBottles > 0 ? ` · (${water.alreadyDeductedBottles} u. ya descontadas)` : ""}
                </div>
                ${waterShowsHtml}
                <div style="margin-top: 12px;">
                  <a href="${SITE_URL}/inventario/stock" style="display:inline-block; background:#0284c7; color:#ffffff; font-size:11px; font-weight:800; padding:7px 14px; border-radius:10px; text-decoration:none; text-transform:uppercase;">
                    Ir a Stock de Bebidas →
                  </a>
                </div>
              </div>
            </td>
          </tr>

          <!-- 2. Shows pendientes de pasar a Ejecutado -->
          <tr>
            <td style="padding: 14px 28px;">
              <div style="display:flex; justify-content:space-between; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px;">
                <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                  1. Shows Pasados Pendientes de Pasar a &ldquo;Ejecutado&rdquo; (${pendingToExecute.length})
                </h2>
              </div>
              ${pendingExecuteHtml}
            </td>
          </tr>

          <!-- 3. Comisiones RV Traslados pendientes -->
          <tr>
            <td style="padding: 14px 28px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px;">
                <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                  2. Comisiones RV Traslados Pendientes de Transferir — ${formatCurrency(pendingCommissions.totalPendingAmount)}
                </h2>
              </div>
              ${commissionsHtml}
              <div style="margin-top: 12px;">
                <a href="${SITE_URL}/informes/rv-traslados" style="display:inline-block; background:#0f172a; color:#ffffff; font-size:11px; font-weight:800; padding:7px 14px; border-radius:10px; text-decoration:none; text-transform:uppercase;">
                  Abrir Liquidador de Comisiones →
                </a>
              </div>
            </td>
          </tr>

          <!-- 4. Encuestas de satisfacción pendientes -->
          <tr>
            <td style="padding: 14px 28px 26px;">
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px;">
                <h2 style="margin: 0; font-size: 13px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
                  3. Encuestas de Satisfacción Sin Cargar (${pendingSatisfaction.length})
                </h2>
              </div>
              ${satisfactionHtml}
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

export async function sendWeeklyAdminDigestEmail(params: {
  targetEmail?: string
  dryRun?: boolean
  force?: boolean
} = {}) {
  const supabase = getAdminSupabaseClient()
  const nowArg = getArgentinaDateParts()
  const recipient = (params.targetEmail || DEFAULT_ADMIN_DIGEST_EMAIL).trim()
  const lockKey = `admin_weekly_digest_lock_${nowArg.isoDate}`

  try {
    if (!params.force && !params.dryRun) {
      const { data: existingLock } = await supabase
        .from("settings")
        .select("value")
        .eq("key", lockKey)
        .maybeSingle()
      if (existingLock?.value) {
        return {
          success: true,
          skipped: true,
          reason: "LOCK_ACTIVE",
          message: `El resumen semanal administrativo de hoy (${nowArg.isoDate}) ya fue enviado.`,
        }
      }
    }

    const digest = await buildWeeklyAdminDigest()
    const html = generateWeeklyAdminDigestHtml(digest)
    const waterTag = digest.water.status === "CRITICAL" ? ` · ⚠️ Faltan ${digest.water.packsToBuy} packs agua` : ""
    const subject = `📋 Cierre Semanal (${formatShortDateEs(digest.todayIso)})${waterTag}`

    if (params.dryRun) {
      return { success: true, dryRun: true, recipient, subject, digest }
    }

    const sendRes = await sendEmail({
      to: [recipient],
      subject,
      html,
      from: resolveSender("Viandas Regreso Admin"),
      replyTo: "alpaso.algalope@gmail.com",
    })

    if (sendRes.success) {
      await supabase.from("settings").upsert({
        key: lockKey,
        value: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      await supabase.from("settings").upsert({
        key: "admin_weekly_digest_last_sent",
        value: JSON.stringify({
          sentAt: new Date().toISOString(),
          recipient,
          resendId: sendRes.id || null,
          pendingToExecute: digest.pendingToExecute.length,
          pendingCommissionsTotal: digest.pendingCommissions.totalPendingAmount,
          pendingSatisfaction: digest.pendingSatisfaction.length,
          waterStatus: digest.water.status,
        }),
        updated_at: new Date().toISOString(),
      })
    }

    return {
      success: sendRes.success,
      recipient,
      resendId: sendRes.id || null,
      error: sendRes.error,
      digest,
    }
  } catch (err: any) {
    console.error("[sendWeeklyAdminDigestEmail Error]", err)
    return { success: false, error: err.message || "Error al enviar resumen semanal administrativo" }
  }
}
