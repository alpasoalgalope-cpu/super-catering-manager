# Arquitectura y Funcionamiento — Módulo de Ventas por Evento

Documento técnico-operativo del módulo **Ventas por Evento** (`/ventas-evento`), incluyendo su motor de reglas comerciales por agencia, la **excepción del Pebete (PBT)** para Terco Tour, validaciones de liberados/aguas, generación de remitos PDF e integración con Tienda Online, Pedido a Graciela y Stock en Modo Fazón.

---

## 1. Visión General y Flujo Operativo

El módulo es el punto central donde se cierra la operación real de cada show y agencia, micro por micro. Recibe datos tanto de carga manual (agencias mayoristas) como de la **Tienda Online** (pasajeros pagos), aplica las reglas comerciales de cada empresa y distribuye el resultado hacia facturación, remitos, producción y reportes.

```mermaid
flowchart TD
    A["1. Selección de Evento (events_master) + Agencia (event_projections)"] --> B["2. Carga de Reglas Comerciales (commercial_rules + clients)"]
    B --> C{"¿Hay pedidos pagos en Tienda Online?"}
    C -- "Sí" --> D["Pre-carga automática por micro/coordinador (applyOnlineSalesToUnits)"]
    C -- "No (Mayorista / Manual)" --> E["Carga manual por unidad / micro"]
    D & E --> F["3. Motor de Validación y Cálculo en Vivo (totals)"]
    F --> F1["Cuadre exacto: Trad + Veg + Vegan + Sin TACC == Vendidos + Liberados"]
    F --> F2["Reglas de Liberados, Agua, Sin TACC y Precios por agencia"]
    F --> F3["Excepción Panadería: Ciabatta vs Pebete (PBT)"]
    F1 & F2 & F3 --> G["4. Guardar en Supabase (saveAll)"]
    G --> H1["event_sales_headers + event_sales_units (con recipe_*_id)"]
    G --> H2["event_bus_assignments (flota y coordinadores)"]
    G --> H3["syncStockForSaleAction (Modo Fazón: solo Agua)"]
    G --> H4["events_master.commissions_cost (RV / Próxima)"]
    H1 --> I1["Remitos PDF por micro (pdf-generator.ts)"]
    H1 --> I2["Pedido Graciela (/produccion) + Corte Nocturno 23:15 hs"]
    H1 --> I3["Informes: Proyectado vs Ventas + Liquidador Comisiones RV"]
```

---

## 2. Archivos Clave y Tablas Involucradas

### Archivos del módulo
| Archivo | Responsabilidad |
| :--- | :--- |
| [`src/app/(dashboard)/ventas-evento/page.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/%28dashboard%29/ventas-evento/page.tsx) | Server Component que precarga `clients`, `commercial_rules`, `free_meal_rules`, `sandwich_catalog`, `coordinators` y `vehicles`. Acepta query params `?eventId=...&company=...`. |
| [`src/components/forms/EventSalesForm.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/forms/EventSalesForm.tsx) | Formulario operativo principal (~2.080 líneas): gestión de unidades/micros, importación desde tienda online, motor de reglas comerciales, validaciones, guardado y botón de PDF/planificador logístico. |
| [`src/lib/pdf-generator.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/pdf-generator.ts) | Genera los remitos PDF descargables por micro con rótulos diferenciados (**Pebete PBT** vs **Ciabatta**), detalle de pasajeros online y rango horario de entrega. |
| [`src/app/actions/stock.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/actions/stock.ts) | Motor delta de descuento de stock (`syncStockForSaleAction`). En **Modo Fazón** omite ingredientes de recetas y descuenta únicamente **Agua sin Gas**. |

### Tablas de Supabase
- **`event_sales_headers`**: Cabecera de la venta por `(event_master_id, company_name)`. Guarda `pax_projected`, `total_amount`, `delivery_time`, `delivery_point`, `delivery_address`, `estado_cobro` y `monto_cobrado`.
- **`event_sales_units`**: Detalle por micro/unidad (`header_id`). Guarda `unit_name`, `sold_qty`, `liberated_qty`, `traditional`, `vegetarian`, `vegana`, `sin_tacc`, `water_qty`, `special_breakdown`, `traditional_special`, `coordinator_id`, `observations` y los 4 **`recipe_*_id`** (`recipe_trad_id`, `recipe_veg_id`, `recipe_vegan_id`, `recipe_sintacc_id`).
- **`event_bus_assignments`**: Vincula `(event_id, client_id, vehicle_id, coordinator_id)` para logística y reportes.
- **`commercial_rules`**: Define por agencia los precios (`price_base`, `price_sintacc_base`, `special_sintacc_price`, `price_sintacc_threshold`, `sintacc_limit_pct`), bandera `includes_water`, y los 4 **`recipe_*_id`** que identifican el tipo de pan.

---

## 3. La Excepción del Pebete (PBT) — Terco Tour

Terco Tour (y en histórico `RioSil MDQ`) trabaja con **Pebete (PBT)** sin bebida, a diferencia del resto de las agencias que trabajan con **Ciabatta Artesanal**. Esta excepción recorre **5 capas** del sistema de forma coordinada:

1. **Origen en Base de Datos (`commercial_rules` + `recetas`):**
   - La regla comercial de **Terco Tour** apunta sus 3 columnas de recetas principales (`recipe_trad_id`, `recipe_veg_id`, `recipe_vegan_id`) a recetas cuyo nombre contiene **`PBT` / `Pebete`** (distintas a las recetas Ciabatta de RV, Rock, Próxima, ValBus y Circus).
   - La receta **Sin TACC** (`recipe_sintacc_id`) es compartida (sándwich individual certificado en pan tipo brioche libre de gluten).
2. **Carga y Visualización en `EventSalesForm.tsx`:**
   - Al seleccionar **Terco Tour**, el formulario muestra junto a cada categoría (`Tradicional`, `Vegetariana`, `Vegana`) la etiqueta de la receta asignada desde `recipeNameMap` (evitando errores de carga).
   - Al guardar (`saveAll`), persiste los 4 `recipe_*_id` de `activeRule` directamente en cada fila de `event_sales_units`.
   - Bloquea el campo de **Agua** en `0` (`Agua (No incluida)`), ya que Terco Tour y Circus Tours **nunca** llevan bebida.
3. **Remitos PDF (`src/lib/pdf-generator.ts`):**
   - Detecta `isPbt = isTerco || company.includes('pbt') || company.includes('pebete')`.
   - Cambia automáticamente todos los títulos y renglones del remito a:
     - `1. DETALLE DE VIANDAS — PEBETES (PBT)`
     - `Pebete Tradicional Jamón y Queso (PBT)`, `Pebete Vegetariano (PBT)`, `Pebete Vegano (PBT)`, `TOTAL PEBETES (PBT)`.
     - En la fila de bebidas imprime `0 (Sin agua)`.
4. **Consolidado a Graciela (`/produccion`) y Corte Nocturno (`src/lib/email.ts`):**
   - Lee `unit.recipe_trad_id` / `rule.recipe_trad_id` y verifica si el nombre de la receta contiene `pbt` o `pebete`.
   - Separa automáticamente la producción diaria en dos renglones distintos para que Graciela sepa exactamente cuántos **Panes Ciabatta** y cuántos **Panes Pebete (PBT)** preparar y embalar en bultos de 10.
5. **Previsión Semanal WhatsApp (`/dashboard`):**
   - Si en una fecha participa Terco Tour (o cualquier empresa PBT), desglosa `🥖 Tradicional (Ciabatta)` y `🥯 Pebete` tanto en el detalle diario como en el consolidado semanal de panadería.

> **Importante en Modo Fazón:** Aunque ya no operamos cocina propia ni descontamos ingredientes de recetas en stock, **no se deben borrar la tabla `recetas` ni los `recipe_*_id` de `commercial_rules`**, porque funcionan como la etiqueta técnica que separa **Pebete (PBT)** de **Ciabatta** en remitos, Consolidado de Graciela y Corte Nocturno.

---

## 4. Matriz de Reglas Comerciales por Agencia

Todas las reglas se evalúan en vivo dentro de `EventSalesForm.tsx` (`activeRule` y `totals`):

| Agencia | Modalidad | Pan | Agua | Tope de Liberadas | Regla Sin TACC | Comisión |
| :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| **Terco Tour** | Mayorista | **Pebete (PBT)** | **No incluye (0)** | Máx. **3 por coche** (siempre liberada la tripulación) | No se libera. Cupo % de tolerancia (`sintacc_limit_pct`) a precio base; excedente a `price_sintacc_threshold` | No aplica |
| **Rock en las Venas** | Mayorista | Ciabatta | **Siempre** (`Vendidos + Liberados`) | Máx. **3 por coche** | Igual a Mayorista (cupo % tolerancia) | No aplica |
| **RV Traslados** | Minorista | Ciabatta | **Vendidos** siempre + **Liberados** si ocupación ≥ 50% | <10%: **0** · ≥10%: **1/coche** · ≥30%: **3/coche** | **Nunca se libera**; se cobra siempre a `price_sintacc_base` | **\$1.000/u** vendida + **\$10.000 bono** si ocupación ≥ 70% |
| **Próxima Estación** | Minorista | Ciabatta | **Siempre** (`Vendidos + Liberados`) | <10%: **0** · ≥10%: **1/coche** · ≥30%: **3/coche** | **Nunca se libera**; se cobra a `price_sintacc_base` | **\$1.000/u** a la empresa (sin bono 70%) |
| **ValBus** | Minorista | Ciabatta | Según `commercial_rules` / escala | Solo chofer: <10%: **0** · ≥10%: **máx. 1/coche** | **Nunca se libera**; se cobra a `price_sintacc_base` | No aplica |
| **Circus Tours** | Minorista | Ciabatta | **No incluye (0)** | Según escala estándar | Según regla comercial | No aplica |

*(Las escalas 10% / 30% / 50% / 70% y el monto del bono también pueden ajustarse desde `Reglas de Precios` y se leen en `activeRule`).*

---

## 5. Validaciones de Seguridad y Controles en el Formulario

1. **Cuadre matemático obligatorio por unidad:** En cada micro debe cumplirse exactamente:
   `Tradicional + Vegetariana + Vegana + Sin TACC === Vendidos + Liberados`.
   Mientras una unidad no cuadre, el botón de guardado permanece deshabilitado.
2. **Protección de viandas Sin TACC:** Las liberadas siempre se absorben contra viandas comunes (`Trad + Veg + Vegan`). Si `liberated > commonViandas`, bloquea el guardado para evitar regalar viandas Sin TACC por error.
3. **Override Comercial (`allowCommercialOverride`):** Permite destrabar manualmente una excepción puntual de tope de liberadas cuando el admin lo autoriza explícitamente.
4. **Modo Histórico (`skipStock`):**
   - Desactivado (default): lista eventos de **hoy y futuros** en estado `pendiente`, `confirmado` o `proyectado`, y al guardar ejecuta `syncStockForSaleAction(headerId)` (en Modo Fazón descuenta solo **Agua sin Gas**).
   - Activado: lista eventos **pasados** y permite editar/cargar ventas históricas **sin mover stock**.
5. **Pedidos Especiales (`details`):** Permite cargar aclaraciones por categoría (ej. *sin tomate*, *sin queso*) que se guardan en `special_breakdown` + `traditional_special` / `vegetarian_special` / `vegana_special` y aparecen destacadas en los remitos y en el consolidado a Graciela.

---

## 6. Sincronización con Tienda Online y Otros Módulos

- **Pre-carga desde Tienda Online (`applyOnlineSalesToUnits`):** Cuando la agencia tiene pedidos `paid` en `online_orders` para el evento seleccionado, el formulario los agrupa por `bus_identifier`, matchea automáticamente el coordinador por nombre (`matchCoordinatorByBusName`) y precarga `sold`, sabores, `water` y observaciones con un clic.
- **Actualización en caliente:** Si ya existe un `event_sales_headers` para `(event_master_id, company_name)`, el formulario entra en modo edición: actualiza el header, reemplaza las `event_sales_units` y `event_bus_assignments`, y recalcula el delta neto de agua en stock (nunca duplica descuentos).
- **Propagación hacia abajo:** Cada guardado alimenta en tiempo real:
  - **Pedido Graciela (`/produccion`)** y **Corte Nocturno (`23:15 hs`)**
  - **Proyectado vs Ventas** (incluyendo vista Interanual y Market Share)
  - **Liquidador de Comisiones RV** (`/informes/rv-traslados`)
  - **Tesorería → Cuentas a Cobrar (Ventas)**
