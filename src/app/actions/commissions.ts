"use server"

import { createClient } from "@/lib/supabase/server"

// ============================================================
// LIQUIDADOR DE COMISIONES — RV TRASLADOS
// ============================================================

const RV_COMMISSION_PER_UNIT = 1000        // $ por vianda vendida
const RV_BONUS_THRESHOLD_PCT = 70          // % de ratio (vendidos / PAX) a partir del cual aplica el adicional
const RV_BONUS_AMOUNT = 10000              // $ adicional por superar el umbral

const RULE_META = {
  commissionPerUnit: RV_COMMISSION_PER_UNIT,
  bonusThresholdPct: RV_BONUS_THRESHOLD_PCT,
  bonusAmount: RV_BONUS_AMOUNT
}

export interface CommissionRow {
  key: string                    // `${eventMasterId}|${coordinatorKey}`
  eventMasterId: string
  coordinatorKey: string         // uuid del coordinador o 'sin-coordinador' / 'name:xxx'
  coordinatorId: string | null
  fecha: string                  // YYYY-MM-DD
  referente: string
  alias: string
  recital: string
  venue: string
  pax: number
  paxIsEstimated: boolean        // true si el PAX se repartió automáticamente entre varios coordinadores
  paxOverride: number | null
  proyeccion: number
  vendidos: number
  ratio: number                  // 0-100
  comisionUnit: number
  comisiones: number
  comisionAd: number
  total: number
  isPaid: boolean
  paidAt: string | null
}

export interface CommissionLiquidationResult {
  success: boolean
  rows: CommissionRow[]
  aliasAvailable: boolean
  paymentsAvailable: boolean
  conversionFactor: number
  commissionPerUnit: number
  bonusThresholdPct: number
  bonusAmount: number
  error?: string
}

const NON_COORDINATOR_REGEX = /chofer|^trafic|^traffic|micro\s*\d/i

function isRealCoordinatorName(name?: string | null) {
  const n = (name || "").trim()
  if (!n) return false
  if (/^sin coordinador$/i.test(n) || /^s\/d$/i.test(n)) return false
  return !NON_COORDINATOR_REGEX.test(n)
}

async function fetchInBatches<T = any>(
  client: ReturnType<typeof createClient>,
  table: string,
  selectCols: string,
  column: string,
  ids: string[],
  batchSize = 80
): Promise<T[]> {
  const unique = Array.from(new Set(ids.filter(Boolean)))
  if (unique.length === 0) return []
  const batches: string[][] = []
  for (let i = 0; i < unique.length; i += batchSize) batches.push(unique.slice(i, i + batchSize))
  const results = await Promise.all(
    batches.map(async (b) => {
      const { data, error } = await client.from(table).select(selectCols).in(column, b)
      if (error) throw error
      return (data || []) as T[]
    })
  )
  return results.flat()
}

function isMissingObjectError(err: any, token: string) {
  const msg = `${err?.message || ""} ${err?.details || ""} ${err?.hint || ""}`.toLowerCase()
  return (
    err?.code === "PGRST205" ||
    err?.code === "42P01" ||
    err?.code === "42703" ||
    (msg.includes(token.toLowerCase()) && (msg.includes("does not exist") || msg.includes("could not find") || msg.includes("schema cache")))
  )
}

export async function getRVCommissionLiquidationAction(): Promise<CommissionLiquidationResult> {
  try {
    const supabase = createClient()
    // 1. Headers de RV Traslados (solo eventos ejecutados)
    const { data: headers, error: hErr } = await supabase
      .from("event_sales_headers")
      .select(`
        id, event_master_id, pax_projected, total_amount, coordinator_name,
        events_master!event_master_id!inner (
          id, event_date, show_name, status,
          venues ( name )
        )
      `)
      .ilike("company_name", "%RV Traslados%")
      .ilike("events_master.status", "%ejecutado%")

    if (hErr) throw hErr
    if (!headers || headers.length === 0) {
      return { success: true, rows: [], aliasAvailable: true, paymentsAvailable: true, conversionFactor: 0.5, ...RULE_META }
    }

    // 2. Factor de conversión (proyección = PAX × factor) + regla comercial vigente de RV Traslados
    const { data: client } = await supabase
      .from("clients")
      .select("id, conversion_factor")
      .ilike("name", "%RV Traslados%")
      .limit(1)
      .maybeSingle()
    const factor = Number(client?.conversion_factor) || 0.5

    let commissionPerUnit = RV_COMMISSION_PER_UNIT
    let bonusEnabled = true
    let bonusAmount = RV_BONUS_AMOUNT
    try {
      const { data: rvRule, error: rErr } = await supabase
        .from("commercial_rules")
        .select("commission_per_unit, tier_70_enabled, tier_70_bonus")
        .ilike("company_name", "%RV Traslados%")
        .limit(1)
        .maybeSingle()
      if (!rErr && rvRule) {
        if (rvRule.commission_per_unit != null) commissionPerUnit = Number(rvRule.commission_per_unit)
        if (rvRule.tier_70_enabled != null) bonusEnabled = Boolean(rvRule.tier_70_enabled)
        if (rvRule.tier_70_bonus != null) bonusAmount = Number(rvRule.tier_70_bonus)
      }
    } catch {
      // Fallback silencioso a defaults si migración 040 aún no corrió
    }
    const activeRuleMeta = {
      commissionPerUnit,
      bonusThresholdPct: RV_BONUS_THRESHOLD_PCT,
      bonusAmount: bonusEnabled ? bonusAmount : 0,
    }

    // 3. Unidades (micros) con su coordinador y PAX real por micro (si migración 040 ya corrió)
    const headerIds = headers.map((h: any) => h.id)
    let units: any[] = []
    try {
      units = await fetchInBatches<any>(
        supabase,
        "event_sales_units",
        "id, header_id, unit_name, sold_qty, pax_projected, coordinator_id, coordinators(name)",
        "header_id",
        headerIds
      )
    } catch (uErr: any) {
      if (isMissingObjectError(uErr, "pax_projected")) {
        units = await fetchInBatches<any>(
          supabase,
          "event_sales_units",
          "id, header_id, unit_name, sold_qty, coordinator_id, coordinators(name)",
          "header_id",
          headerIds
        )
      } else {
        throw uErr
      }
    }

    // 4. Coordinadores (con alias si la columna existe)
    let aliasAvailable = true
    let coordinators: any[] = []
    {
      const withAlias = await supabase.from("coordinators").select("id, name, alias")
      if (withAlias.error) {
        if (isMissingObjectError(withAlias.error, "alias")) {
          aliasAvailable = false
          const plain = await supabase.from("coordinators").select("id, name")
          coordinators = plain.data || []
        } else {
          throw withAlias.error
        }
      } else {
        coordinators = withAlias.data || []
      }
    }
    const coordById = new Map<string, any>()
    const coordIdByName = new Map<string, string>()
    coordinators.forEach((c) => {
      coordById.set(c.id, c)
      const k = (c.name || "").trim().toLowerCase()
      if (k && !coordIdByName.has(k)) coordIdByName.set(k, c.id)
    })

    // 5. Pagos registrados
    let paymentsAvailable = true
    const paymentMap = new Map<string, any>()
    {
      const { data: pays, error: pErr } = await supabase.from("rv_commission_payments").select("*")
      if (pErr) {
        if (isMissingObjectError(pErr, "rv_commission_payments")) paymentsAvailable = false
        else throw pErr
      } else {
        ;(pays || []).forEach((p) => paymentMap.set(`${p.event_master_id}|${p.coordinator_key}`, p))
      }
    }

    // 6. Agrupar por (evento + coordinador)
    const unitsByHeader = new Map<string, any[]>()
    units.forEach((u) => {
      if (!unitsByHeader.has(u.header_id)) unitsByHeader.set(u.header_id, [])
      unitsByHeader.get(u.header_id)!.push(u)
    })

    type Acc = {
      eventMasterId: string
      coordinatorKey: string
      coordinatorId: string | null
      referente: string
      fecha: string
      recital: string
      venue: string
      sold: number
      paxShare: number
      realPaxSum: number
      allUnitsHavePax: boolean
      unitCount: number
      groupsInEvent: number
    }
    const acc = new Map<string, Acc>()

    headers.forEach((h: any) => {
      const em = h.events_master
      if (!em) return
      const hUnits = unitsByHeader.get(h.id) || []
      if (hUnits.length === 0) return

      const headerPax = Number(h.pax_projected) || 0
      const headerCoordValid = isRealCoordinatorName(h.coordinator_name)

      const resolved = hUnits.map((u) => {
        const unitCoordName = (u.coordinators as any)?.name as string | undefined
        let key = "sin-coordinador"
        let coordId: string | null = null
        let name = "Sin Coordinador"

        if (u.coordinator_id && isRealCoordinatorName(unitCoordName)) {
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
        return { u, key, coordId, name }
      })

      const groupKeys = new Set(resolved.map((r) => r.key))

      resolved.forEach(({ u, key, coordId, name }) => {
        const accKey = `${h.event_master_id}|${key}`
        if (!acc.has(accKey)) {
          acc.set(accKey, {
            eventMasterId: h.event_master_id,
            coordinatorKey: key,
            coordinatorId: coordId,
            referente: name,
            fecha: em.event_date,
            recital: em.show_name || "S/D",
            venue: em.venues?.name || "S/D",
            sold: 0,
            paxShare: 0,
            realPaxSum: 0,
            allUnitsHavePax: true,
            unitCount: 0,
            groupsInEvent: groupKeys.size
          })
        }
        const a = acc.get(accKey)!
        a.sold += Number(u.sold_qty) || 0
        a.paxShare += headerPax / hUnits.length
        const unitPax = u.pax_projected != null ? Number(u.pax_projected) : 0
        if (unitPax > 0) {
          a.realPaxSum += unitPax
        } else {
          // Resguardo: si CUALQUIERA de las unidades del coordinador quedó sin pax_projected,
          // no usar suma parcial como PAX real (evita falsos positivos en bono 70%).
          a.allUnitsHavePax = false
        }
        a.unitCount += 1
      })
    })

    // 7. Construir filas
    const rows: CommissionRow[] = []
    acc.forEach((a, accKey) => {
      if (a.sold <= 0) return
      const payment = paymentMap.get(accKey)
      const paxOverride = payment?.pax_override != null ? Number(payment.pax_override) : null
      const hasCompleteRealPax = a.allUnitsHavePax && a.realPaxSum > 0
      const paxAuto = hasCompleteRealPax ? a.realPaxSum : Math.round(a.paxShare)
      const pax = paxOverride != null ? paxOverride : paxAuto
      const paxIsEstimated =
        paxOverride == null &&
        !hasCompleteRealPax &&
        (a.groupsInEvent > 1 || (a.unitCount > 1 && a.realPaxSum > 0))
      const ratio = pax > 0 ? (a.sold / pax) * 100 : 0
      const comisiones = a.sold * commissionPerUnit
      const comisionAd =
        bonusEnabled && a.coordinatorKey !== "sin-coordinador" && ratio >= RV_BONUS_THRESHOLD_PCT
          ? bonusAmount
          : 0
      const coord = a.coordinatorId ? coordById.get(a.coordinatorId) : null

      rows.push({
        key: accKey,
        eventMasterId: a.eventMasterId,
        coordinatorKey: a.coordinatorKey,
        coordinatorId: a.coordinatorId,
        fecha: a.fecha,
        referente: a.referente,
        alias: (coord?.alias || "").trim(),
        recital: a.recital,
        venue: a.venue,
        pax,
        paxIsEstimated,
        paxOverride,
        proyeccion: Math.round(pax * factor),
        vendidos: a.sold,
        ratio,
        comisionUnit: commissionPerUnit,
        comisiones,
        comisionAd,
        total: comisiones + comisionAd,
        isPaid: !!payment?.is_paid,
        paidAt: payment?.paid_at || null
      })
    })

    rows.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.referente.localeCompare(b.referente))

    return { success: true, rows, aliasAvailable, paymentsAvailable, conversionFactor: factor, ...activeRuleMeta }
  } catch (err: any) {
    console.error("Error in getRVCommissionLiquidationAction:", err)
    return {
      success: false,
      rows: [],
      aliasAvailable: true,
      paymentsAvailable: true,
      conversionFactor: 0.5,
      ...RULE_META,
      error: err.message || "Error al generar la liquidación de comisiones"
    }
  }
}

export interface CommissionPaymentInput {
  eventMasterId: string
  coordinatorKey: string
  coordinatorId: string | null
  isPaid: boolean
  paidAt: string | null
  paidAmount?: number | null
}

export async function setCommissionPaymentsAction(
  items: CommissionPaymentInput[]
): Promise<{ success: boolean; error?: string; missingTable?: boolean }> {
  try {
    if (!items || items.length === 0) return { success: true }
    const supabase = createClient()
    const now = new Date().toISOString()
    const payload = items.map((i) => ({
      event_master_id: i.eventMasterId,
      coordinator_key: i.coordinatorKey,
      coordinator_id: i.coordinatorId,
      is_paid: i.isPaid,
      paid_at: i.isPaid ? i.paidAt : null,
      paid_amount: i.isPaid ? (i.paidAmount ?? null) : null,
      updated_at: now
    }))
    const { error } = await supabase
      .from("rv_commission_payments")
      .upsert(payload, { onConflict: "event_master_id,coordinator_key" })
    if (error) {
      if (isMissingObjectError(error, "rv_commission_payments")) {
        return { success: false, missingTable: true, error: "Falta ejecutar la migración 036 en Supabase." }
      }
      throw error
    }
    return { success: true }
  } catch (err: any) {
    console.error("Error in setCommissionPaymentsAction:", err)
    return { success: false, error: err.message || "No se pudo guardar el pago" }
  }
}

export async function setCommissionPaxOverrideAction(input: {
  eventMasterId: string
  coordinatorKey: string
  coordinatorId: string | null
  pax: number | null
}): Promise<{ success: boolean; error?: string; missingTable?: boolean }> {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("rv_commission_payments")
      .upsert(
        [{
          event_master_id: input.eventMasterId,
          coordinator_key: input.coordinatorKey,
          coordinator_id: input.coordinatorId,
          pax_override: input.pax,
          updated_at: new Date().toISOString()
        }],
        { onConflict: "event_master_id,coordinator_key" }
      )
    if (error) {
      if (isMissingObjectError(error, "rv_commission_payments")) {
        return { success: false, missingTable: true, error: "Falta ejecutar la migración 036 en Supabase." }
      }
      throw error
    }
    return { success: true }
  } catch (err: any) {
    console.error("Error in setCommissionPaxOverrideAction:", err)
    return { success: false, error: err.message || "No se pudo guardar el PAX" }
  }
}

export async function updateCoordinatorAliasAction(
  coordinatorId: string,
  alias: string
): Promise<{ success: boolean; error?: string; missingColumn?: boolean }> {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("coordinators")
      .update({ alias: alias.trim() || null })
      .eq("id", coordinatorId)
    if (error) {
      if (isMissingObjectError(error, "alias")) {
        return { success: false, missingColumn: true, error: "Falta ejecutar la migración 036 en Supabase." }
      }
      throw error
    }
    return { success: true }
  } catch (err: any) {
    console.error("Error in updateCoordinatorAliasAction:", err)
    return { success: false, error: err.message || "No se pudo guardar el alias" }
  }
}
