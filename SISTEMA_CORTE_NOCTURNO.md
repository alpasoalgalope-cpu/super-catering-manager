# Guía del Sistema de Corte Nocturno de Producción

## 8. Arquitectura y Funcionamiento del Sistema de Corte Nocturno de Producción

Este documento detalla de punta a punta la ingeniería y el flujo operativo del sistema automático que despacha diariamente la **Orden de Producción — Primer Corte** para la cocina y la panadería (Graciela).

```mermaid
flowchart TD
    A["⏱️ Netlify Cron (02:15 UTC = 23:15 Argentina)"] --> B["🌐 POST /api/cron/daily-production-cut"]
    B --> C["📅 sendDailyProductionCutSchedule()"]
    C --> D["🕒 Calcular fecha de servicio: MAÑANA (America/Argentina/Buenos_Aires)"]
    D --> E{"🔒 ¿Existe candado anti-duplicados en settings? < 60 min"}
    E -- "Sí (y no es ?force=true)" --> F["⏭️ Omitir (Evita spam a la cuadra)"]
    E -- "No (o ?force=true)" --> G["🔍 Consultar events_master para la fecha"]
    G --> H{"¿Hay eventos cargados?"}
    
    H -- "NO (0 eventos)" --> I["📄 generateNoOrderProductionHtml()"]
    I --> J["✉️ Enviar 'SIN PEDIDO' (0 unidades)"]
    
    H -- "SÍ (1 o más eventos)" --> K["📊 Consolidar Datos Multi-Fuente"]
    K --> L1["🛒 Tienda Online (Pasajeros Pagados)"]
    K --> L2["📋 Ventas Mayoristas (Planillas por Evento)"]
    K --> L3["📈 Proyecciones Pendientes x Factor Conversión"]
    K --> L4["🥖 Discriminación Pan: Ciabatta vs. Pebete PBT"]
    
    L1 & L2 & L3 & L4 --> M["📦 Agrupar Bultos x 10 y Packs de Agua"]
    M --> N["📄 generateFirstCutProductionHtml()"]
    N --> O["✉️ Enviar 'ORDEN DE PRODUCCIÓN CONSOLIDADA'"]
    
    J & O --> P["🎯 Enrutamiento de Destinatarios"]
    P --> Q1["TO: graciel.ch@gmail.com (Graciela - Cocina/Panadería)"]
    P --> Q2["CC: fschottenfeld@gmail.com (Fernando - Auditoría)"]
    P --> Q3["FROM: ventas@viandas-regreso.com.ar (Resend API)"]
    
    Q1 & Q2 & Q3 --> R["💾 Guardar lock en settings: daily_cut_lock_YYYY-MM-DD"]
```

### A. Horarios y Disparador Programado (Cron)

* **Ubicación del Cron**: [`netlify/functions/daily-production-cut.mts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/netlify/functions/daily-production-cut.mts)
* **Horario de disparo**:
  - Expresión Cron: `15 2 * * *` (02:15 UTC).
  - Equivalencia horaria: **23:15 hs de Argentina** (`America/Argentina/Buenos_Aires` = UTC-3).
* **Mecanismo de llamada**:
  - La Scheduled Function de Netlify realiza un `fetch` autenticado contra:
    ```http
    POST https://alpasoalgalope.netlify.app/api/cron/daily-production-cut
    Headers: { "x-vercel-cron": "1" }
    ```
  - Cuenta con `AbortController` con timeout de 15 segundos para garantizar que la función termine limpiamente en Netlify.

---

### B. Determinación Automática de la Fecha Objetivo

En [`src/lib/email.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts), si no se suministra un parámetro `targetDate`, el motor calcula automáticamente la fecha de **mañana** utilizando la zona horaria local de Argentina:
```typescript
const now = new Date()
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
})
const todayInArg = formatter.format(now) // Ej: "2026-10-04"
const [y, m, d] = todayInArg.split("-").map(Number)
const tomorrowArg = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0))
serviceDateStr = formatter.format(tomorrowArg) // Ej: "2026-10-05"
```
*Esto asegura que al ejecutarse a las 23:15 hs del día X, el corte se confecciona siempre para el día de servicio X+1.*

---

### C. Candado de Seguridad Anti-Duplicados

Para evitar re-envíos involuntarios si el cron se dispara dos veces o si alguien toca un botón por error:
* Antes de procesar, consulta la tabla `settings` buscando la clave:
  `daily_cut_lock_${serviceDateStr}` (ej: `daily_cut_lock_2026-10-04`).
* Si el candado fue actualizado hace **menos de 60 minutos**, el sistema omite el envío (`skipped: true`).
* Si se requiere forzar el envío por alguna urgencia o rectificación, se envía el parámetro `force=true`, el cual saltea deliberadamente esta restricción.
* Al despachar el correo con éxito vía Resend, se hace un `upsert` inmediato de esta clave con la fecha/hora ISO actual.

---

### D. Algoritmo de Cálculo y Consolidación Multi-Fuente

El sistema consolida **todos los eventos que coincidan con la fecha de servicio** en un único reporte integral para no abrumar a la cuadra con múltiples correos sueltos:

1. **Ventas Mayoristas Confirmadas ([`event_sales_headers`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L1820))**:
   - Agrupa unidades cargadas en planillas de empresas (ej: Terco Tour, RV Traslados, Rock en las Venas).
   - Extrae cantidades de Tradicional, Vegetariana, Sin TACC, Vegana y Aguas.
   - Registra a cada empresa en un conjunto de `confirmedCompanies` para **no duplicar sus viandas con las proyecciones estimadas**.

2. **Tienda Online de Pasajeros ([`online_store_events`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L1787) + [`online_orders`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L1796))**:
   - Busca tiendas activas ligadas a los eventos del día.
   - Suma pedidos individuales de pasajeros con estado `'paid'` acreditados por Mercado Pago.
   - Discrimina sándwiches tradicionales, veggies, veganos y sin TACC.

3. **Proyecciones de Empresas Pendientes ([`event_projections`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L1900))**:
   - Toma las empresas que aún no confirmaron planilla ni operan por tienda exclusiva.
   - Aplica el `conversion_factor` de la tabla `clients` (Mayorista = 100%, Minoristas = factor declarado, ej: 1.05 o 0.90).
   - Aplica el desglose estándar histórico:
     $$\text{Tradicional} = 90\% \quad | \quad \text{Vegetariano} = 8\% \quad | \quad \text{Sin TACC} = 2\%$$
   - Aplica la regla de bebida de `commercial_rules` (`includes_water`).

4. **Discriminación de Panadería (Ciabatta vs. Pebete PBT)**:
   - Cruza cada empresa con su receta asignada en `commercial_rules`:
     - Recetas que contengan `"pbt"` o `"pebete"` $\to$ rotulan como **Pebete Jamón y Queso (PBT)** o **Pebete Veggie (PBT)**.
     - Resto $\to$ rotula como **Pan Ciabatta Artesanal**.

---

### E. Empaque, Bultos y Especificaciones de Producción

El reporte HTML generado ([`generateFirstCutProductionHtml`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L739)) traduce unidades sueltas a la unidad de trabajo de la cuadra:
* **Bultos de 10 unidades**:
  - `Math.floor(qty / 10)` bultos cerrados de 10 unidades.
  - Sobrante fraccionario rotulado aparte (ej: `109 un.` $\to$ `10 bultos cerrados de 10 un. + 1 bulto de 9 un. rotulados "Tradicional"`).
* **Sin TACC Certificado**:
  - Se destaca en color ámbar/dorado con aviso explícito: *Pan individual sellado en origen por panadería certificada (garantía de 0% contaminación cruzada)*.
* **Aguas 500ml**:
  - Calcula packs termocontraíbles estándar: `Math.ceil(aguas / 12)` packs de 12 u.

---

### F. Enrutamiento Oficial de Destinatarios

Configurado de forma centralizada en [`src/lib/email.ts`](file:///c:/Users/fersc/.gemini/antigravity/scratch/super-catering-manager/src/lib/email.ts#L1580):

| Rol | Dirección de Correo | Propósito Operativo |
| :--- | :--- | :--- |
| **Destinatario Principal (`to`)** | `graciel.ch@gmail.com` | Graciela (Encargada de Cuadra, Cocina y Panadería). |
| **Copia de Auditoría (`cc`)** | `fschottenfeld@gmail.com` | Fernando (Control de gestión, supervisión y respaldo). |
| **Remitente Autenticado (`from`)** | `Viandas Regreso <ventas@viandas-regreso.com.ar>` | Dominio propio verificado con SPF/DKIM/DMARC en Resend. |
| **Respuesta (`replyTo`)** | `alpaso.algalope@gmail.com` | Casilla operativa habitual para consultas directas. |

> [!NOTE]
> Si el sistema detecta que el destinatario principal (`targetEmail`) es la misma casilla de Fernando (por ejemplo, al disparar un test manual personal desde el panel), **anula automáticamente el CC** para evitar envíos redundantes a la misma casilla.

---

### G. Casos Operativos de Despacho Nocturno

#### Caso 1: Hay 1 o más eventos en la fecha de servicio
* **Asunto**: `ORDEN DE PRODUCCIÓN CONSOLIDADA — PRIMER CORTE — [DÍA Y FECHA]`
* **Contenido**:
  - Bloque técnico con Shows del día y Sedes.
  - Tabla de producción consolidada (Tradicional Ciabatta/PBT, Vegetariano Ciabatta/PBT, Sin TACC sellado, Vegano, Aguas 500ml).
  - Desglose por origen (Ventas confirmadas vs. Proyecciones pendientes).
  - Resumen de bultos totales.

#### Caso 2: No hay eventos programados en la fecha de servicio
* **Asunto**: `ORDEN DE PRODUCCIÓN CONSOLIDADA — PRIMER CORTE — SIN PEDIDO — [DÍA Y FECHA]`
* **Contenido**:
  - Banner informativo con ícono de portapapeles.
  - Mensaje formal: *"Para el día de servicio [FECHA] no se registran eventos ni pedidos de producción de sándwiches"*.
  - Indicador destacado: **`Producción Requerida: 0 unidades`**.
  - *Esto le brinda a Graciela la certeza de que no debe encender hornos ni preparar mercadería para esa jornada.*

---

### H. Comandos de Activación Manual y Monitoreo

Si se necesita consultar, simular o reenviar un corte fuera del cron nocturno:

1. **Vía Navegador o cURL (Endpoint API)**:
   ```bash
   # Simulación sin enviar correo (dryRun):
   GET https://alpasoalgalope.netlify.app/api/cron/daily-production-cut?dryRun=true&date=2026-10-06

   # Reenvío forzado saltando el candado de 60 min:
   POST https://alpasoalgalope.netlify.app/api/cron/daily-production-cut?force=true&date=2026-10-06
   ```

2. **Vía Server Action en el Código**:
   ```typescript
   import { sendDailyProductionCutAction } from "@/app/actions/online-sales"

   // Dispara el corte para una fecha puntual con aviso a Graciela y copia a Fernando:
   await sendDailyProductionCutAction({
     targetDate: "2026-10-06",
     force: true
   })
   ```

---

### I. Panel de Control y Auditoría en el Dashboard (`ProductionCutCard`)

Para blindar el sistema y eliminar incertidumbres operativas, se integró el componente interactivo `ProductionCutCard.tsx` en el encabezado de `src/app/(dashboard)/dashboard/page.tsx`:

1. **Estado en Tiempo Real del Corte de Mañana**:
   - Target calculado estrictamente en zona horaria `America/Argentina/Buenos_Aires`.
   - Badges dinámicos:
     - 🟢 **`Enviado OK`**: Muestra hora exacta de envío, destinatario principal (`graciel.ch@gmail.com`), ID de Resend y viandas totales.
     - 🟡 **`Pendiente de ejecución`**: Indica la hora programada (23:15 hs) y la hora actual argentina.
     - 🔴 **`Fallido / No ejecutado`**: Se activa si pasaron las 23:15 hs sin confirmación de envío o si Resend reportó un error.
2. **Desglose Preliminar a la Vista**:
   - Muestra de antemano lo que se va a despachar: Total Viandas, Ciabattas, Pebetes (PBT), Vegetarianos, Sin TACC y Aguas 500ml.
3. **Acción Manual de Forzado (`⚡ Disparar Corte Ahora`)**:
   - Permite forzar el envío inmediato en cualquier momento del día o reintentar un envío fallido.
   - Cuenta con confirmación de seguridad y retroalimentación interactiva con actualización automática de la tarjeta.
4. **Auditoría Dual Resiliente**:
   - Registra cada intento en la tabla Supabase `production_cut_logs` (`supabase/migrations/035_production_cut_logs.sql`).
   - Posee un mecanismo de respaldo automático en `settings` (`key: production_cut_status_{fecha}`) para garantizar 0% caídas incluso antes de correr la migración.


