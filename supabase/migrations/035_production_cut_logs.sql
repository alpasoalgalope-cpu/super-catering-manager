-- Migracion 035: Tabla de auditoria de cortes diarios de produccion
CREATE TABLE IF NOT EXISTS public.production_cut_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_date DATE NOT NULL,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status TEXT NOT NULL CHECK (status IN ('SUCCESS', 'FAILED', 'SKIPPED_LOCK')),
    total_viandas INTEGER NOT NULL DEFAULT 0,
    resend_email_id TEXT,
    recipient TEXT NOT NULL,
    error_message TEXT,
    metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_production_cut_logs_target_date ON public.production_cut_logs (target_date);
CREATE INDEX IF NOT EXISTS idx_production_cut_logs_triggered_at ON public.production_cut_logs (triggered_at DESC);

ALTER TABLE public.production_cut_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'production_cut_logs' AND policyname = 'Permitir lectura publica de logs de corte'
    ) THEN
        CREATE POLICY "Permitir lectura publica de logs de corte"
            ON public.production_cut_logs
            FOR SELECT
            USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'production_cut_logs' AND policyname = 'Permitir insercion en logs de corte'
    ) THEN
        CREATE POLICY "Permitir insercion en logs de corte"
            ON public.production_cut_logs
            FOR INSERT
            WITH CHECK (true);
    END IF;
END
$$;
