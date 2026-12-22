-- ============================================================
-- MIGRACIÓN 037: RUBROS DE CAJA MODO FAZÓN + ENDURECIMIENTO RLS
-- ============================================================
-- 100% idempotente y no destructiva:
--   - NO borra ni modifica rubros ni movimientos históricos (2025/2026).
--   - Agrega los rubros/subrubros nuevos del modelo Fazón.
--   - Endurece RLS de cash_concepts y cash_subconcepts a solo authenticated.
-- ============================================================

BEGIN;

-- 1. Concepto principal nuevo para Tercerización (Graciela)
INSERT INTO public.cash_concepts (name, tipo)
VALUES ('Tercerización', 'Egreso')
ON CONFLICT (name) DO NOTHING;

-- Asegurar existencia de los conceptos base usados por los nuevos subrubros
INSERT INTO public.cash_concepts (name, tipo) VALUES
  ('VENTAS', 'Ingreso'),
  ('EGR. Varios', 'Egreso'),
  ('Impuestos', 'Egreso'),
  ('Administracion', 'Egreso')
ON CONFLICT (name) DO NOTHING;

-- 2. Subrubro: Tercerización (Graciela)
INSERT INTO public.cash_subconcepts (concept_id, name)
SELECT id, 'Tercerización (Graciela)'
FROM public.cash_concepts
WHERE name = 'Tercerización'
ON CONFLICT (concept_id, name) DO NOTHING;

-- 3. Subrubros de Ingresos: Rendimientos MP (+ canales de recaudación opcionales)
INSERT INTO public.cash_subconcepts (concept_id, name)
SELECT id, 'Rendimientos MP'
FROM public.cash_concepts
WHERE name = 'VENTAS'
ON CONFLICT (concept_id, name) DO NOTHING;

-- 4. Subrubro: Comisiones Agencias / Coord. (bajo EGR. Varios, junto a Marketing y Comisiones MP)
INSERT INTO public.cash_subconcepts (concept_id, name)
SELECT id, 'Comisiones Agencias / Coord.'
FROM public.cash_concepts
WHERE name = 'EGR. Varios'
ON CONFLICT (concept_id, name) DO NOTHING;

-- 5. Subrubro: Monotributo (bajo Impuestos, junto a Ingresos Brutos)
INSERT INTO public.cash_subconcepts (concept_id, name)
SELECT id, 'Monotributo'
FROM public.cash_concepts
WHERE name = 'Impuestos'
ON CONFLICT (concept_id, name) DO NOTHING;

-- 6. Subrubro: Honorarios / Salario (bajo Administracion)
INSERT INTO public.cash_subconcepts (concept_id, name)
SELECT id, 'Honorarios / Salario'
FROM public.cash_concepts
WHERE name = 'Administracion'
ON CONFLICT (concept_id, name) DO NOTHING;

-- 7. Endurecer RLS: solo usuarios autenticados (eliminar acceso abierto a anon/public)
ALTER TABLE public.cash_concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_subconcepts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cash_concepts_public_access" ON public.cash_concepts;
DROP POLICY IF EXISTS "cash_concepts_anon_all" ON public.cash_concepts;
DROP POLICY IF EXISTS "cash_concepts_auth_all" ON public.cash_concepts;
CREATE POLICY "cash_concepts_auth_all" ON public.cash_concepts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "cash_subconcepts_public_access" ON public.cash_subconcepts;
DROP POLICY IF EXISTS "cash_subconcepts_anon_all" ON public.cash_subconcepts;
DROP POLICY IF EXISTS "cash_subconcepts_auth_all" ON public.cash_subconcepts;
CREATE POLICY "cash_subconcepts_auth_all" ON public.cash_subconcepts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

COMMIT;
