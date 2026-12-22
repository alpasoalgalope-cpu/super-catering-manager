-- ============================================================
-- MIGRACIÓN 036: ALIAS DE COORDINADORES + LIQUIDADOR DE COMISIONES RV
-- ============================================================

-- 1. Alias de pago (ej. alias de transferencia / MP) en coordinadores (todas las empresas)
ALTER TABLE public.coordinators
  ADD COLUMN IF NOT EXISTS alias text;

COMMENT ON COLUMN public.coordinators.alias IS
  'Alias bancario / Mercado Pago del coordinador para liquidación de comisiones.';

-- 2. Carga inicial de alias RV Traslados (15/15 nombres verificados contra public.coordinators, filtrados por empresa)
UPDATE public.coordinators SET alias = 'm.ferreyra'           WHERE lower(trim(name)) = 'mariana'                        AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Giuli.molinari.mp'    WHERE lower(trim(name)) = 'giuli'                          AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'florribecco'          WHERE lower(trim(name)) = 'flor ribecco'                   AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Pepecaranccini.mp'    WHERE lower(trim(name)) = 'pepe'                           AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'amalinaa.mp'          WHERE lower(trim(name)) = 'camila'                         AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Matias14.Maldonado'   WHERE lower(trim(name)) = 'matias maldonado'               AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Turismo.Martina'      WHERE lower(trim(name)) = 'martina'                        AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'aye.jaime23'          WHERE lower(trim(name)) = 'aye'                            AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Leonderio'            WHERE lower(trim(name)) IN ('leon', 'leo')                 AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Milu.miguel'          WHERE lower(trim(name)) = 'mily'                           AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Gua.martinezz'        WHERE lower(trim(name)) IN ('guada', 'guada martinez')     AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'valenmoreira1412'     WHERE lower(trim(name)) = 'valentina'                      AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'maxipedemonte.mp'     WHERE lower(trim(name)) = 'maxi'                           AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'juliana.bordel'       WHERE lower(trim(name)) = 'ju bordel'                      AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');
UPDATE public.coordinators SET alias = 'Lautaropellegrinet'   WHERE lower(trim(name)) = 'lautaro'                        AND lower(trim(company)) = 'rv traslados' AND (alias IS NULL OR alias = '');

-- 3. Registro de pagos de comisiones (1 fila por evento + coordinador)
CREATE TABLE IF NOT EXISTS public.rv_commission_payments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_master_id uuid NOT NULL REFERENCES public.events_master(id) ON DELETE CASCADE,
  coordinator_key text NOT NULL,                 -- uuid del coordinador (texto) o 'sin-coordinador'
  coordinator_id  uuid REFERENCES public.coordinators(id) ON DELETE SET NULL,
  is_paid         boolean NOT NULL DEFAULT false,
  paid_at         date,
  paid_amount     numeric,
  pax_override    integer,                       -- PAX declarado por coordinador (si difiere del reparto automático)
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rv_commission_payments_unique UNIQUE (event_master_id, coordinator_key)
);

CREATE INDEX IF NOT EXISTS idx_rv_commission_payments_event ON public.rv_commission_payments(event_master_id);
CREATE INDEX IF NOT EXISTS idx_rv_commission_payments_paid  ON public.rv_commission_payments(is_paid);

ALTER TABLE public.rv_commission_payments ENABLE ROW LEVEL SECURITY;

-- Solo usuarios autenticados (panel admin con login de Supabase); sin acceso público anon
DROP POLICY IF EXISTS rv_commission_payments_auth_all ON public.rv_commission_payments;
DROP POLICY IF EXISTS rv_commission_payments_anon_all ON public.rv_commission_payments;

CREATE POLICY rv_commission_payments_auth_all ON public.rv_commission_payments
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
