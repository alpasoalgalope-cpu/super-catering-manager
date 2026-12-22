# Arquitectura y Funcionamiento — Módulo de Tienda Online

Documento técnico-operativo del módulo de **Venta Online de Viandas** integrado con **Supabase**, **Mercado Pago (Checkout Pro)** y **Resend** (`viandas-regreso.com.ar`).

---

## 1. Visión General y Flujo Completo

El módulo permite que cada agencia/show tenga su propio enlace público (`/tienda/[slug]`) donde los pasajeros seleccionan su combo, completan sus datos y micro/coordinador, pagan con **Mercado Pago**, reciben su comprobante por email y sus pedidos se consolidan automáticamente en el backoffice, el portal del coordinador, las ventas por evento y el corte nocturno de producción a Graciela.

```mermaid
flowchart TD
    A["1. Evento en events_master + event_projections"] --> B["2. Creación automática / manual de tienda en online_store_events"]
    B --> C["3. Link público /tienda/slug (PassengerStore.tsx)"]
    C --> D["4. Pasajero elige combos, fecha, micro y datos"]
    D --> E["5. POST /api/mercadopago/create-preference"]
    E --> F["6. Upsert en online_customers + Insert online_orders (pending_payment)"]
    F --> G["7. Redirección a Mercado Pago Checkout Pro"]
    G --> H1["8a. Webhook POST /api/mercadopago/webhook"]
    G --> H2["8b. Retorno /tienda/slug/confirmacion (fallback)"]
    H1 & H2 --> I["9. Actualiza online_orders (paid / pending_payment / cancelled / refunded)"]
    I --> J["10. Envía email transaccional vía Resend (anti-duplicado)"]
    I --> K1["11a. Panel Admin /ventas-online (OnlineSalesDashboard)"]
    I --> K2["11b. Portal Coordinador /tienda/slug/coordinador"]
    I --> K3["11c. Importación a Ventas por Evento (EventSalesForm)"]
    I --> K4["11d. Consolidado Corte Nocturno a Graciela (23:15 hs)"]
```

---

## 2. Modelo de Datos en Supabase

Definido en [`supabase/migrations/028_online_sales_module.sql`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/supabase/migrations/028_online_sales_module.sql) y políticas RLS en [`031_fix_online_store_events_rls.sql`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/supabase/migrations/031_fix_online_store_events_rls.sql).

### A. `online_customers` (Base de pasajeros / CRM)
| Campo | Tipo | Propósito |
| :--- | :--- | :--- |
| `id` | `UUID (PK)` | Identificador del pasajero |
| `email` | `TEXT (UNIQUE)` | Clave de deduplicación (upsert al comprar) |
| `full_name`, `phone`, `dni`, `city` | `TEXT` | Datos de contacto e identificación |
| `total_orders`, `total_spent` | `INT / NUMERIC` | Métricas acumuladas del pasajero |
| `first_order_at`, `last_order_at` | `TIMESTAMPTZ` | Historial de actividad |

> **Nota de integridad:** Esta tabla **no** se borra en cascada si se elimina un evento o tienda.

### B. `online_store_events` (Tiendas por evento y agencia)
| Campo | Tipo | Propósito |
| :--- | :--- | :--- |
| `id` | `UUID (PK)` | Identificador de la tienda |
| `event_master_id` | `UUID (FK → events_master)` | Evento maestro asociado (`ON DELETE CASCADE`) |
| `slug` | `TEXT (UNIQUE)` | URL pública (ej. `omar-courtz-rv-traslados-2026-12-03`) |
| `title`, `subtitle`, `description` | `TEXT` | Encabezado de la tienda |
| `is_active` | `BOOLEAN` | Habilita o pausa la recepción de pedidos |
| `sales_deadline` | `TIMESTAMPTZ` | Fecha/hora límite de compra (default: 23:00 hs Arg del día anterior) |
| `available_dates` | `DATE[]` | Fechas de viaje seleccionables |
| `combo_{trad\|veg\|sintacc\|vegan}_*` | `BOOL / NUMERIC / TEXT` | Estado, precio, nombre y descripción de cada uno de los 4 combos |
| `commercial_rule_id` | `UUID (FK → commercial_rules)` | Vinculación opcional para heredar precios y regla de bebida |

### C. `online_orders` (Pedidos de pasajeros)
| Campo | Tipo | Propósito |
| :--- | :--- | :--- |
| `id` | `UUID (PK)` | Número de orden (se envía como `external_reference` a Mercado Pago) |
| `store_event_id` | `UUID (FK → online_store_events)` | Tienda origen (`ON DELETE CASCADE`) |
| `customer_id` | `UUID (FK → online_customers)` | Pasajero comprador |
| `travel_date`, `bus_identifier` | `DATE / TEXT` | Fecha de viaje y micro/coordinador asignado |
| `qty_{tradicional\|vegetariano\|sintacc\|vegano}` | `INT` | Cantidades compradas por variedad |
| `price_{trad\|veg\|sintacc\|vegan}_unit` | `NUMERIC` | Snapshot de precios al momento de la compra |
| `total_amount` | `NUMERIC` | Importe total de la orden |
| `mp_preference_id`, `mp_payment_id`, `mp_status`, `mp_detail` | `TEXT` | Trazabilidad completa con Mercado Pago |
| `status` | `TEXT` | `pending_payment` · `paid` · `cancelled` · `refunded` |
| `synced_to_header_id`, `synced_at` | `UUID / TIMESTAMPTZ` | Vínculo con `event_sales_headers` cuando se consolida en Ventas por Evento |

> [!WARNING]
> **Riesgo de borrado en cascada:** Tanto `online_store_events → events_master` como `online_orders → online_store_events` tienen `ON DELETE CASCADE`. Borrar un evento en Gestión de Eventos elimina su tienda y sus órdenes en Supabase (aunque los pagos siguen en Mercado Pago y los pasajeros en `online_customers`).

---

## 3. Rutas y Componentes del Módulo

### A. Cara Pública (Pasajeros y Coordinadores)
| Ruta | Archivo | Función |
| :--- | :--- | :--- |
| `/tienda/[slug]` | [`src/app/tienda/[slug]/page.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/tienda/%5Bslug%5D/page.tsx) + [`PassengerStore.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/tienda/PassengerStore.tsx) | Tienda del pasajero. Si el slug no existe todavía pero coincide con `show-empresa-YYYY-MM-DD`, **auto-crea** la tienda heredando `commercial_rules` y deadline por defecto. |
| `/tienda/[slug]/confirmacion` | [`src/app/tienda/[slug]/confirmacion/page.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/tienda/%5Bslug%5D/confirmacion/page.tsx) | Pantalla post-pago (`approved`, `pending`, `failure`). Actúa como **fallback del webhook** si el pasajero vuelve aprobado, dispara el email anti-duplicado y muestra aviso anti-doble-cobro en pagos pendientes. |
| `/tienda/[slug]/coordinador` | [`src/app/tienda/[slug]/coordinador/page.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/tienda/%5Bslug%5D/coordinador/page.tsx) + [`CoordinatorPortal.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/tienda/CoordinatorPortal.tsx) | Portal público para que cada coordinador consulte en vivo el listado de pasajeros pagos de su micro, total de combos y descarga/checklist de entrega. |

### B. Endpoints API (Mercado Pago)
| Endpoint | Archivo | Función |
| :--- | :--- | :--- |
| `POST /api/mercadopago/create-preference` | [`create-preference/route.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/api/mercadopago/create-preference/route.ts) | Valida y crea/actualiza el cliente en `online_customers`, inserta la orden `pending_payment` en `online_orders` en el servidor, construye la preferencia de **Mercado Pago Checkout Pro** con `external_reference = orderId`, `back_urls` dinámicos y `notification_url` al webhook. |
| `POST /api/mercadopago/webhook` | [`webhook/route.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/api/mercadopago/webhook/route.ts) | Recibe notificaciones `payment` de MP, consulta el pago real en la API de MP (`paymentClient.get`), mapea el estado (`approved → paid`, `rejected/cancelled → cancelled`, `refunded → refunded`, resto → `pending_payment`), actualiza `online_orders` y dispara el email vía Resend. Siempre responde `200 OK` para evitar reintentos infinitos. |

### C. Backoffice de Administración
| Ruta / Archivo | Función |
| :--- | :--- |
| [`/ventas-online`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/%28dashboard%29/ventas-online/page.tsx) + [`OnlineSalesDashboard.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/online-sales/OnlineSalesDashboard.tsx) | Panel central con 3 solapas: **Pedidos** (filtros por fecha/evento/empresa/coordinador/estado, aprobación manual, cancelación individual o masiva de pendientes, mover pedidos de micro individual o en lote, reenvío de email, exportación Excel), **Tiendas** (activar/pausar, copiar link pasajero y link coordinador, sincronizar tiendas automáticamente para eventos confirmados, editar precios/textos/deadline) y **Clientes** (base de pasajeros). |
| [`StoreConfigModal.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/online-sales/StoreConfigModal.tsx) y [`StoreEditModal.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/online-sales/StoreEditModal.tsx) | Alta y edición de tiendas: habilitación de combos, precios, descripciones, fecha límite de venta y sincronización de precios a tiendas futuras. |
| [`src/app/actions/online-sales.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/actions/online-sales.ts) | Todas las Server Actions del módulo: CRUD de tiendas, `autoSyncStoresForConfirmedEventsAction`, `syncClientPricesToFutureStoresAction`, gestión de pedidos (`cancel`, `manuallyApprove`, `moveBus`, `bulkMoveBus`, `resendOrderEmail`) y disparo del corte de producción. |

---

## 4. Personalización Multi-Tenant (Por Agencia)

La tienda adapta automáticamente textos, bebidas e imágenes según la agencia detectada por slug/título (respetando aislamiento por tenant):

- **RV Traslados:** Incluye **Agua mineral sin gas 500ml** en los combos. El combo **Sin TACC** usa fotos específicas ([`sintacc_packaged.jpg`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/public/images/sintacc_packaged.jpg) sellado en origen + [`sintacc_plate.jpg`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/public/images/sintacc_plate.jpg) en plato), pan tipo brioche libre de gluten y aclaración de formato individual certificado (0% contaminación cruzada).
- **Circus Tours:** **Sin bebida** (solo sándwich). Mismo tratamiento visual y copy específico para **Sándwich Sin TACC** aclarando explícitamente que no incluye bebida.
- **Terco Tour, Próxima Estación, Rock en las Venas, ValBus:** Heredan precios base, precio Sin TACC y regla `includes_water` directamente desde `commercial_rules`.

---

## 5. Correos Transaccionales (Resend)

Centralizados en [`src/lib/email.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts):
- **Proveedor:** API oficial de **Resend** (`RESEND_API_KEY`).
- **Remitente:** `Viandas Regreso <ventas@viandas-regreso.com.ar>` (`EMAIL_FROM`, dominio verificado con SPF/DKIM/DMARC en Netlify DNS).
- **Respuestas (`replyTo`):** `alpaso.algalope@gmail.com`.
- **Anti-duplicados:** Tanto el webhook como `/confirmacion` llaman a `sendOrderConfirmationEmail(orderId)` / `sendOrderPendingEmail(orderId)` con control interno para evitar enviar el mismo comprobante dos veces.

---

## 6. Integración con el Resto del Sistema

1. **Ventas por Evento ([`EventSalesForm.tsx`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/components/forms/EventSalesForm.tsx)):** Al abrir un evento y agencia, levanta automáticamente las órdenes `paid` agrupadas por micro/coordinador para pre-cargar cantidades vendidas, liberados y agua, y luego alimentar el **Liquidador de Comisiones** y **Proyectado vs Ventas**.
2. **Corte Nocturno a Graciela (23:15 hs Arg):** [`sendConsolidatedProductionCutEmail`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts) suma en tiempo real las órdenes `paid` de `online_orders` junto con ventas mayoristas y proyecciones para despachar el consolidado diario.
3. **Stock de Bebidas (Modo Fazón):** Cuando la venta consolidada se guarda en `EventSalesForm`, [`syncStockForSaleAction`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/app/actions/stock.ts) descuenta únicamente las unidades de **Agua sin Gas** sin explotar ingredientes de cocina.

---

## 7. Variables de Entorno Requeridas

| Variable | Uso |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Conexión pública y de servidor a Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` *(recomendada en Netlify)* | Escritura confiable desde el webhook sin sesión de usuario |
| `MP_ACCESS_TOKEN` / `MP_PUBLIC_KEY` | Creación de preferencias y consulta de pagos en Mercado Pago |
| `RESEND_API_KEY` / `EMAIL_FROM` / `EMAIL_REPLY_TO` | Envío de comprobantes transaccionales |
