-- ============================================================
-- 039_store_catalog_and_extras.sql
-- Catálogo flexible de Tienda Online, fotos en Storage y
-- soporte de Extras/Postres en Pedidos, Ventas por Evento,
-- Remitos PDF, Portal Coordinador y Corte Nocturno.
-- ============================================================

-- 1. Catálogo Maestro de Productos
CREATE TABLE IF NOT EXISTS public.store_catalog_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'Viandas',
  default_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (default_price >= 0),
  image_url TEXT,
  badge TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  counts_for_commission BOOLEAN NOT NULL DEFAULT false,
  legacy_slot TEXT CHECK (
    legacy_slot IS NULL OR legacy_slot IN ('tradicional', 'vegetariano', 'vegano', 'sintacc')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un único producto maestro por legacy_slot (si no es NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_store_catalog_legacy_slot_unique
  ON public.store_catalog_products (legacy_slot)
  WHERE legacy_slot IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_store_catalog_category_sort
  ON public.store_catalog_products (category, sort_order, name);

-- 2. Selección y precios por Tienda (M:N entre online_store_events y store_catalog_products)
CREATE TABLE IF NOT EXISTS public.store_event_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_event_id UUID NOT NULL REFERENCES public.online_store_events(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.store_catalog_products(id) ON DELETE CASCADE,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  custom_price NUMERIC(12,2) CHECK (custom_price IS NULL OR custom_price >= 0),
  custom_name TEXT,
  custom_description TEXT,
  sort_order INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_store_event_product UNIQUE (store_event_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_store_event_products_store
  ON public.store_event_products (store_event_id, is_enabled);

-- 3. Columnas no destructivas en online_orders
-- items_breakdown JSONB array:
-- [{ "product_id": "uuid", "name": "...", "category": "Viandas|Postres|...", "qty": 2,
--    "unit_price": 4500, "subtotal": 9000, "legacy_slot": "tradicional"|null,
--    "counts_for_commission": true|false }]
ALTER TABLE public.online_orders
  ADD COLUMN IF NOT EXISTS items_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extras_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

-- 4. Columnas no destructivas en event_sales_units
-- extras_breakdown JSONB array:
-- [{ "product_id": "uuid"|null, "name": "Cuadrado 8x8", "category": "Postres",
--    "qty": 3, "unit_price": 4500 }]
ALTER TABLE public.event_sales_units
  ADD COLUMN IF NOT EXISTS extras_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extras_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

-- 5. Seed idempotente: 4 Viandas actuales + 2 Extras de ejemplo
INSERT INTO public.store_catalog_products
  (slug, name, description, category, default_price, image_url, badge, is_active, sort_order, counts_for_commission, legacy_slot)
VALUES
  (
    'vianda-tradicional',
    'Combo Tradicional + Agua sin Gas',
    'Sándwich en pan Ciabatta artesanal de jamón cocido, queso, mix de verdes y tomate + Agua mineral 500ml.',
    'Viandas',
    12000,
    NULL,
    'Clásico',
    true,
    10,
    true,
    'tradicional'
  ),
  (
    'vianda-vegetariana',
    'Combo Vegetariano + Agua sin Gas',
    'Sándwich en pan Ciabatta artesanal de queso, huevo, mix de verdes y tomate fresco + Agua mineral 500ml.',
    'Viandas',
    12000,
    NULL,
    'Vegetariano',
    true,
    20,
    true,
    'vegetariano'
  ),
  (
    'vianda-sintacc',
    'Combo Sin TACC (Apto Celíacos) + Agua sin Gas',
    'Sándwich individual de jamón y queso en pan libre de gluten, envasado y sellado en origen + Agua mineral 500ml.',
    'Viandas',
    15000,
    '/images/sintacc_packaged.jpg',
    'Apto Celíacos',
    true,
    30,
    true,
    'sintacc'
  ),
  (
    'vianda-vegana',
    'Combo Vegano + Agua sin Gas',
    'Sándwich en pan Ciabatta de lechuga, tomate y zanahoria rallada + Agua mineral 500ml.',
    'Viandas',
    12000,
    NULL,
    'Vegano',
    true,
    40,
    true,
    'vegano'
  ),
  (
    'cuadrado-8x8',
    'Cuadrado Dulce 8x8',
    'Cuadrado artesanal 8x8 envuelto individualmente (ideal para sumar al regreso).',
    'Postres',
    4500,
    NULL,
    'Nuevo',
    true,
    110,
    false,
    NULL
  ),
  (
    'chipa-150g',
    'Chipá Artesanal (150g)',
    'Porción individual de chipá de queso envuelta y lista para el viaje.',
    'Snacks / Chipá',
    4000,
    NULL,
    'Snack',
    true,
    210,
    false,
    NULL
  )
ON CONFLICT (slug) DO NOTHING;

-- 6. RLS en nuevas tablas
ALTER TABLE public.store_catalog_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_event_products ENABLE ROW LEVEL SECURITY;

-- Lectura pública (tienda online sin login): SOLO productos activos
DROP POLICY IF EXISTS store_catalog_anon_select ON public.store_catalog_products;
CREATE POLICY store_catalog_anon_select
  ON public.store_catalog_products
  FOR SELECT
  TO anon
  USING (is_active = true);

-- Admin autenticado: lectura y escritura total
DROP POLICY IF EXISTS store_catalog_auth_all ON public.store_catalog_products;
CREATE POLICY store_catalog_auth_all
  ON public.store_catalog_products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Lectura pública de asignación de productos: SOLO habilitados en tiendas activas
DROP POLICY IF EXISTS store_event_products_anon_select ON public.store_event_products;
CREATE POLICY store_event_products_anon_select
  ON public.store_event_products
  FOR SELECT
  TO anon
  USING (
    is_enabled = true
    AND EXISTS (
      SELECT 1
      FROM public.online_store_events s
      WHERE s.id = store_event_products.store_event_id
        AND s.is_active = true
    )
  );

-- Admin autenticado: lectura y escritura total
DROP POLICY IF EXISTS store_event_products_auth_all ON public.store_event_products;
CREATE POLICY store_event_products_auth_all
  ON public.store_event_products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 7. Supabase Storage: bucket público "store-products"
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'store-products',
  'store-products',
  true,
  5242880, -- 5 MB máx por foto
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: lectura pública, escritura/borrado SOLO authenticated
DROP POLICY IF EXISTS store_products_public_read ON storage.objects;
CREATE POLICY store_products_public_read
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'store-products');

DROP POLICY IF EXISTS store_products_auth_insert ON storage.objects;
CREATE POLICY store_products_auth_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'store-products');

DROP POLICY IF EXISTS store_products_auth_update ON storage.objects;
CREATE POLICY store_products_auth_update
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'store-products')
  WITH CHECK (bucket_id = 'store-products');

DROP POLICY IF EXISTS store_products_auth_delete ON storage.objects;
CREATE POLICY store_products_auth_delete
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'store-products');
