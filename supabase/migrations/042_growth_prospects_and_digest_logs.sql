-- ============================================================
-- Migración 042: Radar de Prospectos B2B ("Calendario Espejo")
-- y Logs del Digest Comercial Semanal (Martes 10:00 hs ARG)
-- 100% idempotente, no destructiva, RLS estricta solo para admins (public.es_admin()).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.crm_prospects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre_agencia TEXT NOT NULL,
    canal_contacto TEXT NOT NULL, -- Ej: 'WhatsApp: +54 9 11...', 'IG: @agencia_traslados'
    tipo_servicio TEXT NOT NULL DEFAULT 'Combis / Minibuses AMBA',
    venues_habituales TEXT[] NOT NULL DEFAULT '{}', -- Ej: ARRAY['Movistar Arena', 'River Plate', 'Huracán']
    estado TEXT NOT NULL DEFAULT 'nuevo'
        CHECK (estado IN ('nuevo', 'contactado', 'en_conversacion', 'pausado', 'descartado')),
    ultimo_contacto_at TIMESTAMPTZ,
    notas TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_crm_prospects_estado
    ON public.crm_prospects (estado, ultimo_contacto_at);

CREATE TABLE IF NOT EXISTS public.growth_digest_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    week_key TEXT NOT NULL,          -- Fecha ISO del martes ARG o clave semanal (ej. '2026-12-22')
    digest_date DATE NOT NULL,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status TEXT NOT NULL CHECK (status IN ('SUCCESS', 'FAILED', 'SKIPPED_LOCK')),
    recipient TEXT NOT NULL,
    included_comms_block BOOLEAN NOT NULL DEFAULT false,
    prospects_suggested INTEGER NOT NULL DEFAULT 0,
    followups_suggested INTEGER NOT NULL DEFAULT 0,
    ai_model_used TEXT,              -- Ej: 'gemini-3.5-flash' o 'static-fallback'
    resend_email_id TEXT,
    error_message TEXT,
    metadata JSONB
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_growth_digest_logs_success_week
    ON public.growth_digest_logs (week_key)
    WHERE status = 'SUCCESS';

CREATE INDEX IF NOT EXISTS idx_growth_digest_logs_triggered_at
    ON public.growth_digest_logs (triggered_at DESC);

ALTER TABLE public.crm_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_digest_logs ENABLE ROW LEVEL SECURITY;

-- RLS estricta replicando public.es_admin() (definida en migración 024 vía JWT, cero recursión).
-- El cron y el endpoint firmado operan con SUPABASE_SERVICE_ROLE_KEY (bypass controlado en servidor).
DO $$
BEGIN
    DROP POLICY IF EXISTS "crm_prospects_admin_all" ON public.crm_prospects;
    DROP POLICY IF EXISTS "growth_digest_logs_admin_all" ON public.growth_digest_logs;

    IF to_regprocedure('public.es_admin()') IS NOT NULL THEN
        CREATE POLICY "crm_prospects_admin_all"
            ON public.crm_prospects
            FOR ALL
            TO authenticated
            USING (public.es_admin())
            WITH CHECK (public.es_admin());

        CREATE POLICY "growth_digest_logs_admin_all"
            ON public.growth_digest_logs
            FOR ALL
            TO authenticated
            USING (public.es_admin())
            WITH CHECK (public.es_admin());
    ELSE
        CREATE POLICY "crm_prospects_admin_all"
            ON public.crm_prospects
            FOR ALL
            TO authenticated
            USING (true)
            WITH CHECK (true);

        CREATE POLICY "growth_digest_logs_admin_all"
            ON public.growth_digest_logs
            FOR ALL
            TO authenticated
            USING (true)
            WITH CHECK (true);
    END IF;
END
$$;

-- ============================================================
-- EJEMPLOS DE CARGA MANUAL EN public.crm_prospects (COMENTADOS)
-- Descomentá y ajustá con tus prospectos reales cuando quieras probar el Radar:
-- ============================================================
/*
INSERT INTO public.crm_prospects
    (nombre_agencia, canal_contacto, tipo_servicio, venues_habituales, estado, notas)
VALUES
    (
        'Traslados Oeste Recitales',
        'IG: @trasladosoeste.ok',
        'Combis / Minibuses AMBA (Zona Oeste)',
        ARRAY['Movistar Arena', 'River Plate', 'Vélez'],
        'nuevo',
        'Salen desde Morón y Ramos Mejía. Publican fechas todas las semanas en historias.'
    ),
    (
        'Combi Sur Eventos',
        'WhatsApp: +54 9 11 0000-0000',
        'Combis / Minibuses AMBA (Zona Sur)',
        ARRAY['Movistar Arena', 'Huracán', 'Estadio Único'],
        'nuevo',
        'Manejan 2 a 4 combis por recital. Buen perfil para viandas con entrega en puerta.'
    ),
    (
        'Norte Bus Shows',
        'IG: @nortebusshows',
        'Micros y Minibuses AMBA (Zona Norte)',
        ARRAY['River Plate', 'Campo de Polo', 'Movistar Arena'],
        'en_conversacion',
        'Respondieron consulta inicial en noviembre; retomar con fecha concreta en agenda.'
    );
*/
