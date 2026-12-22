-- ============================================================================
-- IMPORTACIÓN HISTÓRICA 2026 (FEBRERO – ABRIL) — VERSIÓN AUDITADA
-- Excluido: 2026-04-30 Megadeth (ya cargado)
-- Eventos únicos: 54 | Filas empresa: 110 (Ejecutadas: 93, Canceladas: 17)
-- Total Vendidos: 4565 viandas | Total Venta: $28.972.500 (100% cobrado)
-- Recetas asignadas: 100% (Ciabatta: RV/Rock/ValBus/Glo | Pebete: Terco/RioSil)
-- Cuadre de sabores: 93/93 filas exactas (4 ajustes menores de redondeo)
-- NOTA: No descuenta stock. Sin dependencia de constraints UNIQUE (100% idempotente).
-- ============================================================================

BEGIN;

-- Normalizar typo de sede existente ('Boca Junios' -> 'Boca Juniors') sin duplicar
UPDATE public.venues
SET name = 'Boca Juniors'
WHERE id = '9f08701d-06c0-4a22-ada6-ccc6a76c67f6'
  AND NOT EXISTS (SELECT 1 FROM public.venues WHERE name = 'Boca Juniors' AND id <> '9f08701d-06c0-4a22-ada6-ccc6a76c67f6');

DO $$
DECLARE
  v_event_id uuid;
  v_proj_id uuid;
  v_header_id uuid;
BEGIN

  -- [1/54] 2026-02-01 | My Chemical Romance | Huracan (ejecutado)
  v_event_id := '9281875a-b874-4430-a2b9-f10afa514690';
  UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-02-01', 'RV Traslados', 'RV Traslados',
      'Axel - Flor - Guada', 'My Chemical Romance', 'Huracan', 'Huracan', 140,
      323000, 'completado', 'cobrado', 323000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 38, 3,
      33, 2, 7, 1, 0, 36,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 54);
  ELSE
    UPDATE public.event_projections SET projected_pax = 54 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-01', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'My Chemical Romance', 'Huracan', 'Huracan', 54,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 10, 1,
      6, 0, 5, 0, 0, 10,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 140);
  ELSE
    UPDATE public.event_projections SET projected_pax = 140 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-01', 'Terco Tour', 'Terco Tour',
      'Susana', 'My Chemical Romance', 'Huracan', 'Huracan', 140,
      695000, 'completado', 'cobrado', 695000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 139, 9,
      132, 0, 12, 0, 4, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RioSil MDQ', 18);
  ELSE
    UPDATE public.event_projections SET projected_pax = 18 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-01', 'RioSil MDQ', 'RioSil MDQ',
      'Ismael', 'My Chemical Romance', 'Huracan', 'Huracan', 18,
      95000, 'completado', 'cobrado', 95000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 19, 1,
      13, 0, 4, 2, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [2/54] 2026-02-03 | Avenged Sevenfold | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-03' AND lower(show_name) = lower('Avenged Sevenfold') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-03', 'Avenged Sevenfold', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 23);
  ELSE
    UPDATE public.event_projections SET projected_pax = 23 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-03', 'RV Traslados', 'RV Traslados',
      'Axel', 'Avenged Sevenfold', 'Movistar Arena', 'Movistar Arena', 23,
      93500, 'completado', 'cobrado', 93500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 11, 3,
      14, 0, 0, 0, 0, 11,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 36);
  ELSE
    UPDATE public.event_projections SET projected_pax = 36 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-03', 'Terco Tour', 'Terco Tour',
      'Paula', 'Avenged Sevenfold', 'Movistar Arena', 'Movistar Arena', 36,
      175000, 'completado', 'cobrado', 175000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 35, 3,
      36, 0, 1, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [3/54] 2026-02-08 | Doja Cat | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-08' AND lower(show_name) = lower('Doja Cat') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-08', 'Doja Cat', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [4/54] 2026-02-10 | Kali Uchis | Movistar Arena (cancelado)
  v_event_id := 'eb2e8657-05eb-4cf7-a168-061b03dff3cd';
  UPDATE public.events_master SET status = 'cancelado', show_name = 'Kali Uchis' WHERE id = v_event_id;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [5/54] 2026-02-11 | Yandel Sinfónico | Movistar Arena (ejecutado)
  v_event_id := '372998b8-0552-4082-95be-84616eb9c335';
  UPDATE public.events_master SET status = 'ejecutado', venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b', show_name = 'Yandel Sinfónico' WHERE id = v_event_id;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 20);
  ELSE
    UPDATE public.event_projections SET projected_pax = 20 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-11', 'Terco Tour', 'Terco Tour',
      NULL, 'Yandel Sinfónico', 'Movistar Arena', 'Movistar Arena', 20,
      95000, 'completado', 'cobrado', 95000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 19, 3,
      19, 0, 3, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado | Ajuste redondeo sabores: +2 trad', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [6/54] 2026-02-13 | Bad Bunny | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-13' AND lower(show_name) = lower('Bad Bunny') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-13', 'Bad Bunny', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-02-13', 'RV Traslados', 'RV Traslados',
      'Flor, Mati y Axel', 'Bad Bunny', 'River Plate', 'River Plate', 180,
      365500, 'completado', 'cobrado', 365500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 43, 9,
      46, 2, 6, 0, 0, 43,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-13', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Bad Bunny', 'River Plate', 'River Plate', 40,
      153000, 'completado', 'cobrado', 153000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 18, 1,
      18, 0, 1, 0, 0, 18,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 160);
  ELSE
    UPDATE public.event_projections SET projected_pax = 160 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-13', 'Terco Tour', 'Terco Tour',
      'Ludmi - Claudio - Paula', 'Bad Bunny', 'River Plate', 'River Plate', 160,
      875000, 'completado', 'cobrado', 875000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 175, 9,
      178, 0, 4, 1, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado | Ajuste redondeo sabores: +1 trad', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RioSil MDQ', 25);
  ELSE
    UPDATE public.event_projections SET projected_pax = 25 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-13', 'RioSil MDQ', 'RioSil MDQ',
      'Leandro', 'Bad Bunny', 'River Plate', 'River Plate', 25,
      110000, 'completado', 'cobrado', 110000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 22, 2,
      22, 0, 2, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [7/54] 2026-02-14 | Bad Bunny | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-14' AND lower(show_name) = lower('Bad Bunny') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-14', 'Bad Bunny', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 300);
  ELSE
    UPDATE public.event_projections SET projected_pax = 300 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-14', 'RV Traslados', 'RV Traslados',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 300,
      340000, 'completado', 'cobrado', 340000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 40, 6,
      41, 0, 5, 0, 0, 40,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 78);
  ELSE
    UPDATE public.event_projections SET projected_pax = 78 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-14', 'Glo Traslados', 'Glo Traslados',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 78,
      187000, 'completado', 'cobrado', 187000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 22, 1,
      22, 0, 1, 0, 0, 22,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RioSil MDQ', 20);
  ELSE
    UPDATE public.event_projections SET projected_pax = 20 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-14', 'RioSil MDQ', 'RioSil MDQ',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 20,
      95000, 'completado', 'cobrado', 95000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 19, 1,
      18, 0, 2, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 116);
  ELSE
    UPDATE public.event_projections SET projected_pax = 116 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-14', 'Terco Tour', 'Terco Tour',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 116,
      585000, 'completado', 'cobrado', 585000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 117, 6,
      120, 0, 3, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [8/54] 2026-02-14 | Sin Bandera | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-14' AND lower(show_name) = lower('Sin Bandera') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-14', 'Sin Bandera', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 8);
  ELSE
    UPDATE public.event_projections SET projected_pax = 8 WHERE id = v_proj_id;
  END IF;

  -- [9/54] 2026-02-15 | Bad Bunny | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-15' AND lower(show_name) = lower('Bad Bunny') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-15', 'Bad Bunny', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 300);
  ELSE
    UPDATE public.event_projections SET projected_pax = 300 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-15', 'RV Traslados', 'RV Traslados',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 300,
      518500, 'completado', 'cobrado', 518500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 61, 7,
      63, 1, 5, 0, 0, 61,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 58);
  ELSE
    UPDATE public.event_projections SET projected_pax = 58 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-15', 'Glo Traslados', 'Glo Traslados',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 58,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 20, 1,
      20, 1, 0, 1, 0, 20,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 174);
  ELSE
    UPDATE public.event_projections SET projected_pax = 174 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-15', 'Terco Tour', 'Terco Tour',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 174,
      885000, 'completado', 'cobrado', 885000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 177, 9,
      183, 0, 3, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RioSil MDQ', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-15', 'RioSil MDQ', 'RioSil MDQ',
      NULL, 'Bad Bunny', 'River Plate', 'River Plate', 40,
      190000, 'completado', 'cobrado', 190000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 38, 2,
      31, 0, 4, 0, 5, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [10/54] 2026-02-19 | Rufus du Sol | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-19' AND lower(show_name) = lower('Rufus du Sol') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-19', 'Rufus du Sol', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [11/54] 2026-02-19 | Nicki Nicole | Teatro Colon (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-19' AND lower(show_name) = lower('Nicki Nicole') AND venue_id = '9f81354d-45ed-41d5-a11d-69d51e117b17' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-19', 'Nicki Nicole', '9f81354d-45ed-41d5-a11d-69d51e117b17', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [12/54] 2026-02-21 | Festival Buena Vibra | Ciudad Universitaria (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-21' AND lower(show_name) = lower('Festival Buena Vibra') AND venue_id = '27bf3c30-6fbb-4ccf-a0f3-6723401a4b4d' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-21', 'Festival Buena Vibra', '27bf3c30-6fbb-4ccf-a0f3-6723401a4b4d', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;

  -- [13/54] 2026-02-24 | Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-24' AND lower(show_name) = lower('Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-24', 'Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-02-24', 'RV Traslados', 'RV Traslados',
      'Flor', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      34000, 'completado', 'cobrado', 34000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 4, 1,
      5, 0, 0, 0, 0, 4,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 20);
  ELSE
    UPDATE public.event_projections SET projected_pax = 20 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-24', 'Terco Tour', 'Terco Tour',
      'Euge', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 20,
      80000, 'completado', 'cobrado', 80000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 16, 2,
      14, 0, 1, 0, 3, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 7);
  ELSE
    UPDATE public.event_projections SET projected_pax = 7 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-24', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 7,
      76500, 'completado', 'cobrado', 76500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 9, 1,
      8, 1, 2, 0, 0, 9,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [14/54] 2026-02-25 | Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-25' AND lower(show_name) = lower('Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-25', 'Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-02-25', 'RV Traslados', 'RV Traslados',
      'Mati', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      144500, 'completado', 'cobrado', 144500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 17, 3,
      18, 0, 2, 0, 0, 17,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 31);
  ELSE
    UPDATE public.event_projections SET projected_pax = 31 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-25', 'Terco Tour', 'Terco Tour',
      'Claudio', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 31,
      145000, 'completado', 'cobrado', 145000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 29, 2,
      29, 0, 1, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 7);
  ELSE
    UPDATE public.event_projections SET projected_pax = 7 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-25', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 7,
      51000, 'completado', 'cobrado', 51000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 6, 1,
      7, 0, 0, 0, 0, 6,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [15/54] 2026-02-28 | Cazzu | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-02-28' AND lower(show_name) = lower('Cazzu') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-02-28', 'Cazzu', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 8);
  ELSE
    UPDATE public.event_projections SET projected_pax = 8 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-02-28', 'Terco Tour', 'Terco Tour',
      NULL, 'Cazzu', 'Movistar Arena', 'Movistar Arena', 8,
      60000, 'completado', 'cobrado', 60000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 12, 1,
      11, 0, 0, 0, 2, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [16/54] 2026-03-01 | Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-01' AND lower(show_name) = lower('Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-01', 'Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-01', 'RV Traslados', 'RV Traslados',
      'Flor', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      136000, 'completado', 'cobrado', 136000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 16, 3,
      16, 0, 3, 0, 0, 16,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 7);
  ELSE
    UPDATE public.event_projections SET projected_pax = 7 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 30);
  ELSE
    UPDATE public.event_projections SET projected_pax = 30 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-01', 'Terco Tour', 'Terco Tour',
      'Nati', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      200000, 'completado', 'cobrado', 200000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 40, 3,
      43, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [17/54] 2026-03-03 | Big Time Rush | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-03' AND lower(show_name) = lower('Big Time Rush') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-03', 'Big Time Rush', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 20);
  ELSE
    UPDATE public.event_projections SET projected_pax = 20 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-03', 'Terco Tour', 'Terco Tour',
      'Susana', 'Big Time Rush', 'Movistar Arena', 'Movistar Arena', 20,
      110000, 'completado', 'cobrado', 110000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 22, 3,
      23, 0, 1, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RioSil MDQ', 27);
  ELSE
    UPDATE public.event_projections SET projected_pax = 27 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RioSil MDQ') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-03', 'RioSil MDQ', 'RioSil MDQ',
      'Ismael', 'Big Time Rush', 'Movistar Arena', 'Movistar Arena', 27,
      125000, 'completado', 'cobrado', 125000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 25, 2,
      20, 0, 7, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [18/54] 2026-03-04 | Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-04' AND lower(show_name) = lower('Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-04', 'Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-04', 'RV Traslados', 'RV Traslados',
      'Cami / Guada', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 36,
      161500, 'completado', 'cobrado', 161500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 19, 4,
      15, 1, 6, 1, 1, 19,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 7);
  ELSE
    UPDATE public.event_projections SET projected_pax = 7 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-04', 'Glo Traslados', 'Glo Traslados',
      'Mauro', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 7,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 8, 1,
      8, 0, 1, 0, 0, 8,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 30);
  ELSE
    UPDATE public.event_projections SET projected_pax = 30 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-04', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      138000, 'completado', 'cobrado', 138000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 23, 3,
      22, 0, 3, 0, 1, 26,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 30);
  ELSE
    UPDATE public.event_projections SET projected_pax = 30 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-04', 'Terco Tour', 'Terco Tour',
      'Meli', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 30,
      125000, 'completado', 'cobrado', 125000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 25, 3,
      24, 0, 3, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [19/54] 2026-03-05 | Pablo Alboran | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-05' AND lower(show_name) = lower('Pablo Alboran') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-05', 'Pablo Alboran', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-05', 'RV Traslados', 'RV Traslados',
      'Flor', 'Pablo Alboran', 'Movistar Arena', 'Movistar Arena', 18,
      42500, 'completado', 'cobrado', 42500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 5, 2,
      7, 1, 0, 0, 0, 5,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-05', 'Terco Tour', 'Terco Tour',
      'Dani', 'Pablo Alboran', 'Movistar Arena', 'Movistar Arena', 15,
      90000, 'completado', 'cobrado', 90000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 18, 2,
      20, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [20/54] 2026-03-06 | Ale Sanz | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-06' AND lower(show_name) = lower('Ale Sanz') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-06', 'Ale Sanz', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-06', 'Terco Tour', 'Terco Tour',
      'Ludmila', 'Ale Sanz', 'Campo de Polo', 'Campo de Polo', 15,
      65000, 'completado', 'cobrado', 65000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 13, 2,
      15, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [21/54] 2026-03-07 | Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-07' AND lower(show_name) = lower('Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-07', 'Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-07', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 0,
      144000, 'completado', 'cobrado', 144000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 24, 3,
      24, 0, 1, 0, 2, 27,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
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
      v_event_id, v_event_id, '2026-03-07', 'RV Traslados', 'RV Traslados',
      'Guada', 'Chayanne', 'Movistar Arena', 'Movistar Arena', 36,
      195500, 'completado', 'cobrado', 195500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 23, 4,
      18, 0, 5, 0, 4, 23,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [22/54] 2026-03-07 | Ale Sanz + Chayanne | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-07' AND lower(show_name) = lower('Ale Sanz + Chayanne') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-07', 'Ale Sanz + Chayanne', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 52);
  ELSE
    UPDATE public.event_projections SET projected_pax = 52 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-07', 'Terco Tour', 'Terco Tour',
      'Claudio', 'Ale Sanz + Chayanne', 'Movistar Arena', 'Movistar Arena', 52,
      260000, 'completado', 'cobrado', 260000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 52, 3,
      52, 0, 2, 1, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [23/54] 2026-03-13 | Chayanne | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-13' AND lower(show_name) = lower('Chayanne') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-13', 'Chayanne', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 174);
  ELSE
    UPDATE public.event_projections SET projected_pax = 174 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-13', 'Terco Tour', 'Terco Tour',
      'Susana', 'Chayanne', 'Velez', 'Velez', 174,
      865000, 'completado', 'cobrado', 865000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 173, 9,
      161, 0, 9, 1, 11, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-13', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'Chayanne', 'Velez', 'Velez', 40,
      252000, 'completado', 'cobrado', 252000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 42, 3,
      32, 0, 5, 0, 8, 45,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 120);
  ELSE
    UPDATE public.event_projections SET projected_pax = 120 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-13', 'RV Traslados', 'RV Traslados',
      'Matias', 'Chayanne', 'Velez', 'Velez', 120,
      629000, 'completado', 'cobrado', 629000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 74, 6,
      72, 0, 4, 0, 4, 74,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Glo Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Glo Traslados', 30);
  ELSE
    UPDATE public.event_projections SET projected_pax = 30 WHERE id = v_proj_id;
  END IF;

  -- [24/54] 2026-03-13 | Lollapalooza | San Isidro (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-13' AND lower(show_name) = lower('Lollapalooza') AND venue_id = 'e21230d0-fddb-4460-af53-e0b4177b0a6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-13', 'Lollapalooza', 'e21230d0-fddb-4460-af53-e0b4177b0a6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 35);
  ELSE
    UPDATE public.event_projections SET projected_pax = 35 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-13', 'Terco Tour', 'Terco Tour',
      'Paula', 'Lollapalooza', 'San Isidro', 'San Isidro', 35,
      215000, 'completado', 'cobrado', 215000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 43, 3,
      43, 0, 1, 0, 2, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [25/54] 2026-03-14 | Lollapalooza | San Isidro (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-14' AND lower(show_name) = lower('Lollapalooza') AND venue_id = 'e21230d0-fddb-4460-af53-e0b4177b0a6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-14', 'Lollapalooza', 'e21230d0-fddb-4460-af53-e0b4177b0a6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 33);
  ELSE
    UPDATE public.event_projections SET projected_pax = 33 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-14', 'Terco Tour', 'Terco Tour',
      'Karen', 'Lollapalooza', 'San Isidro', 'San Isidro', 33,
      175000, 'completado', 'cobrado', 175000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 35, 3,
      34, 0, 0, 4, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [26/54] 2026-03-15 | Lollapalooza | San Isidro (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-15' AND lower(show_name) = lower('Lollapalooza') AND venue_id = 'e21230d0-fddb-4460-af53-e0b4177b0a6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-15', 'Lollapalooza', 'e21230d0-fddb-4460-af53-e0b4177b0a6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 58);
  ELSE
    UPDATE public.event_projections SET projected_pax = 58 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-15', 'Terco Tour', 'Terco Tour',
      'Euge', 'Lollapalooza', 'San Isidro', 'San Isidro', 58,
      290000, 'completado', 'cobrado', 290000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 58, 3,
      58, 0, 2, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [27/54] 2026-03-15 | Bryan Adams | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-15' AND lower(show_name) = lower('Bryan Adams') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-15', 'Bryan Adams', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-15', 'RV Traslados', 'RV Traslados',
      'Lautaro', 'Bryan Adams', 'Movistar Arena', 'Movistar Arena', 60,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 15, 1,
      10, 0, 4, 0, 2, 15,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 65);
  ELSE
    UPDATE public.event_projections SET projected_pax = 65 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-15', 'Terco Tour', 'Terco Tour',
      'Paula', 'Bryan Adams', 'Movistar Arena', 'Movistar Arena', 65,
      300000, 'completado', 'cobrado', 300000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 60, 4,
      49, 0, 4, 0, 11, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [28/54] 2026-03-21 | Soda Stereo | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-21' AND lower(show_name) = lower('Soda Stereo') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-21', 'Soda Stereo', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 6);
  ELSE
    UPDATE public.event_projections SET projected_pax = 6 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-21', 'Terco Tour', 'Terco Tour',
      NULL, 'Soda Stereo', 'Movistar Arena', 'Movistar Arena', 6,
      30000, 'completado', 'cobrado', 30000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 6, 1,
      6, 0, 1, 0, 0, 7,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [29/54] 2026-03-22 | Soda Stereo | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-22' AND lower(show_name) = lower('Soda Stereo') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-22', 'Soda Stereo', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-22', 'RV Traslados', 'RV Traslados',
      'Martu', 'Soda Stereo', 'Movistar Arena', 'Movistar Arena', 18,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 10, 2,
      8, 0, 0, 0, 4, 10,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-22', 'Terco Tour', 'Terco Tour',
      'Natacha', 'Soda Stereo', 'Movistar Arena', 'Movistar Arena', 40,
      220000, 'completado', 'cobrado', 220000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 44, 3,
      47, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [30/54] 2026-03-23 | AC DC | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-23' AND lower(show_name) = lower('AC DC') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-23', 'AC DC', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 200);
  ELSE
    UPDATE public.event_projections SET projected_pax = 200 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-23', 'Terco Tour', 'Terco Tour',
      'Fidel', 'AC DC', 'River Plate', 'River Plate', 200,
      1236000, 'completado', 'cobrado', 1236000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 206, 12,
      201, 2, 12, 0, 5, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-23', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'AC DC', 'River Plate', 'River Plate', 0,
      112000, 'completado', 'cobrado', 112000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 16, 3,
      17, 0, 2, 0, 0, 19,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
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
      v_event_id, v_event_id, '2026-03-23', 'RV Traslados', 'RV Traslados',
      'Mati', 'AC DC', 'River Plate', 'River Plate', 200,
      654500, 'completado', 'cobrado', 654500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 77, 12,
      76, 0, 6, 0, 7, 77,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [31/54] 2026-03-23 | Il Volo | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-23' AND lower(show_name) = lower('Il Volo') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-23', 'Il Volo', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-23', 'RV Traslados', 'RV Traslados',
      'Flor', 'Il Volo', 'Movistar Arena', 'Movistar Arena', 30,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 15, 3,
      18, 0, 0, 0, 0, 15,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 0);
  ELSE
    UPDATE public.event_projections SET projected_pax = 0 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-23', 'Terco Tour', 'Terco Tour',
      'Paula', 'Il Volo', 'Movistar Arena', 'Movistar Arena', 0,
      300000, 'completado', 'cobrado', 300000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 50, 3,
      45, 0, 0, 1, 7, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [32/54] 2026-03-27 | Tan Bionica | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-27' AND lower(show_name) = lower('Tan Bionica') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-27', 'Tan Bionica', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 139);
  ELSE
    UPDATE public.event_projections SET projected_pax = 139 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'RV Traslados', 'RV Traslados',
      'Mati', 'Tan Bionica', 'Velez', 'Velez', 139,
      629000, 'completado', 'cobrado', 629000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 74, 8,
      58, 0, 15, 0, 9, 74,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 160);
  ELSE
    UPDATE public.event_projections SET projected_pax = 160 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'Terco Tour', 'Terco Tour',
      NULL, 'Tan Bionica', 'Velez', 'Velez', 160,
      840000, 'completado', 'cobrado', 840000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 140, 9,
      137, 0, 4, 0, 8, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'Rock en las Venas', 'Rock en las Venas',
      NULL, 'Tan Bionica', 'Velez', 'Velez', 60,
      140000, 'completado', 'cobrado', 140000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 20, 3,
      22, 0, 1, 0, 0, 23,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [33/54] 2026-03-27 | AC DC | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-27' AND lower(show_name) = lower('AC DC') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-27', 'AC DC', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 244);
  ELSE
    UPDATE public.event_projections SET projected_pax = 244 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'Terco Tour', 'Terco Tour',
      NULL, 'AC DC', 'River Plate', 'River Plate', 244,
      1278000, 'completado', 'cobrado', 1278000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 213, 12,
      213, 2, 4, 4, 4, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 161);
  ELSE
    UPDATE public.event_projections SET projected_pax = 161 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'RV Traslados', 'RV Traslados',
      'Axel', 'AC DC', 'River Plate', 'River Plate', 161,
      544000, 'completado', 'cobrado', 544000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 64, 9,
      64, 0, 7, 0, 2, 64,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'Rock en las Venas', 'Rock en las Venas',
      NULL, 'AC DC', 'River Plate', 'River Plate', 60,
      357000, 'completado', 'cobrado', 357000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 51, 3,
      49, 0, 3, 0, 2, 54,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [34/54] 2026-03-27 | Partido Argentina | Boca Juniors (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-27' AND lower(show_name) = lower('Partido Argentina') AND venue_id = '9f08701d-06c0-4a22-ada6-ccc6a76c67f6' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-27', 'Partido Argentina', '9f08701d-06c0-4a22-ada6-ccc6a76c67f6', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 122);
  ELSE
    UPDATE public.event_projections SET projected_pax = 122 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-27', 'Terco Tour', 'Terco Tour',
      NULL, 'Partido Argentina', 'Boca Juniors', 'Boca Juniors', 122,
      672000, 'completado', 'cobrado', 672000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 112, 6,
      116, 0, 1, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [35/54] 2026-03-28 | Love the 90s | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-28' AND lower(show_name) = lower('Love the 90s') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-28', 'Love the 90s', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 38);
  ELSE
    UPDATE public.event_projections SET projected_pax = 38 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-28', 'Terco Tour', 'Terco Tour',
      'Natacha', 'Love the 90s', 'Movistar Arena', 'Movistar Arena', 38,
      168000, 'completado', 'cobrado', 168000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 28, 3,
      31, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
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
      v_event_id, v_event_id, '2026-03-28', 'RV Traslados', 'RV Traslados',
      NULL, 'Love the 90s', 'Movistar Arena', 'Movistar Arena', 19,
      127500, 'completado', 'cobrado', 127500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 15, 2,
      13, 0, 2, 0, 2, 15,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [36/54] 2026-03-28 | Tan Bionica | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-28' AND lower(show_name) = lower('Tan Bionica') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-28', 'Tan Bionica', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 154);
  ELSE
    UPDATE public.event_projections SET projected_pax = 154 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-28', 'Terco Tour', 'Terco Tour',
      NULL, 'Tan Bionica', 'Velez', 'Velez', 154,
      858000, 'completado', 'cobrado', 858000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 143, 9,
      147, 0, 3, 0, 2, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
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
      v_event_id, v_event_id, '2026-03-28', 'RV Traslados', 'RV Traslados',
      NULL, 'Tan Bionica', 'Velez', 'Velez', 140,
      476000, 'completado', 'cobrado', 476000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 56, 6,
      44, 0, 11, 0, 7, 55,
      'Importado desde Excel 2026 | Facturación Excel: Abril | Ajuste redondeo sabores: +1 trad', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-28', 'Rock en las Venas', 'Rock en las Venas',
      NULL, 'Tan Bionica', 'Velez', 'Velez', 60,
      315000, 'completado', 'cobrado', 315000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 45, 3,
      39, 0, 1, 0, 8, 48,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [37/54] 2026-03-29 | Tan Bionica | Velez (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-29' AND lower(show_name) = lower('Tan Bionica') AND venue_id = 'e1490d27-be3d-4358-8377-794ba9716795' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-29', 'Tan Bionica', 'e1490d27-be3d-4358-8377-794ba9716795', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-29', 'RV Traslados', 'RV Traslados',
      'Lautaro', 'Tan Bionica', 'Velez', 'Velez', 45,
      161500, 'completado', 'cobrado', 161500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 19, 3,
      18, 0, 4, 0, 0, 19,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 55);
  ELSE
    UPDATE public.event_projections SET projected_pax = 55 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-29', 'Terco Tour', 'Terco Tour',
      'Pauli', 'Tan Bionica', 'Velez', 'Velez', 55,
      330000, 'completado', 'cobrado', 330000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 55, 3,
      55, 0, 0, 2, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Factudado 4/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [38/54] 2026-03-31 | AC DC | River Plate (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-31' AND lower(show_name) = lower('AC DC') AND venue_id = 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-31', 'AC DC', 'f4b93cbf-4839-4cf1-b85f-1745fc3c9976', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-03-31', 'RV Traslados', 'RV Traslados',
      NULL, 'AC DC', 'River Plate', 'River Plate', 200,
      1003000, 'completado', 'cobrado', 1003000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 118, 11,
      111, 0, 10, 0, 8, 118,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 338);
  ELSE
    UPDATE public.event_projections SET projected_pax = 338 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-31', 'Terco Tour', 'Terco Tour',
      NULL, 'AC DC', 'River Plate', 'River Plate', 338,
      1962000, 'completado', 'cobrado', 1962000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 327, 18,
      329, 3, 7, 2, 7, 0,
      'Importado desde Excel 2026 | Facturación Excel: Factudado 4/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-31', 'Rock en las Venas', 'Rock en las Venas',
      NULL, 'AC DC', 'River Plate', 'River Plate', 60,
      308000, 'completado', 'cobrado', 308000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 44, 3,
      47, 1, 0, 0, 0, 47,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [39/54] 2026-03-31 | Partido Argentina | Boca Juniors (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-03-31' AND lower(show_name) = lower('Partido Argentina') AND venue_id = '9f08701d-06c0-4a22-ada6-ccc6a76c67f6' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-03-31', 'Partido Argentina', '9f08701d-06c0-4a22-ada6-ccc6a76c67f6', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-31', 'Rock en las Venas', 'Rock en las Venas',
      NULL, 'Partido Argentina', 'Boca Juniors', 'Boca Juniors', 60,
      504000, 'completado', 'cobrado', 504000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 72, 3,
      70, 0, 3, 0, 2, 75,
      'Importado desde Excel 2026 | Facturación Excel: Abril', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 122);
  ELSE
    UPDATE public.event_projections SET projected_pax = 122 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-03-31', 'Terco Tour', 'Terco Tour',
      NULL, 'Partido Argentina', 'Boca Juniors', 'Boca Juniors', 122,
      690000, 'completado', 'cobrado', 690000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 115, 6,
      107, 0, 6, 2, 6, 0,
      'Importado desde Excel 2026 | Facturación Excel: Factudado 4/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [40/54] 2026-04-02 | La Renga | Parque de la Ciudad (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-02' AND lower(show_name) = lower('La Renga') AND venue_id = '1cc05366-5afc-49c1-91ee-ade4f048e802' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-02', 'La Renga', '1cc05366-5afc-49c1-91ee-ade4f048e802', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-02', 'Terco Tour', 'Terco Tour',
      'Pauli', 'La Renga', 'Parque de la Ciudad', 'Parque de la Ciudad', 50,
      306000, 'completado', 'cobrado', 306000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 51, 3,
      50, 0, 0, 1, 3, 0,
      'Importado desde Excel 2026 | Facturación Excel: Factudado 4/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [41/54] 2026-04-04 | La Renga | Parque de la Ciudad (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-04' AND lower(show_name) = lower('La Renga') AND venue_id = '1cc05366-5afc-49c1-91ee-ade4f048e802' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-04', 'La Renga', '1cc05366-5afc-49c1-91ee-ade4f048e802', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 55);
  ELSE
    UPDATE public.event_projections SET projected_pax = 55 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-04', 'Terco Tour', 'Terco Tour',
      'Pauli', 'La Renga', 'Parque de la Ciudad', 'Parque de la Ciudad', 55,
      371000, 'completado', 'cobrado', 371000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 53, 3,
      51, 0, 0, 1, 4, 56,
      'Importado desde Excel 2026 | Facturación Excel: Factudado 4/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-04', 'Rock en las Venas', 'Rock en las Venas',
      'Santiago', 'La Renga', 'Parque de la Ciudad', 'Parque de la Ciudad', 60,
      259000, 'completado', 'cobrado', 259000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 37, 3,
      39, 0, 1, 0, 0, 40,
      'Importado desde Excel 2026 | Facturación Excel: Sin factura', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [42/54] 2026-04-05 | Alejo Igoa | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-05' AND lower(show_name) = lower('Alejo Igoa') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-05', 'Alejo Igoa', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 22);
  ELSE
    UPDATE public.event_projections SET projected_pax = 22 WHERE id = v_proj_id;
  END IF;

  -- [43/54] 2026-04-06 | Soda Stereo | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-06' AND lower(show_name) = lower('Soda Stereo') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-06', 'Soda Stereo', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-06', 'RV Traslados', 'RV Traslados',
      NULL, 'Soda Stereo', 'Movistar Arena', 'Movistar Arena', 30,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 20, 3,
      22, 0, 1, 0, 0, 20,
      'Importado desde Excel 2026 | Facturación Excel: Sin factura', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 45);
  ELSE
    UPDATE public.event_projections SET projected_pax = 45 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-06', 'Terco Tour', 'Terco Tour',
      'Flor', 'Soda Stereo', 'Movistar Arena', 'Movistar Arena', 45,
      252000, 'completado', 'cobrado', 252000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 42, 3,
      44, 0, 0, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado 8/4', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [44/54] 2026-04-12 | Laura Pausini | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-12' AND lower(show_name) = lower('Laura Pausini') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-12', 'Laura Pausini', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-12', 'RV Traslados', 'RV Traslados',
      'Mati', 'Laura Pausini', 'Movistar Arena', 'Movistar Arena', 80,
      459000, 'completado', 'cobrado', 459000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 54, 5,
      42, 1, 11, 0, 6, 54,
      'Importado desde Excel 2026 | Facturación Excel: Facturado 13/4', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [45/54] 2026-04-15 | Sebastián Yatra | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-15' AND lower(show_name) = lower('Sebastián Yatra') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-15', 'Sebastián Yatra', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-15', 'RV Traslados', 'RV Traslados',
      'Guada', 'Sebastián Yatra', 'Movistar Arena', 'Movistar Arena', 22,
      76500, 'completado', 'cobrado', 76500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 9, 3,
      10, 0, 1, 0, 1, 9,
      'Importado desde Excel 2026', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [46/54] 2026-04-16 | Roxette | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-16' AND lower(show_name) = lower('Roxette') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-16', 'Roxette', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-16', 'RV Traslados', 'RV Traslados',
      'Flor', 'Roxette', 'Movistar Arena', 'Movistar Arena', 18,
      68000, 'completado', 'cobrado', 68000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 8, 2,
      8, 0, 2, 0, 0, 8,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 23);
  ELSE
    UPDATE public.event_projections SET projected_pax = 23 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-16', 'Terco Tour', 'Terco Tour',
      'Paula', 'Roxette', 'Movistar Arena', 'Movistar Arena', 23,
      138000, 'completado', 'cobrado', 138000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 23, 3,
      23, 2, 0, 2, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [47/54] 2026-04-17 | Ricky Martin | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-17' AND lower(show_name) = lower('Ricky Martin') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-17', 'Ricky Martin', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 14);
  ELSE
    UPDATE public.event_projections SET projected_pax = 14 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-17', 'Terco Tour', 'Terco Tour',
      'Susana', 'Ricky Martin', 'Campo de Polo', 'Campo de Polo', 14,
      102000, 'completado', 'cobrado', 102000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 17, 3,
      20, 0, 0, 0, 0, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 7);
  ELSE
    UPDATE public.event_projections SET projected_pax = 7 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-17', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'Ricky Martin', 'Campo de Polo', 'Campo de Polo', 7,
      147000, 'completado', 'cobrado', 147000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 21, 3,
      19, 0, 4, 0, 1, 24,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [48/54] 2026-04-17 | Ricky Martin + Drexler | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-17' AND lower(show_name) = lower('Ricky Martin + Drexler') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-17', 'Ricky Martin + Drexler', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-17', 'RV Traslados', 'RV Traslados',
      'Aye', 'Ricky Martin + Drexler', 'Campo de Polo', 'Campo de Polo', 18,
      102000, 'completado', 'cobrado', 102000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 12, 2,
      14, 0, 0, 0, 0, 12,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [49/54] 2026-04-18 | Ricky Martin + Drexler | Movistar Arena (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-18' AND lower(show_name) = lower('Ricky Martin + Drexler') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-18', 'Ricky Martin + Drexler', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-18', 'RV Traslados', 'RV Traslados',
      'Flor', 'Ricky Martin + Drexler', 'Movistar Arena', 'Movistar Arena', 18,
      85000, 'completado', 'cobrado', 85000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 10, 2,
      7, 0, 2, 0, 3, 10,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [50/54] 2026-04-18 | Ricky Martin | Campo de Polo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-18' AND lower(show_name) = lower('Ricky Martin') AND venue_id = '3d55b9c9-3b30-4180-846d-a96ddfa9c50b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-18', 'Ricky Martin', '3d55b9c9-3b30-4180-846d-a96ddfa9c50b', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 40);
  ELSE
    UPDATE public.event_projections SET projected_pax = 40 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-18', 'Terco Tour', 'Terco Tour',
      'Natacha', 'Ricky Martin', 'Campo de Polo', 'Campo de Polo', 40,
      270000, 'completado', 'cobrado', 270000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 45, 3,
      45, 0, 2, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Rock en las Venas', 20);
  ELSE
    UPDATE public.event_projections SET projected_pax = 20 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Rock en las Venas') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-18', 'Rock en las Venas', 'Rock en las Venas',
      'Esteban', 'Ricky Martin', 'Campo de Polo', 'Campo de Polo', 20,
      259000, 'completado', 'cobrado', 259000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 37, 3,
      35, 2, 5, 0, 0, 40,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('ValBus') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'ValBus', 60);
  ELSE
    UPDATE public.event_projections SET projected_pax = 60 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('ValBus') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-18', 'ValBus', 'ValBus',
      'Valeria', 'Ricky Martin', 'Campo de Polo', 'Campo de Polo', 60,
      170000, 'completado', 'cobrado', 170000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 20, 3,
      19, 0, 2, 0, 2, 23,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('ModoTickets') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'ModoTickets', 15);
  ELSE
    UPDATE public.event_projections SET projected_pax = 15 WHERE id = v_proj_id;
  END IF;

  -- [51/54] 2026-04-18 | Las Pastillas del Abuelo + Cura DJ | Plaza de Mayo (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-18' AND lower(show_name) = lower('Las Pastillas del Abuelo + Cura DJ') AND venue_id = '2f6e28c0-8d8c-4184-9547-67fa010ba24e' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-18', 'Las Pastillas del Abuelo + Cura DJ', '2f6e28c0-8d8c-4184-9547-67fa010ba24e', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'Terco Tour', 8);
  ELSE
    UPDATE public.event_projections SET projected_pax = 8 WHERE id = v_proj_id;
  END IF;
  SELECT id INTO v_header_id FROM public.event_sales_headers WHERE event_master_id = v_event_id AND lower(company_name) = lower('Terco Tour') LIMIT 1;
  IF v_header_id IS NULL THEN
    INSERT INTO public.event_sales_headers (
      event_id, event_master_id, event_date, company, company_name,
      coordinator_name, show_name, venue, venue_name, pax_projected,
      total_amount, status, estado_cobro, monto_cobrado
    ) VALUES (
      v_event_id, v_event_id, '2026-04-18', 'Terco Tour', 'Terco Tour',
      'Claudio', 'Las Pastillas del Abuelo + Cura DJ', 'Plaza de Mayo', 'Plaza de Mayo', 8,
      210000, 'completado', 'cobrado', 210000
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 35, 3,
      37, 1, 0, 0, 1, 0,
      'Importado desde Excel 2026 | Facturación Excel: Facturado', '1b81f0eb-2c0c-4684-9a05-e6a1f1618fcc', '8b210569-455e-4c01-a3a0-4854c6209dcf', 'd3ff4610-cbb3-40fa-8e66-0b8430cf6b28', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

  -- [52/54] 2026-04-22 | Soda Stereo | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-22' AND lower(show_name) = lower('Soda Stereo') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-22', 'Soda Stereo', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;

  -- [53/54] 2026-04-24 | Dream Theater | Movistar Arena (cancelado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-24' AND lower(show_name) = lower('Dream Theater') AND venue_id = '8972cfbf-6de1-4f98-a960-01098ebcaf0b' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-24', 'Dream Theater', '8972cfbf-6de1-4f98-a960-01098ebcaf0b', 'cancelado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'cancelado' WHERE id = v_event_id;
  END IF;
  SELECT id INTO v_proj_id FROM public.event_projections WHERE event_id = v_event_id AND lower(company_name) = lower('RV Traslados') LIMIT 1;
  IF v_proj_id IS NULL THEN
    INSERT INTO public.event_projections (event_id, company_name, projected_pax) VALUES (v_event_id, 'RV Traslados', 50);
  ELSE
    UPDATE public.event_projections SET projected_pax = 50 WHERE id = v_proj_id;
  END IF;

  -- [54/54] 2026-04-25 | Myke Towers | Tecnopolis (ejecutado)
  SELECT id INTO v_event_id FROM public.events_master WHERE event_date = '2026-04-25' AND lower(show_name) = lower('Myke Towers') AND venue_id = 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c' LIMIT 1;
  IF v_event_id IS NULL THEN
    INSERT INTO public.events_master (event_date, show_name, venue_id, status)
    VALUES ('2026-04-25', 'Myke Towers', 'cb09302c-8eab-4eb4-aa7f-be273e6e9e6c', 'ejecutado')
    RETURNING id INTO v_event_id;
  ELSE
    UPDATE public.events_master SET status = 'ejecutado' WHERE id = v_event_id;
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
      v_event_id, v_event_id, '2026-04-25', 'RV Traslados', 'RV Traslados',
      NULL, 'Myke Towers', 'Tecnopolis', 'Tecnopolis', 30,
      59500, 'completado', 'cobrado', 59500
    ) RETURNING id INTO v_header_id;

    INSERT INTO public.event_sales_units (
      header_id, unit_name, sold_qty, liberated_qty,
      traditional, traditional_special, vegetarian, vegana, sin_tacc, water_qty,
      observations, recipe_trad_id, recipe_veg_id, recipe_vegan_id, recipe_sintacc_id
    ) VALUES (
      v_header_id, 'Consolidado Excel 2026', 7, 1,
      8, 0, 0, 0, 0, 7,
      'Importado desde Excel 2026 | Ajuste redondeo sabores: +1 trad', 'd18eff57-23be-400b-a605-47c9bb442906', 'b2539bc0-e9d0-4b24-b409-ee0737e199f5', '9ac33585-98a9-4045-826c-91809dddb66e', '65085be6-1bc7-43b9-9f7f-31d186daaccf'
    );
  END IF;

END $$;

COMMIT;
