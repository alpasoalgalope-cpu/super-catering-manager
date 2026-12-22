// ============================================================
// Commercial Rules Engine — Hybrid Evaluation (Per-Unit & Global)
// Pure module shared across Ventas por Evento, Reglas de Precios & Comisiones.
// ============================================================

export type RuleScope = "per_unit" | "global"

export interface CommercialRuleConfig {
  id?: string
  client_id?: string | null
  company_name?: string
  price_base: number
  price_sintacc_base: number
  price_sintacc_threshold: number
  special_sintacc_price?: number | null
  sintacc_limit_pct: number
  free_unit_step?: number | null

  // Legacy booleans (kept synced)
  includes_water?: boolean
  coordinator_included?: boolean
  driver_included?: boolean

  // Centralized hybrid rules (Migration 040)
  is_mayorista: boolean
  water_on_sold: boolean
  water_on_liberated_always: boolean
  allow_sintacc_liberated: boolean

  tier_10_enabled: boolean
  tier_10_water: boolean
  tier_10_scope: RuleScope
  max_liberated_tier10: number

  tier_30_enabled: boolean
  tier_30_scope: RuleScope
  max_liberated_micro: number   // Micro & Minibus
  max_liberated_trafic: number  // Trafic & Combi ONLY

  tier_50_enabled: boolean
  tier_50_scope: RuleScope

  tier_70_enabled: boolean
  tier_70_bonus: number
  tier_70_scope: RuleScope

  commission_per_unit: number

  // Recipes (untouched — preserves Pebete PBT vs Ciabatta)
  recipe_trad_id?: string | null
  recipe_veg_id?: string | null
  recipe_vegan_id?: string | null
  recipe_sintacc_id?: string | null
  noRuleFound?: boolean
}

export interface UnitRuleInput {
  id: string
  name: string
  sold: number
  liberated: number
  traditional: number
  vegetarian: number
  vegana: number
  sin_tacc: number
  water: number
  pax_projected: number | null
  vehicle_type?: string | null
  vehicle_name?: string | null
  water_manual_override?: boolean
  liberated_override?: boolean
  exception_note?: string
  extras?: Array<{ qty: number; unit_price: number }>
}

export interface UnitRuleEvaluation {
  id: string
  name: string
  isTrafic: boolean
  vehicleCapLabel: "Trafic / Combi" | "Micro / Minibus"
  unitPax: number | null
  unitPct: number | null
  hasOwnPax: boolean

  tier10PctUsed: number
  tier10Reached: boolean
  tier10UsesUnit: boolean

  tier30PctUsed: number
  tier30Reached: boolean
  tier30UsesUnit: boolean

  tier50PctUsed: number
  tier50Reached: boolean
  tier50UsesUnit: boolean

  tier70PctUsed: number
  tier70Reached: boolean
  tier70UsesUnit: boolean
  viandasMissingFor70: number | null

  maxLiberatedAllowed: number
  liberatedExceedsMax: boolean
  sinTaccExceedsCommon: boolean
  isSumBalanced: boolean

  suggestedWater: number
  effectiveWater: number
  waterManualOverride: boolean
  liberatedOverride: boolean
  hasCourtesyOrException: boolean

  unitCommissionBase: number
  unitBonus70: number
  unitCommissionTotal: number

  unitErrors: string[]
  unitWarnings: string[]
}

export interface GlobalRuleEvaluation {
  sold: number
  liberated: number
  trad: number
  veg: number
  vegan: number
  st: number
  water: number
  totalViandas: number
  totalExtrasQty: number
  totalExtrasAmount: number
  viandasAmount: number
  amount: number

  pax: number
  totalAssignedUnitPax: number
  unitsWithPaxCount: number
  paxDiff: number
  ocupationPct: number

  CupoGratis: number
  SinTaccFacturables: number
  SinTaccExcedentes: number

  price_base: number
  price_sintacc_effective: number
  price_sintacc_threshold: number
  hasSpecialSinTaccPrice: boolean

  isMayorista: boolean
  commissionPerUnit: number
  commissionBaseAmount: number
  bonus70Count: number
  bonus70TotalAmount: number
  commissionAmount: number

  tier10Enabled: boolean
  tier10Water: boolean
  tier10Scope: RuleScope
  tier30Enabled: boolean
  tier30Scope: RuleScope
  tier50Enabled: boolean
  tier50Scope: RuleScope
  tier70Enabled: boolean
  tier70Bonus: number
  tier70Scope: RuleScope

  unitsValidity: Array<{ id: string; isValid: boolean }>
  unitEvaluations: Record<string, UnitRuleEvaluation>
  unitsWithExceptionsCount: number
  rvValidationErrors: string[]
  allValid: boolean
}

/**
 * Classifies vehicle cap tier:
 * - Trafic / Combi -> max_liberated_trafic (default 2)
 * - Micro / Minibus / anything else -> max_liberated_micro (default 3)
 */
export function isTraficOrCombi(vehicleType?: string | null, vehicleName?: string | null): boolean {
  const combined = `${vehicleType || ""} ${vehicleName || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
  if (combined.includes("minibus") || combined.includes("micro") || combined.includes("doble piso") || combined.includes("semi cama") || combined.includes("cama")) {
    return false
  }
  return combined.includes("trafic") || combined.includes("traffic") || combined.includes("combi") || combined.includes("sprinter")
}

/**
 * Normalizes a raw DB row from `commercial_rules` (+ optional client fallback)
 * into a complete `CommercialRuleConfig`, cleanly handling both post-040 rows
 * and pre-040 fallback defaults.
 */
export function normalizeCommercialRule(rawRule: any, clientRecord?: any, companyName?: string): CommercialRuleConfig {
  const comp = (rawRule?.company_name || companyName || clientRecord?.name || "").trim()
  const compLower = comp.toLowerCase()

  const isRV = compLower.includes("rv traslados") || compLower === "rv"
  const isProxima = compLower.includes("proxima") || compLower.includes("próxima")
  const isRock = compLower.includes("rock")
  const isTerco = compLower.includes("terco")
  const isValBus = compLower.includes("valbus")
  const isCircus = compLower.includes("circus")
  const isFly = compLower.includes("fly")

  const has040Cols = rawRule && rawRule.tier_30_scope !== undefined && rawRule.water_on_sold !== undefined

  const fallbackMayorista = isRock || isTerco || clientRecord?.sale_type?.toLowerCase() === "mayorista"
  const fallbackWaterOnSold = isCircus || isTerco ? false : (rawRule?.includes_water ?? true)
  const fallbackWaterLibAlways = isRock || isProxima ? true : (fallbackMayorista && fallbackWaterOnSold)

  const priceBase = Number(rawRule?.price_base ?? clientRecord?.vianda_price) || 8500
  const priceSintaccBase = Number(rawRule?.price_sintacc_base ?? clientRecord?.sintacc_price) || priceBase
  const priceSintaccThreshold = Number(rawRule?.price_sintacc_threshold) || priceSintaccBase

  const parseScope = (val: any, def: RuleScope): RuleScope => (val === "per_unit" || val === "global" ? val : def)

  return {
    id: rawRule?.id,
    client_id: rawRule?.client_id ?? clientRecord?.id ?? null,
    company_name: comp,
    price_base: priceBase,
    price_sintacc_base: priceSintaccBase,
    price_sintacc_threshold: priceSintaccThreshold,
    special_sintacc_price: rawRule?.special_sintacc_price ?? null,
    sintacc_limit_pct:
      rawRule?.sintacc_limit_pct !== undefined && rawRule?.sintacc_limit_pct !== null && rawRule?.sintacc_limit_pct !== ""
        ? Number(rawRule.sintacc_limit_pct)
        : Number(clientRecord?.sintacc_included_pct) || 0,
    free_unit_step: rawRule?.free_unit_step ?? clientRecord?.free_unit_step ?? null,

    includes_water: has040Cols ? Boolean(rawRule.water_on_sold) : fallbackWaterOnSold,
    coordinator_included: rawRule?.coordinator_included ?? true,
    driver_included: rawRule?.driver_included ?? true,

    is_mayorista: has040Cols ? Boolean(rawRule.is_mayorista) : fallbackMayorista,
    water_on_sold: has040Cols ? Boolean(rawRule.water_on_sold) : fallbackWaterOnSold,
    water_on_liberated_always: has040Cols ? Boolean(rawRule.water_on_liberated_always) : fallbackWaterLibAlways,
    allow_sintacc_liberated: has040Cols ? Boolean(rawRule.allow_sintacc_liberated) : false,

    tier_10_enabled: has040Cols ? Boolean(rawRule.tier_10_enabled) : (rawRule?.coordinator_included ?? true),
    tier_10_water: has040Cols ? Boolean(rawRule.tier_10_water) : (isRock || isProxima),
    tier_10_scope: parseScope(rawRule?.tier_10_scope, isRV || isFly ? "per_unit" : "global"),
    max_liberated_tier10: has040Cols ? Number(rawRule.max_liberated_tier10 ?? 1) : 1,

    tier_30_enabled: has040Cols ? Boolean(rawRule.tier_30_enabled) : (isValBus ? false : (rawRule?.driver_included ?? true)),
    tier_30_scope: parseScope(rawRule?.tier_30_scope, "global"),
    max_liberated_micro: has040Cols ? Number(rawRule.max_liberated_micro ?? 3) : (isValBus ? 1 : 3),
    max_liberated_trafic: has040Cols ? Number(rawRule.max_liberated_trafic ?? 2) : (isValBus ? 1 : 2),

    tier_50_enabled: has040Cols ? Boolean(rawRule.tier_50_enabled) : fallbackWaterOnSold,
    tier_50_scope: parseScope(rawRule?.tier_50_scope, "global"),

    tier_70_enabled: has040Cols ? Boolean(rawRule.tier_70_enabled) : isRV,
    tier_70_bonus: has040Cols ? Number(rawRule.tier_70_bonus ?? 10000) : (isRV ? 10000 : 0),
    tier_70_scope: parseScope(rawRule?.tier_70_scope, isRV || isFly ? "per_unit" : "global"),

    commission_per_unit: has040Cols ? Number(rawRule.commission_per_unit ?? 0) : (isRV || isProxima || isFly ? 1000 : 0),

    recipe_trad_id: rawRule?.recipe_trad_id ?? null,
    recipe_veg_id: rawRule?.recipe_veg_id ?? null,
    recipe_vegan_id: rawRule?.recipe_vegan_id ?? null,
    recipe_sintacc_id: rawRule?.recipe_sintacc_id ?? null,
    noRuleFound: Boolean(rawRule?.noRuleFound),
  }
}

/**
 * Evaluates hybrid commercial rules across all units + global summary.
 */
export function evaluateCommercialRules(params: {
  rule: CommercialRuleConfig | null
  globalPax: number
  units: UnitRuleInput[]
  selectedEventId: string
  selectedCompany: string
  allowGlobalOverride: boolean
}): GlobalRuleEvaluation {
  const { rule, globalPax, units, selectedEventId, selectedCompany, allowGlobalOverride } = params
  const cfg = rule || normalizeCommercialRule(null, undefined, selectedCompany)

  const consolidated = units.reduce(
    (acc, u) => ({
      sold: acc.sold + (Number(u.sold) || 0),
      liberated: acc.liberated + (Number(u.liberated) || 0),
      trad: acc.trad + (Number(u.traditional) || 0),
      veg: acc.veg + (Number(u.vegetarian) || 0),
      vegan: acc.vegan + (Number(u.vegana) || 0),
      st: acc.st + (Number(u.sin_tacc) || 0),
      water: acc.water + (Number(u.water) || 0),
    }),
    { sold: 0, liberated: 0, trad: 0, veg: 0, vegan: 0, st: 0, water: 0 }
  )

  const pax = Math.max(0, Number(globalPax) || 0)
  const ocupationPct = pax > 0 ? (consolidated.sold / pax) * 100 : 0

  const unitsWithPax = units.filter((u) => u.pax_projected !== null && u.pax_projected !== undefined && Number(u.pax_projected) > 0)
  const totalAssignedUnitPax = unitsWithPax.reduce((s, u) => s + Number(u.pax_projected || 0), 0)
  const paxDiff = pax - totalAssignedUnitPax

  const price_base = Number(cfg.price_base) || 0
  const hasSpecialSinTaccPrice = Number(cfg.special_sintacc_price) > 0
  const price_sintacc_effective = hasSpecialSinTaccPrice
    ? Number(cfg.special_sintacc_price)
    : Number(cfg.price_sintacc_base || price_base)
  const price_sintacc_threshold = Number(cfg.price_sintacc_threshold || price_sintacc_effective)

  const unitEvaluations: Record<string, UnitRuleEvaluation> = {}
  const unitsValidity: Array<{ id: string; isValid: boolean }> = []
  const rvValidationErrors: string[] = []
  let unitsWithExceptionsCount = 0
  let bonus70Count = 0
  let bonus70TotalAmount = 0

  // Helper to resolve % for a given tier scope
  const resolvePct = (scope: RuleScope, unitPct: number | null) => {
    if (scope === "per_unit" && unitPct !== null) {
      return { pct: unitPct, usesUnit: true }
    }
    return { pct: ocupationPct, usesUnit: false }
  }

  // Evaluate each unit individually
  units.forEach((u) => {
    const sold = Number(u.sold) || 0
    const liberated = Number(u.liberated) || 0
    const commonUnitViandas = (Number(u.traditional) || 0) + (Number(u.vegetarian) || 0) + (Number(u.vegana) || 0)
    const sumCat = commonUnitViandas + (Number(u.sin_tacc) || 0)
    const sumOp = sold + liberated
    const isSumBalanced = sumCat === sumOp
    unitsValidity.push({ id: u.id, isValid: isSumBalanced })

    const isTrafic = isTraficOrCombi(u.vehicle_type, u.vehicle_name || u.name)
    const vehicleCapLabel = isTrafic ? "Trafic / Combi" : "Micro / Minibus"
    const unitCapMax = isTrafic ? cfg.max_liberated_trafic : cfg.max_liberated_micro

    const hasOwnPax = u.pax_projected !== null && u.pax_projected !== undefined && Number(u.pax_projected) > 0
    const unitPax = hasOwnPax ? Number(u.pax_projected) : null
    const unitPct = unitPax && unitPax > 0 ? (sold / unitPax) * 100 : null

    const t10 = resolvePct(cfg.tier_10_scope, unitPct)
    const t30 = resolvePct(cfg.tier_30_scope, unitPct)
    const t50 = resolvePct(cfg.tier_50_scope, unitPct)
    const t70 = resolvePct(cfg.tier_70_scope, unitPct)

    const tier10Reached = cfg.is_mayorista ? true : (cfg.tier_10_enabled && t10.pct >= 10)
    const tier30Reached = cfg.is_mayorista ? true : (cfg.tier_30_enabled && t30.pct >= 30)
    const tier50Reached = cfg.is_mayorista ? cfg.water_on_sold : (cfg.tier_50_enabled && t50.pct >= 50)
    const tier70Reached = !cfg.is_mayorista && cfg.tier_70_enabled && t70.pct >= 70

    let viandasMissingFor70: number | null = null
    if (!cfg.is_mayorista && cfg.tier_70_enabled) {
      const refPax = cfg.tier_70_scope === "per_unit" ? unitPax : pax
      const refSold = cfg.tier_70_scope === "per_unit" ? sold : consolidated.sold
      if (refPax && refPax > 0) {
        const target = Math.ceil(refPax * 0.7)
        viandasMissingFor70 = Math.max(0, target - refSold)
      }
    }

    // Max liberated allowed for this unit
    let maxLiberatedAllowed = 0
    if (cfg.is_mayorista) {
      maxLiberatedAllowed = unitCapMax
    } else if (tier30Reached) {
      maxLiberatedAllowed = unitCapMax
    } else if (tier10Reached) {
      maxLiberatedAllowed = Math.min(cfg.max_liberated_tier10, unitCapMax)
    }

    // Suggested water for this unit
    let suggestedWater = 0
    if (!cfg.water_on_sold) {
      suggestedWater = 0
    } else if (cfg.water_on_liberated_always || cfg.is_mayorista) {
      suggestedWater = sold + liberated
    } else if (tier50Reached) {
      suggestedWater = sold + liberated
    } else if (tier10Reached && cfg.tier_10_water && liberated > 0) {
      suggestedWater = sold + Math.min(cfg.max_liberated_tier10, liberated)
    } else {
      suggestedWater = sold
    }

    const waterManualOverride = Boolean(u.water_manual_override)
    const liberatedOverride = Boolean(u.liberated_override)
    const effectiveWater = waterManualOverride ? Number(u.water) || 0 : suggestedWater
    const hasCourtesyOrException = waterManualOverride || liberatedOverride
    if (hasCourtesyOrException) unitsWithExceptionsCount++

    const unitErrors: string[] = []
    const unitWarnings: string[] = []

    const sinTaccExceedsCommon = !cfg.allow_sintacc_liberated && liberated > commonUnitViandas
    if (sinTaccExceedsCommon) {
      unitErrors.push(
        `Las viandas Sin TACC no pueden liberarse (${liberated} liberadas vs ${commonUnitViandas} viandas comunes).`
      )
    }

    const liberatedExceedsMax = liberated > maxLiberatedAllowed
    if (liberatedExceedsMax) {
      if (liberatedOverride) {
        unitWarnings.push(
          `Cortesía liberados autorizada (${liberated} asignadas vs tope ${maxLiberatedAllowed} en ${vehicleCapLabel}).`
        )
      } else {
        const pctLabel = cfg.is_mayorista
          ? `régimen mayorista (${vehicleCapLabel})`
          : `${(tier30Reached ? t30.pct : t10.pct).toFixed(1)}% (${(tier30Reached ? t30.usesUnit : t10.usesUnit) ? "micro" : "global"})`
        unitErrors.push(
          `Máx. ${maxLiberatedAllowed} liberada(s) en ${vehicleCapLabel} con ${pctLabel}. Cargaste ${liberated}.`
        )
      }
    }

    if (
      !hasOwnPax &&
      !cfg.is_mayorista &&
      (cfg.tier_10_scope === "per_unit" || cfg.tier_30_scope === "per_unit" || cfg.tier_50_scope === "per_unit" || (cfg.tier_70_enabled && cfg.tier_70_scope === "per_unit"))
    ) {
      unitWarnings.push("Sin PAX propio en este micro — usando % global como referencia.")
    }

    // Per-unit commission
    const unitCommissionBase = sold * (Number(cfg.commission_per_unit) || 0)
    const unitBonus70 =
      !cfg.is_mayorista && cfg.tier_70_enabled && cfg.tier_70_scope === "per_unit" && tier70Reached
        ? Number(cfg.tier_70_bonus) || 0
        : 0
    if (unitBonus70 > 0) {
      bonus70Count += 1
      bonus70TotalAmount += unitBonus70
    }

    // Collect blocking errors unless unit override or global override is enabled
    if (sinTaccExceedsCommon) {
      rvValidationErrors.push(`${u.name}: Las viandas Sin TACC no pueden liberarse (${liberated} lib. > ${commonUnitViandas} comunes).`)
    }
    if (liberatedExceedsMax && !liberatedOverride) {
      rvValidationErrors.push(`${u.name}: Tope ${maxLiberatedAllowed} liberada(s) (${vehicleCapLabel}), tenés ${liberated}. Podés autorizar cortesía en ese micro.`)
    }

    unitEvaluations[u.id] = {
      id: u.id,
      name: u.name,
      isTrafic,
      vehicleCapLabel,
      unitPax,
      unitPct,
      hasOwnPax,
      tier10PctUsed: t10.pct,
      tier10Reached,
      tier10UsesUnit: t10.usesUnit,
      tier30PctUsed: t30.pct,
      tier30Reached,
      tier30UsesUnit: t30.usesUnit,
      tier50PctUsed: t50.pct,
      tier50Reached,
      tier50UsesUnit: t50.usesUnit,
      tier70PctUsed: t70.pct,
      tier70Reached,
      tier70UsesUnit: t70.usesUnit,
      viandasMissingFor70,
      maxLiberatedAllowed,
      liberatedExceedsMax,
      sinTaccExceedsCommon,
      isSumBalanced,
      suggestedWater,
      effectiveWater,
      waterManualOverride,
      liberatedOverride,
      hasCourtesyOrException,
      unitCommissionBase,
      unitBonus70,
      unitCommissionTotal: unitCommissionBase + unitBonus70,
      unitErrors,
      unitWarnings,
    }
  })

  // Global 70% bonus if configured with tier_70_scope === 'global'
  const commissionBaseAmount = consolidated.sold * (Number(cfg.commission_per_unit) || 0)
  if (!cfg.is_mayorista && cfg.tier_70_enabled && cfg.tier_70_scope === "global" && ocupationPct >= 70) {
    bonus70Count = 1
    bonus70TotalAmount = Number(cfg.tier_70_bonus) || 0
  }
  const commissionAmount = commissionBaseAmount + bonus70TotalAmount

  // Billing calculation (preserves 100% existing mayorista & minorista Sin TACC logic)
  const commonViandas = consolidated.trad + consolidated.veg + consolidated.vegan
  let CupoGratis = 0
  let SinTaccFacturables = consolidated.st
  let SinTaccExcedentes = 0
  let viandasAmount = 0

  if (cfg.is_mayorista) {
    const limitPct = Number(cfg.sintacc_limit_pct) || 0
    CupoGratis = limitPct > 0 ? Math.ceil(pax * (limitPct / 100)) : 0
    SinTaccExcedentes = Math.max(0, SinTaccFacturables - CupoGratis)
    const sinTaccEnCupo = Math.min(SinTaccFacturables, CupoGratis)
    const commonFacturables = Math.max(0, commonViandas - consolidated.liberated)
    viandasAmount =
      commonFacturables * price_base +
      sinTaccEnCupo * (limitPct > 0 ? price_base : price_sintacc_effective) +
      SinTaccExcedentes * price_sintacc_threshold
  } else {
    const limitPct = Number(cfg.sintacc_limit_pct) || 0
    if (limitPct > 0 && cfg.allow_sintacc_liberated) {
      SinTaccFacturables = Math.max(0, consolidated.st - consolidated.liberated)
      CupoGratis = Math.ceil(pax * (limitPct / 100))
      SinTaccExcedentes = Math.max(0, SinTaccFacturables - CupoGratis)
      viandasAmount =
        consolidated.sold * price_base +
        SinTaccFacturables * (price_sintacc_effective - price_base) +
        SinTaccExcedentes * (price_sintacc_threshold - price_sintacc_effective)
    } else {
      const commonFacturables = Math.max(0, commonViandas - consolidated.liberated)
      viandasAmount = commonFacturables * price_base + consolidated.st * price_sintacc_effective
    }
  }

  const totalExtrasQty = units.reduce(
    (sum, u) => sum + (u.extras || []).reduce((s, e) => s + (Number(e.qty) || 0), 0),
    0
  )
  const totalExtrasAmount = units.reduce(
    (sum, u) => sum + (u.extras || []).reduce((s, e) => s + (Number(e.qty) || 0) * (Number(e.unit_price) || 0), 0),
    0
  )

  const amount = viandasAmount + totalExtrasAmount
  const allValid =
    unitsValidity.every((v) => v.isValid) &&
    selectedEventId !== "" &&
    selectedCompany !== "" &&
    (rvValidationErrors.length === 0 || allowGlobalOverride)

  return {
    ...consolidated,
    totalViandas: consolidated.sold + consolidated.liberated,
    totalExtrasQty,
    totalExtrasAmount,
    viandasAmount,
    amount,
    pax,
    totalAssignedUnitPax,
    unitsWithPaxCount: unitsWithPax.length,
    paxDiff,
    ocupationPct,
    CupoGratis,
    SinTaccFacturables,
    SinTaccExcedentes,
    price_base,
    price_sintacc_effective,
    price_sintacc_threshold,
    hasSpecialSinTaccPrice,
    isMayorista: cfg.is_mayorista,
    commissionPerUnit: Number(cfg.commission_per_unit) || 0,
    commissionBaseAmount,
    bonus70Count,
    bonus70TotalAmount,
    commissionAmount,
    tier10Enabled: cfg.tier_10_enabled,
    tier10Water: cfg.tier_10_water,
    tier10Scope: cfg.tier_10_scope,
    tier30Enabled: cfg.tier_30_enabled,
    tier30Scope: cfg.tier_30_scope,
    tier50Enabled: cfg.tier_50_enabled,
    tier50Scope: cfg.tier_50_scope,
    tier70Enabled: cfg.tier_70_enabled,
    tier70Bonus: Number(cfg.tier_70_bonus) || 0,
    tier70Scope: cfg.tier_70_scope,
    unitsValidity,
    unitEvaluations,
    unitsWithExceptionsCount,
    rvValidationErrors,
    allValid,
  }
}
