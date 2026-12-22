-- ============================================================
-- 040_commercial_rules_and_unit_pax.sql
-- Centraliza reglas comerciales híbridas (global / por micro)
-- en Supabase, agrega PAX por micro y flags de cortesía manual.
-- ============================================================

-- 1. Nuevas columnas de reglas híbridas y topes en commercial_rules
ALTER TABLE public.commercial_rules
  ADD COLUMN IF NOT EXISTS is_mayorista BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS water_on_sold BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS water_on_liberated_always BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS allow_sintacc_liberated BOOLEAN NOT NULL DEFAULT false,

  -- Escalón 10% (Coordinador / 1ra liberada)
  ADD COLUMN IF NOT EXISTS tier_10_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS tier_10_water BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tier_10_scope TEXT NOT NULL DEFAULT 'per_unit'
    CHECK (tier_10_scope IN ('per_unit', 'global')),
  ADD COLUMN IF NOT EXISTS max_liberated_tier10 INTEGER NOT NULL DEFAULT 1
    CHECK (max_liberated_tier10 >= 0),

  -- Escalón 30% (Choferes / tripulación completa)
  ADD COLUMN IF NOT EXISTS tier_30_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS tier_30_scope TEXT NOT NULL DEFAULT 'global'
    CHECK (tier_30_scope IN ('per_unit', 'global')),

  -- Topes de liberados diferenciados por tipo de vehículo
  -- Micro / Minibus -> max_liberated_micro (3)
  -- Trafic / Combi  -> max_liberated_trafic (2)
  ADD COLUMN IF NOT EXISTS max_liberated_micro INTEGER NOT NULL DEFAULT 3
    CHECK (max_liberated_micro >= 0),
  ADD COLUMN IF NOT EXISTS max_liberated_trafic INTEGER NOT NULL DEFAULT 2
    CHECK (max_liberated_trafic >= 0),

  -- Escalón 50% (Agua bonificada en liberados)
  ADD COLUMN IF NOT EXISTS tier_50_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS tier_50_scope TEXT NOT NULL DEFAULT 'global'
    CHECK (tier_50_scope IN ('per_unit', 'global')),

  -- Escalón 70% (Bono extra alto rendimiento)
  ADD COLUMN IF NOT EXISTS tier_70_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tier_70_bonus NUMERIC(12,2) NOT NULL DEFAULT 10000
    CHECK (tier_70_bonus >= 0),
  ADD COLUMN IF NOT EXISTS tier_70_scope TEXT NOT NULL DEFAULT 'per_unit'
    CHECK (tier_70_scope IN ('per_unit', 'global')),

  -- Comisión fija por vianda vendida
  ADD COLUMN IF NOT EXISTS commission_per_unit NUMERIC(12,2) NOT NULL DEFAULT 0
    CHECK (commission_per_unit >= 0);

-- 2. Seed no destructivo con la configuración ACTUAL exacta de cada agencia
-- (Solo actualiza los campos nuevos; preserva intactos precios y recipe_*_id)

-- 2A. Fallback general desde columnas existentes + clients.sale_type
UPDATE public.commercial_rules cr
SET
  is_mayorista = COALESCE(
    (SELECT lower(c.sale_type) = 'mayorista'
     FROM public.clients c
     WHERE c.id = cr.client_id OR lower(trim(c.name)) = lower(trim(cr.company_name))
     LIMIT 1),
    false
  ),
  water_on_sold = COALESCE(cr.includes_water, true),
  water_on_liberated_always = COALESCE(
    (SELECT lower(c.sale_type) = 'mayorista'
     FROM public.clients c
     WHERE c.id = cr.client_id OR lower(trim(c.name)) = lower(trim(cr.company_name))
     LIMIT 1),
    false
  ) AND COALESCE(cr.includes_water, true),
  tier_10_enabled = COALESCE(cr.coordinator_included, true),
  tier_30_enabled = COALESCE(cr.driver_included, true),
  tier_50_enabled = COALESCE(cr.includes_water, true),
  tier_70_enabled = false,
  commission_per_unit = 0,
  max_liberated_tier10 = 1,
  max_liberated_micro = 3,
  max_liberated_trafic = 2;

-- 2B. RV Traslados (Acuerdo vigente con Ricardo: 30% choferes global, 70% bono individual por micro)
UPDATE public.commercial_rules
SET
  is_mayorista = false,
  water_on_sold = true,
  water_on_liberated_always = false,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = false,
  tier_10_scope = 'per_unit',
  max_liberated_tier10 = 1,
  tier_30_enabled = true,
  tier_30_scope = 'global',
  max_liberated_micro = 3,
  max_liberated_trafic = 2,
  tier_50_enabled = true,
  tier_50_scope = 'global',
  tier_70_enabled = true,
  tier_70_bonus = 10000,
  tier_70_scope = 'per_unit',
  commission_per_unit = 1000
WHERE lower(company_name) LIKE '%rv traslados%' OR lower(trim(company_name)) = 'rv';

-- 2C. Próxima Estación (Minorista con agua siempre + comisión $1.000/vianda a empresa, sin bono 70%)
UPDATE public.commercial_rules
SET
  is_mayorista = false,
  water_on_sold = true,
  water_on_liberated_always = true,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = true,
  tier_10_scope = 'global',
  max_liberated_tier10 = 1,
  tier_30_enabled = true,
  tier_30_scope = 'global',
  max_liberated_micro = 3,
  max_liberated_trafic = 2,
  tier_50_enabled = true,
  tier_50_scope = 'global',
  tier_70_enabled = false,
  tier_70_bonus = 0,
  tier_70_scope = 'global',
  commission_per_unit = 1000
WHERE lower(company_name) LIKE '%proxima%' OR lower(company_name) LIKE '%próxima%';

-- 2D. Rock en las Venas (Mayorista: tripulación siempre liberada + agua siempre)
UPDATE public.commercial_rules
SET
  is_mayorista = true,
  water_on_sold = true,
  water_on_liberated_always = true,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = true,
  tier_30_enabled = true,
  tier_50_enabled = true,
  tier_70_enabled = false,
  tier_70_bonus = 0,
  commission_per_unit = 0,
  max_liberated_micro = 3,
  max_liberated_trafic = 2
WHERE lower(company_name) LIKE '%rock%';

-- 2E. Terco Tour (Mayorista sin agua + preserva sus recipe_*_id de Pebete PBT)
UPDATE public.commercial_rules
SET
  is_mayorista = true,
  water_on_sold = false,
  water_on_liberated_always = false,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = false,
  tier_30_enabled = true,
  tier_50_enabled = false,
  tier_70_enabled = false,
  tier_70_bonus = 0,
  commission_per_unit = 0,
  max_liberated_micro = 3,
  max_liberated_trafic = 2
WHERE lower(company_name) LIKE '%terco%';

-- 2F. ValBus (Solo chofer: máx 1 liberada por coche a partir del 10%, con agua)
UPDATE public.commercial_rules
SET
  is_mayorista = false,
  water_on_sold = true,
  water_on_liberated_always = false,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = false,
  tier_10_scope = 'global',
  max_liberated_tier10 = 1,
  tier_30_enabled = false,
  tier_30_scope = 'global',
  max_liberated_micro = 1,
  max_liberated_trafic = 1,
  tier_50_enabled = true,
  tier_50_scope = 'global',
  tier_70_enabled = false,
  tier_70_bonus = 0,
  commission_per_unit = 0
WHERE lower(company_name) LIKE '%valbus%';

-- 2G. Circus Tours (Minorista sin agua)
UPDATE public.commercial_rules
SET
  is_mayorista = false,
  water_on_sold = false,
  water_on_liberated_always = false,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = false,
  tier_30_enabled = true,
  tier_50_enabled = false,
  tier_70_enabled = false,
  tier_70_bonus = 0,
  commission_per_unit = 0,
  max_liberated_micro = 3,
  max_liberated_trafic = 2
WHERE lower(company_name) LIKE '%circus%';

-- 2H. Fly Tour (Misma lógica híbrida que RV Traslados, sin bono 70%, comisión $1.000/vianda)
UPDATE public.commercial_rules
SET
  is_mayorista = false,
  water_on_sold = true,
  water_on_liberated_always = false,
  allow_sintacc_liberated = false,
  tier_10_enabled = true,
  tier_10_water = false,
  tier_10_scope = 'per_unit',
  max_liberated_tier10 = 1,
  tier_30_enabled = true,
  tier_30_scope = 'global',
  max_liberated_micro = 3,
  max_liberated_trafic = 2,
  tier_50_enabled = true,
  tier_50_scope = 'global',
  tier_70_enabled = false,
  tier_70_bonus = 0,
  tier_70_scope = 'per_unit',
  commission_per_unit = 1000
WHERE lower(company_name) LIKE '%fly%';

-- 3. PAX por micro en Gestión de Eventos (event_bus_assignments)
ALTER TABLE public.event_bus_assignments
  ADD COLUMN IF NOT EXISTS pax_projected INTEGER
    CHECK (pax_projected IS NULL OR pax_projected >= 0);

-- 4. PAX por micro, vehículo y cortesías manuales en Ventas por Evento (event_sales_units)
ALTER TABLE public.event_sales_units
  ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pax_projected INTEGER
    CHECK (pax_projected IS NULL OR pax_projected >= 0),
  ADD COLUMN IF NOT EXISTS water_manual_override BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS liberated_override BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS exception_note TEXT;
