-- ============================================================
-- Migración 041: Automatización de Agenda Logística (Sergio)
-- Tabla de auditoría de envíos semanales/mensuales + destinatario en settings.
-- 100% idempotente, no destructiva, RLS estricta solo para authenticated.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.logistics_schedule_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_type TEXT NOT NULL CHECK (schedule_type IN ('WEEKLY', 'MONTHLY')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status TEXT NOT NULL CHECK (status IN ('SUCCESS', 'FAILED', 'SKIPPED_LOCK', 'SKIPPED_NOT_LAST_DAY')),
    events_count INTEGER NOT NULL DEFAULT 0,
    estimated_viandas INTEGER NOT NULL DEFAULT 0,
    estimated_boxes INTEGER NOT NULL DEFAULT 0,
    recipient TEXT NOT NULL,
    cc_recipient TEXT,
    resend_email_id TEXT,
    error_message TEXT,
    metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_logistics_schedule_logs_type_period
    ON public.logistics_schedule_logs (schedule_type, period_start DESC);

CREATE INDEX IF NOT EXISTS idx_logistics_schedule_logs_triggered_at
    ON public.logistics_schedule_logs (triggered_at DESC);

ALTER TABLE public.logistics_schedule_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    DROP POLICY IF EXISTS "logistics_schedule_logs_authenticated_select" ON public.logistics_schedule_logs;
    CREATE POLICY "logistics_schedule_logs_authenticated_select"
        ON public.logistics_schedule_logs
        FOR SELECT
        TO authenticated
        USING (true);

    DROP POLICY IF EXISTS "logistics_schedule_logs_authenticated_insert" ON public.logistics_schedule_logs;
    CREATE POLICY "logistics_schedule_logs_authenticated_insert"
        ON public.logistics_schedule_logs
        FOR INSERT
        TO authenticated
        WITH CHECK (true);

    DROP POLICY IF EXISTS "logistics_schedule_logs_authenticated_update" ON public.logistics_schedule_logs;
    CREATE POLICY "logistics_schedule_logs_authenticated_update"
        ON public.logistics_schedule_logs
        FOR UPDATE
        TO authenticated
        USING (true)
        WITH CHECK (true);
END
$$;

-- Precargar el correo de Sergio en settings (sin pisar si ya fue editado)
INSERT INTO public.settings (key, value, updated_at)
VALUES ('logistics_recipient_email', 'trasladosergio@hotmail.com', timezone('utc'::text, now()))
ON CONFLICT (key) DO NOTHING;
