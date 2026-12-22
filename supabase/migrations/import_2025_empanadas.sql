-- ============================================================================
-- IMPORTACIÓN HISTÓRICA 2025 — COMBOS DE EMPANADAS (VERSIÓN AUDITADA)
-- Excluido: 1 posible duplicado (15/11 en bloque octubre, River, Mati, 59 u. / $501.500)
-- Eventos únicos: 74 | Headers con venta: 75 | Unidades (micros): 77 | Filas $0 solo proyección: 5
-- Total PAX: 5.527 | Total Vendidos: 1.287 combos | Total Venta: $10.733.000 (100% cobrado)
-- Ajuste de sabores: 1 (Shakira 11/12: +1 trad -> 17+5=22)
-- NOTA 1: Recetas en NULL intencionalmente (2025 fueron combos de empanadas, no sándwiches 2026).
-- NOTA 2: No descuenta stock. Sin dependencia de constraints UNIQUE (100% transaccional e idempotente).
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_event_id uuid;
  v_proj_id uuid;
  v_header_id uuid;
BEGIN

  -- [1/74] 2025-02-23 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-02-23' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-02-23', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-02-23', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 10, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [2/74] 2025-02-24 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-02-24' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-02-24', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-02-24', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      110500, 'completado', 'cobrado', 110500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 13, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [3/74] 2025-03-06 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-03-06' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-03-06', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-03-06', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      17000, 'completado', 'cobrado', 17000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 2, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [4/74] 2025-03-07 | Shakira | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-03-07' AND lower(show_name) = lower('Shakira') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-03-07', 'Shakira', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 75);
  ELSE
    UPDATE public.event_projections SET projected_pax = 75 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-03-07', 'RV Traslados', 'RV Traslados',
      'Flor', 'Shakira', 'Campo de Polo', 'Campo de Polo', 75,
      306000, 'completado', 'cobrado', 306000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 36, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [5/74] 2025-03-08 | Shakira | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-03-08' AND lower(show_name) = lower('Shakira') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-03-08', 'Shakira', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 100);
  ELSE
    UPDATE public.event_projections SET projected_pax = 100 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-03-08', 'RV Traslados', 'RV Traslados',
      'Axel', 'Shakira', 'Campo de Polo', 'Campo de Polo', 100,
      340000, 'completado', 'cobrado', 340000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 40, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [6/74] 2025-03-24 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-03-24' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-03-24', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-03-24', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 10, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [7/74] 2025-03-26 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-03-26' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-03-26', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-03-26', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      93500, 'completado', 'cobrado', 93500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 11, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [8/74] 2025-04-01 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-01' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-01', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 30);
  ELSE
    UPDATE public.event_projections SET projected_pax = 30 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-01', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 30,
      25500, 'completado', 'cobrado', 25500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 3, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [9/74] 2025-04-02 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-02' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-02', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 34);
  ELSE
    UPDATE public.event_projections SET projected_pax = 34 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-02', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 34,
      110500, 'completado', 'cobrado', 110500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 13, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [10/74] 2025-04-04 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-04' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-04', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 27);
  ELSE
    UPDATE public.event_projections SET projected_pax = 27 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-04', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 27,
      119000, 'completado', 'cobrado', 119000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 14, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [11/74] 2025-04-09 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-09' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-09', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 22);
  ELSE
    UPDATE public.event_projections SET projected_pax = 22 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-09', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 22,
      59500, 'completado', 'cobrado', 59500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 7, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [12/74] 2025-04-13 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-13' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-13', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-13', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 5, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [13/74] 2025-04-18 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-04-18' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-04-18', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 18);
  ELSE
    UPDATE public.event_projections SET projected_pax = 18 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-04-18', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 18,
      76500, 'completado', 'cobrado', 76500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 9, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [14/74] 2025-05-16 | Reik | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-05-16' AND lower(show_name) = lower('Reik') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-05-16', 'Reik', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;

  -- [15/74] 2025-05-24 | Lali | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-05-24' AND lower(show_name) = lower('Lali') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-05-24', 'Lali', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-05-24', 'RV Traslados', 'RV Traslados',
      'Flor', 'Lali', 'Velez', 'Velez', 50,
      51000, 'completado', 'cobrado', 51000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 6, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [16/74] 2025-05-25 | Lali | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-05-25' AND lower(show_name) = lower('Lali') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-05-25', 'Lali', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-05-25', 'RV Traslados', 'RV Traslados',
      'Mati', 'Lali', 'Velez', 'Velez', 50,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 10, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [17/74] 2025-05-27 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-05-27' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-05-27', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-05-27', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      25500, 'completado', 'cobrado', 25500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 3, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [18/74] 2025-05-31 | Airbag | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-05-31' AND lower(show_name) = lower('Airbag') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-05-31', 'Airbag', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 100);
  ELSE
    UPDATE public.event_projections SET projected_pax = 100 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-05-31', 'RV Traslados', 'RV Traslados',
      'Axel / Martu', 'Airbag', 'River Plate', 'River Plate', 100,
      195500, 'completado', 'cobrado', 195500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 17, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 6, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [19/74] 2025-06-19 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-06-19' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-06-19', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-06-19', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      25500, 'completado', 'cobrado', 25500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 3, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [20/74] 2025-08-07 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-08-07' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-08-07', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-08-07', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      51000, 'completado', 'cobrado', 51000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 6, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [21/74] 2025-08-16 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-08-16' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-08-16', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-08-16', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      8500, 'completado', 'cobrado', 8500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 1, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [22/74] 2025-08-29 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-08-29' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-08-29', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-08-29', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      17000, 'completado', 'cobrado', 17000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 2, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [23/74] 2025-08-30 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-08-30' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-08-30', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-08-30', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      25500, 'completado', 'cobrado', 25500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 3, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [24/74] 2025-09-07 | Lali | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-07' AND lower(show_name) = lower('Lali') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-07', 'Lali', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-07', 'RV Traslados', 'RV Traslados',
      'Flor', 'Lali', 'Velez', 'Velez', 50,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 8, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [25/74] 2025-09-09 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-09' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-09', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 75);
  ELSE
    UPDATE public.event_projections SET projected_pax = 75 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-09', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 75,
      195500, 'completado', 'cobrado', 195500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 23, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [26/74] 2025-09-10 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-10' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-10', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-10', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      102000, 'completado', 'cobrado', 102000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 12, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [27/74] 2025-09-14 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-14' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-14', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 19);
  ELSE
    UPDATE public.event_projections SET projected_pax = 19 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-14', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 19,
      59500, 'completado', 'cobrado', 59500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 7, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [28/74] 2025-09-16 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-16' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-16', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-16', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      161500, 'completado', 'cobrado', 161500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 19, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [29/74] 2025-09-17 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-17' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-17', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-17', 'RV Traslados', 'RV Traslados',
      'Martu', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      34000, 'completado', 'cobrado', 34000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 4, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [30/74] 2025-09-23 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-23' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-23', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-23', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      8500, 'completado', 'cobrado', 8500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 1, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [31/74] 2025-09-24 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-24' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-24', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 24);
  ELSE
    UPDATE public.event_projections SET projected_pax = 24 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-24', 'RV Traslados', 'RV Traslados',
      'Mati', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 24,
      76500, 'completado', 'cobrado', 76500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 9, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [32/74] 2025-09-27 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-09-27' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-09-27', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-09-27', 'RV Traslados', 'RV Traslados',
      'Axel', 'Tini', 'Tecnopolis', 'Tecnopolis', 50,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 5, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [33/74] 2025-10-04 | Airbag | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-04' AND lower(show_name) = lower('Airbag') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-04', 'Airbag', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-04', 'RV Traslados', 'RV Traslados',
      'Axel', 'Airbag', 'River Plate', 'River Plate', 50,
      119000, 'completado', 'cobrado', 119000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 14, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [34/74] 2025-10-05 | Airbag | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-05' AND lower(show_name) = lower('Airbag') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-05', 'Airbag', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-05', 'RV Traslados', 'RV Traslados',
      'Mati', 'Airbag', 'River Plate', 'River Plate', 50,
      93500, 'completado', 'cobrado', 93500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 11, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [35/74] 2025-10-17 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-17' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-17', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-17', 'RV Traslados', 'RV Traslados',
      'Mati', 'Tini', 'Tecnopolis', 'Tecnopolis', 50,
      51000, 'completado', 'cobrado', 51000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 6, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [36/74] 2025-10-11 | Show Histórico (2025) | Sin sede (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-11' AND lower(show_name) = lower('Show Histórico (2025)') AND venue_id IS NULL LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-11', 'Show Histórico (2025)', NULL, 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-11', 'RV Traslados', 'RV Traslados',
      'Guada', 'Show Histórico (2025)', NULL, NULL, 50,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Guada', 5, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [37/74] 2025-10-14 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-14' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-14', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-14', 'RV Traslados', 'RV Traslados',
      'Flor', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 20, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [38/74] 2025-10-15 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-15' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-15', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-15', 'RV Traslados', 'RV Traslados',
      'Axel', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 50,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 5, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [39/74] 2025-10-17 | Guns and Roses | Huracan (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-17' AND lower(show_name) = lower('Guns and Roses') AND venue_id = 'fa823a28-43fc-41c3-b62e-ac7706ed1da9' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-17', 'Guns and Roses', 'fa823a28-43fc-41c3-b62e-ac7706ed1da9', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 115);
  ELSE
    UPDATE public.event_projections SET projected_pax = 115 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-17', 'RV Traslados', 'RV Traslados',
      'Mati', 'Guns and Roses', 'Huracan', 'Huracan', 115,
      280500, 'completado', 'cobrado', 280500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 33, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [40/74] 2025-10-18 | Guns and Roses | Huracan (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-18' AND lower(show_name) = lower('Guns and Roses') AND venue_id = 'fa823a28-43fc-41c3-b62e-ac7706ed1da9' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-18', 'Guns and Roses', 'fa823a28-43fc-41c3-b62e-ac7706ed1da9', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 200);
  ELSE
    UPDATE public.event_projections SET projected_pax = 200 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-18', 'RV Traslados', 'RV Traslados',
      'Flor / Martu', 'Guns and Roses', 'Huracan', 'Huracan', 200,
      187000, 'completado', 'cobrado', 187000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 20, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 2, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [41/74] 2025-10-19 | Rauw Alejandro | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-19' AND lower(show_name) = lower('Rauw Alejandro') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-19', 'Rauw Alejandro', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 19);
  ELSE
    UPDATE public.event_projections SET projected_pax = 19 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-19', 'RV Traslados', 'RV Traslados',
      'Mati', 'Rauw Alejandro', 'Movistar Arena', 'Movistar Arena', 19,
      17000, 'completado', 'cobrado', 17000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 2, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [42/74] 2025-10-21 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-21' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-21', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-21', 'RV Traslados', 'RV Traslados',
      'Guada', 'Tini', 'Tecnopolis', 'Tecnopolis', 150,
      34000, 'completado', 'cobrado', 34000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Guada', 4, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [43/74] 2025-10-22 | Rod Stewart | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-22' AND lower(show_name) = lower('Rod Stewart') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-22', 'Rod Stewart', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-22', 'RV Traslados', 'RV Traslados',
      'Mati', 'Rod Stewart', 'Movistar Arena', 'Movistar Arena', 50,
      161500, 'completado', 'cobrado', 161500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 19, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [44/74] 2025-10-23 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-23' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-23', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 46);
  ELSE
    UPDATE public.event_projections SET projected_pax = 46 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-23', 'RV Traslados', 'RV Traslados',
      'Martu', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 46,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 15, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [45/74] 2025-10-24 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-24' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-24', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 45);
  ELSE
    UPDATE public.event_projections SET projected_pax = 45 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-24', 'RV Traslados', 'RV Traslados',
      'Guada', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 45,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Guada', 8, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [46/74] 2025-10-25 | Tini | Tecnopolis (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-25' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-25', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'cancelado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 160);
  ELSE
    UPDATE public.event_projections SET projected_pax = 160 WHERE id = v_proj_id;
  END IF;

  -- [47/74] 2025-10-27 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-27' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-27', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-27', 'RV Traslados', 'RV Traslados',
      'Guada', 'Tini', 'Tecnopolis', 'Tecnopolis', 150,
      51000, 'completado', 'cobrado', 51000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Guada', 6, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [48/74] 2025-10-31 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-31' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-31', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 140);
  ELSE
    UPDATE public.event_projections SET projected_pax = 140 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-31', 'RV Traslados', 'RV Traslados',
      'Mati', 'Tini', 'Tecnopolis', 'Tecnopolis', 140,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 20, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [49/74] 2025-10-31 | Linkin Park | Parque de la Ciudad (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-10-31' AND lower(show_name) = lower('Linkin Park') AND venue_id = '1cc05366-5afc-49c1-91ee-ade4f048e802' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-10-31', 'Linkin Park', '1cc05366-5afc-49c1-91ee-ade4f048e802', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 180);
  ELSE
    UPDATE public.event_projections SET projected_pax = 180 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-10-31', 'RV Traslados', 'RV Traslados',
      'Axel', 'Linkin Park', 'Parque de la Ciudad', 'Parque de la Ciudad', 180,
      212500, 'completado', 'cobrado', 212500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 25, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [50/74] 2025-11-01 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-01' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-01', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 159);
  ELSE
    UPDATE public.event_projections SET projected_pax = 159 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-01', 'RV Traslados', 'RV Traslados',
      NULL, 'Tini', 'Tecnopolis', 'Tecnopolis', 159,
      272000, 'completado', 'cobrado', 272000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025', 32, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [51/74] 2025-11-02 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-02' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-02', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-02', 'RV Traslados', 'RV Traslados',
      'Cami', 'Tini', 'Tecnopolis', 'Tecnopolis', 150,
      297500, 'completado', 'cobrado', 297500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Cami', 35, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [52/74] 2025-11-07 | Dua Lipa | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-07' AND lower(show_name) = lower('Dua Lipa') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-07', 'Dua Lipa', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 170);
  ELSE
    UPDATE public.event_projections SET projected_pax = 170 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-07', 'RV Traslados', 'RV Traslados',
      'Axel', 'Dua Lipa', 'River Plate', 'River Plate', 170,
      263500, 'completado', 'cobrado', 263500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 31, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [53/74] 2025-11-08 | Dua Lipa | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-08' AND lower(show_name) = lower('Dua Lipa') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-08', 'Dua Lipa', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-08', 'RV Traslados', 'RV Traslados',
      'Martu', 'Dua Lipa', 'River Plate', 'River Plate', 150,
      255000, 'completado', 'cobrado', 255000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 30, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [54/74] 2025-11-08 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-08' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-08', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-08', 'RV Traslados', 'RV Traslados',
      'Axel', 'Tini', 'Tecnopolis', 'Tecnopolis', 150,
      221000, 'completado', 'cobrado', 221000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 26, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [55/74] 2025-11-15 | Oasis | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-15' AND lower(show_name) = lower('Oasis') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-15', 'Oasis', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-15', 'RV Traslados', 'RV Traslados',
      'Mati', 'Oasis', 'River Plate', 'River Plate', 150,
      493000, 'completado', 'cobrado', 493000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 58, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [56/74] 2025-11-15 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-15' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-15', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 100);
  ELSE
    UPDATE public.event_projections SET projected_pax = 100 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-15', 'RV Traslados', 'RV Traslados',
      'Cami', 'Tini', 'Tecnopolis', 'Tecnopolis', 100,
      136000, 'completado', 'cobrado', 136000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Cami', 16, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [57/74] 2025-11-16 | Oasis | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-16' AND lower(show_name) = lower('Oasis') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-16', 'Oasis', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 200);
  ELSE
    UPDATE public.event_projections SET projected_pax = 200 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-16', 'RV Traslados', 'RV Traslados',
      'Axel', 'Oasis', 'River Plate', 'River Plate', 200,
      688500, 'completado', 'cobrado', 688500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 81, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [58/74] 2025-11-16 | Tini | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-16' AND lower(show_name) = lower('Tini') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-16', 'Tini', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 56);
  ELSE
    UPDATE public.event_projections SET projected_pax = 56 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-16', 'RV Traslados', 'RV Traslados',
      'Leon', 'Tini', 'Tecnopolis', 'Tecnopolis', 56,
      110500, 'completado', 'cobrado', 110500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Leon', 13, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [59/74] 2025-11-16 | Show Movistar Arena (2025) | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-11-16' AND lower(show_name) = lower('Show Movistar Arena (2025)') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-11-16', 'Show Movistar Arena (2025)', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 10);
  ELSE
    UPDATE public.event_projections SET projected_pax = 10 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-11-16', 'RV Traslados', 'RV Traslados',
      'Caro', 'Show Movistar Arena (2025)', 'Movistar Arena', 'Movistar Arena', 10,
      34000, 'completado', 'cobrado', 34000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Caro', 4, 0,
      0, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [60/74] 2025-12-08 | Shakira | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-08' AND lower(show_name) = lower('Shakira') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-08', 'Shakira', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 200);
  ELSE
    UPDATE public.event_projections SET projected_pax = 200 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-08', 'RV Traslados', 'RV Traslados',
      'Flor', 'Shakira', 'Velez', 'Velez', 200,
      748000, 'completado', 'cobrado', 748000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 88, 0,
      74, 0, 14, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [61/74] 2025-12-09 | Shakira | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-09' AND lower(show_name) = lower('Shakira') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-09', 'Shakira', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 150);
  ELSE
    UPDATE public.event_projections SET projected_pax = 150 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-09', 'RV Traslados', 'RV Traslados',
      'Mati', 'Shakira', 'Velez', 'Velez', 150,
      544000, 'completado', 'cobrado', 544000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 64, 7,
      51, 0, 20, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [62/74] 2025-12-11 | Shakira | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-11' AND lower(show_name) = lower('Shakira') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-11', 'Shakira', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-11', 'RV Traslados', 'RV Traslados',
      'Flor', 'Shakira', 'Velez', 'Velez', 50,
      187000, 'completado', 'cobrado', 187000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 22, 0,
      17, 0, 5, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas | Ajuste redondeo sabores: +1 trad', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [63/74] 2025-12-12 | María Becerra | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-12' AND lower(show_name) = lower('María Becerra') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-12', 'María Becerra', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 80);
  ELSE
    UPDATE public.event_projections SET projected_pax = 80 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-12', 'RV Traslados', 'RV Traslados',
      'Martu', 'María Becerra', 'River Plate', 'River Plate', 80,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 15, 0,
      14, 0, 1, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [64/74] 2025-12-13 | María Becerra | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-13' AND lower(show_name) = lower('María Becerra') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-13', 'María Becerra', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 100);
  ELSE
    UPDATE public.event_projections SET projected_pax = 100 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-13', 'RV Traslados', 'RV Traslados',
      'Axel', 'María Becerra', 'River Plate', 'River Plate', 100,
      314500, 'completado', 'cobrado', 314500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Axel', 37, 0,
      29, 0, 8, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-13', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'María Becerra', 'River Plate', 'River Plate', 50,
      136000, 'completado', 'cobrado', 136000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 16, 0,
      12, 0, 4, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [65/74] 2025-12-13 | Los Fabulosos Cadillacs | Ferro (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-13' AND lower(show_name) = lower('Los Fabulosos Cadillacs') AND venue_id = '304bf918-bf3a-4577-ab0b-c383580ac765' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-13', 'Los Fabulosos Cadillacs', '304bf918-bf3a-4577-ab0b-c383580ac765', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 45);
  ELSE
    UPDATE public.event_projections SET projected_pax = 45 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-13', 'RV Traslados', 'RV Traslados',
      'Caro', 'Los Fabulosos Cadillacs', 'Ferro', 'Ferro', 45,
      161500, 'completado', 'cobrado', 161500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Caro', 19, 0,
      13, 0, 6, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [66/74] 2025-12-13 | Toto | Campo de Polo (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-13' AND lower(show_name) = lower('Toto') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-13', 'Toto', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'cancelado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;

  -- [67/74] 2025-12-16 | Lali | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-16' AND lower(show_name) = lower('Lali') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-16', 'Lali', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-16', 'RV Traslados', 'RV Traslados',
      'Flor', 'Lali', 'Velez', 'Velez', 40,
      93500, 'completado', 'cobrado', 93500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Flor', 11, 0,
      9, 0, 2, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 17);
  ELSE
    UPDATE public.event_projections SET projected_pax = 17 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-16', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Lali', 'Velez', 'Velez', 17,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 8, 0,
      8, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [68/74] 2025-12-16 | Limp Bizkit | Parque Sarmiento (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-16' AND lower(show_name) = lower('Limp Bizkit') AND venue_id = 'c11e5332-41ad-42e5-8c14-de4db3045711' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-16', 'Limp Bizkit', 'c11e5332-41ad-42e5-8c14-de4db3045711', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 36);
  ELSE
    UPDATE public.event_projections SET projected_pax = 36 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-16', 'RV Traslados', 'RV Traslados',
      'Caro', 'Limp Bizkit', 'Parque Sarmiento', 'Parque Sarmiento', 36,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Caro', 8, 0,
      8, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [69/74] 2025-12-17 | Airbag | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-17' AND lower(show_name) = lower('Airbag') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-17', 'Airbag', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-17', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Airbag', 'River Plate', 'River Plate', 15,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 5, 0,
      5, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 25);
  ELSE
    UPDATE public.event_projections SET projected_pax = 25 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-17', 'RV Traslados', 'RV Traslados',
      'Mati', 'Airbag', 'River Plate', 'River Plate', 25,
      93500, 'completado', 'cobrado', 93500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mati', 11, 0,
      9, 0, 2, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [70/74] 2025-12-18 | Airbag | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-18' AND lower(show_name) = lower('Airbag') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-18', 'Airbag', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-18', 'RV Traslados', 'RV Traslados',
      'Martu', 'Airbag', 'River Plate', 'River Plate', 40,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 15, 0,
      10, 0, 5, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-18', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Airbag', 'River Plate', 'River Plate', 15,
      8500, 'completado', 'cobrado', 8500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 1, 0,
      1, 0, 0, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [71/74] 2025-12-18 | MILO J | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-18' AND lower(show_name) = lower('MILO J') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-18', 'MILO J', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-18', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'MILO J', 'Velez', 'Velez', 15,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 8, 0,
      7, 0, 1, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [72/74] 2025-12-19 | MILO J | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-19' AND lower(show_name) = lower('MILO J') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-19', 'MILO J', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 18);
  ELSE
    UPDATE public.event_projections SET projected_pax = 18 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 59);
  ELSE
    UPDATE public.event_projections SET projected_pax = 59 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-19', 'Terco Tour', 'Terco Tour',
      'Fidel', 'MILO J', 'Velez', 'Velez', 59,
      295000, 'completado', 'cobrado', 295000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Fidel', 59, 0,
      52, 0, 7, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

  -- [73/74] 2025-12-21 | Dillom | Velez (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-21' AND lower(show_name) = lower('Dillom') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-21', 'Dillom', 'e1490d27-be3d-4358-8377-794ba9716795', 'cancelado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 18);
  ELSE
    UPDATE public.event_projections SET projected_pax = 18 WHERE id = v_proj_id;
  END IF;

  -- [74/74] 2025-12-22 | Fede Vigevani | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2025-12-22' AND lower(show_name) = lower('Fede Vigevani') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2025-12-22', 'Fede Vigevani', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-22', 'RV Traslados', 'RV Traslados',
      'Martu', 'Fede Vigevani', 'Velez', 'Velez', 40,
      178500, 'completado', 'cobrado', 178500
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Martu', 21, 0,
      18, 0, 3, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2025-12-22', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Fede Vigevani', 'Velez', 'Velez', 50,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;
    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Empanadas 2025 — Mauro', 20, 0,
      19, 0, 1, 0, 0, 0,
      'Importado desde Excel 2025 — Combos de Empanadas', NULL, NULL, NULL, NULL
    );
  END IF;

END $$;

COMMIT;
