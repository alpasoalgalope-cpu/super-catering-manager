"use server"

import { createClient } from "@/lib/supabase/server"
import { OnlineStoreEvent, OnlineOrder, OnlineCustomer, OnlineOrdersSummary } from "@/types/online-sales"
import {
  saveStoreEventProductsAction,
  seedDefaultStoreEventProducts,
  StoreProductConfigInput,
} from "@/app/actions/store-catalog"

// ============================================================
// STORE EVENTS
// ============================================================

function getDefaultSalesDeadline(eventDate: string): string {
  try {
    const [y, m, d] = eventDate.split("-").map(Number)
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
    dt.setUTCDate(dt.getUTCDate() - 1)
    const pad = (n: number) => (n < 10 ? "0" + n : n)
    const prevDateStr = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
    return new Date(`${prevDateStr}T23:00:00-03:00`).toISOString()
  } catch {
    return ""
  }
}

export async function createStoreEventAction(data: {
  event_master_id: string
  slug: string
  title: string
  subtitle?: string
  description?: string
  banner_image_url?: string
  available_dates: string[]
  sales_deadline?: string
  combo_trad_enabled?: boolean
  combo_trad_price: number
  combo_trad_name?: string
  combo_trad_desc?: string
  combo_veg_enabled?: boolean
  combo_veg_price: number
  combo_veg_name?: string
  combo_veg_desc?: string
  combo_sintacc_enabled?: boolean
  combo_sintacc_price: number
  combo_sintacc_name?: string
  combo_sintacc_desc?: string
  combo_vegan_enabled?: boolean
  combo_vegan_price?: number
  combo_vegan_name?: string
  combo_vegan_desc?: string
  commercial_rule_id?: string
  store_products?: StoreProductConfigInput[]
}) {
  const supabase = await createClient()
  const { store_products, ...storePayload } = data
  const deadline = storePayload.sales_deadline || (storePayload.available_dates?.[0] ? getDefaultSalesDeadline(storePayload.available_dates[0]) : null)
  
  // Check if store already exists with this slug
  const { data: existing } = await supabase
    .from("online_store_events")
    .select("*")
    .eq("slug", storePayload.slug)
    .maybeSingle()

  if (existing) {
    const { data: updated, error: uErr } = await supabase
      .from("online_store_events")
      .update({
        ...storePayload,
        sales_deadline: deadline || null,
        is_active: true,
        updated_at: new Date().toISOString()
      })
      .eq("id", existing.id)
      .select()
      .single()

    if (uErr) return { success: false, error: uErr.message }
    if (store_products && store_products.length > 0) {
      await saveStoreEventProductsAction(updated.id, store_products)
    } else {
      await seedDefaultStoreEventProducts(updated.id, storePayload)
    }
    return { success: true, data: updated }
  }

  const { data: newStore, error } = await supabase
    .from("online_store_events")
    .insert([{
      ...storePayload,
      sales_deadline: deadline || null,
      is_active: true
    }])
    .select()
    .single()
  
  if (error) return { success: false, error: error.message }
  if (store_products && store_products.length > 0) {
    await saveStoreEventProductsAction(newStore.id, store_products)
  } else {
    await seedDefaultStoreEventProducts(newStore.id, storePayload)
  }
  return { success: true, data: newStore }
}

export async function updateStoreEventAction(
  storeId: string,
  data: Partial<OnlineStoreEvent> & { store_products?: StoreProductConfigInput[] }
) {
  const supabase = await createClient()
  
  const { id, created_at, updated_at, events_master, store_products, ...updateData } = data as any
  
  const { data: updated, error } = await supabase
    .from("online_store_events")
    .update({ ...updateData, updated_at: new Date().toISOString() })
    .eq("id", storeId)
    .select("*, events_master(id, event_date, show_name, status, venues(name))")
    .single()
  
  if (error) return { success: false, error: error.message }
  if (store_products && store_products.length > 0) {
    const prodRes = await saveStoreEventProductsAction(storeId, store_products)
    if (!prodRes.success) return { success: false, error: prodRes.error }
    // Re-fetch updated store after legacy sync
    const { data: refreshed } = await supabase
      .from("online_store_events")
      .select("*, events_master(id, event_date, show_name, status, venues(name))")
      .eq("id", storeId)
      .single()
    return { success: true, data: refreshed || updated }
  }
  return { success: true, data: updated }
}

export async function toggleStoreActiveAction(storeId: string, isActive: boolean) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from("online_store_events")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", storeId)
  
  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function getStoreBySlugAction(slug: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from("online_store_events")
    .select("*, events_master(id, event_date, show_name, status, venues(name))")
    .eq("slug", slug)
    .eq("is_active", true)
    .single()
  
  if (error) return { success: false, error: error.message }
  return { success: true, data }
}

export async function getStoreEventsAction() {
  const supabase = await createClient()
  
  // Auto-create stores for any confirmed events that don't have one yet
  await autoSyncStoresForConfirmedEventsAction()

  const { data, error } = await supabase
    .from("online_store_events")
    .select("*, events_master(id, event_date, show_name, status, venues(name))")
    .order("created_at", { ascending: false })
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: data || [] }
}

function slugify(text: string) {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
}

function cleanNormalizedString(str: string) {
  return (str || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function getStoreCompany(title: string = '', slug: string = ''): string {
  const parts = title.split(/[—–-]/).map((x: string) => x.trim())
  if (parts.length > 1) {
    return parts[parts.length - 1]
  }
  return slug
}

export async function autoSyncStoresForConfirmedEventsAction() {
  const supabase = await createClient()
  const today = new Date().toISOString().split('T')[0]

  // 1. Fetch confirmed events from today onwards with projections and venue
  const { data: events, error: evErr } = await supabase
    .from("events_master")
    .select("id, event_date, show_name, status, venues(name), event_projections(company_name)")
    .ilike("status", "confirmado")
    .gte("event_date", today)

  if (evErr || !events) return { success: false, error: evErr?.message }

  // 2. Fetch existing stores and orders for deduplication safety
  const [{ data: existingStores }, { data: allOrders }] = await Promise.all([
    supabase
      .from("online_store_events")
      .select("id, event_master_id, slug, title, is_active, available_dates, created_at"),
    supabase
      .from("online_orders")
      .select("id, store_event_id")
  ])

  // 3. Fetch commercial rules and clients for price and sale_type lookups
  const [{ data: rules }, { data: clients }] = await Promise.all([
    supabase.from("commercial_rules").select("*"),
    supabase.from("clients").select("id, name, sale_type")
  ])

  const existingSlugs = new Set((existingStores || []).map(s => s.slug))

  let createdCount = 0

  for (const event of events) {
    const venueName = (event as any).venues?.name || ""
    const showName = event.show_name || "Evento"
    const eventDate = event.event_date
    const projections = (event as any).event_projections || []

    const getPricesForCompany = (compName?: string) => {
      const rule = (rules || []).find(r => 
        r.company_name && compName && r.company_name.toLowerCase().trim() === compName.toLowerCase().trim()
      )
      const isCircus = Boolean(compName?.toLowerCase().includes('circus') || rule?.company_name?.toLowerCase().includes('circus'))
      const isTerco = Boolean(compName?.toLowerCase().includes('terco') || rule?.company_name?.toLowerCase().includes('terco'))
      const isRock = Boolean(compName?.toLowerCase().includes('rock') || rule?.company_name?.toLowerCase().includes('rock'))
      const isProxima = Boolean(compName?.toLowerCase().includes('proxima') || compName?.toLowerCase().includes('próxima') || rule?.company_name?.toLowerCase().includes('proxima') || rule?.company_name?.toLowerCase().includes('próxima'))

      const basePrice = Number(rule?.price_base) || (isCircus ? 10000 : isRock ? 8500 : isTerco ? 7000 : 12000)
      const sintaccPrice = Number(rule?.price_sintacc_base) || (isCircus ? 14000 : isRock ? 9000 : isTerco ? 9000 : 15000)
      const includesWater = isCircus || isTerco ? false : (isRock || isProxima ? true : (rule?.includes_water ?? true))

      return {
        trad: basePrice,
        veg: basePrice,
        vegan: basePrice,
        sintacc: sintaccPrice,
        ruleId: rule?.id || null,
        includesWater
      }
    }

    if (projections.length > 0) {
      for (const proj of projections) {
        const company = proj.company_name || ""
        if (!company) continue

        // Check if company has sale_type = 'mayorista' -> Skip online store creation!
        const client = (clients || []).find(c => 
          c.name && c.name.toLowerCase().trim() === company.toLowerCase().trim()
        )
        if (client?.sale_type?.toLowerCase() === 'mayorista') {
          continue
        }

        const rawSlug = `${slugify(showName)}-${slugify(company)}-${eventDate}`
        const cleanComp = cleanNormalizedString(company)

        // Find existing store(s) for this event & company
        const matchingStores = (existingStores || []).filter(s => 
          s.event_master_id === event.id && 
          cleanNormalizedString(getStoreCompany(s.title, s.slug)) === cleanComp
        )

        if (matchingStores.length > 0) {
          // If duplicates exist, clean up duplicates with 0 orders
          if (matchingStores.length > 1) {
            // Keep the one that has orders, or the one with matching slug, or the newest
            const storeToKeep = matchingStores.find(s => (allOrders || []).some(o => o.store_event_id === s.id)) ||
                                matchingStores.find(s => s.slug === rawSlug) ||
                                matchingStores[matchingStores.length - 1]

            for (const s of matchingStores) {
              if (s.id !== storeToKeep.id) {
                const hasOrders = (allOrders || []).some(o => o.store_event_id === s.id)
                if (!hasOrders) {
                  await supabase.from("online_store_events").delete().eq("id", s.id)
                }
              }
            }

            // Update the kept store
            await supabase
              .from("online_store_events")
              .update({
                slug: rawSlug,
                title: `${showName} - ${company}`,
                available_dates: [eventDate],
                updated_at: new Date().toISOString()
              })
              .eq("id", storeToKeep.id)
          } else {
            const singleStore = matchingStores[0]
            // Update in-place if date/slug changed
            if (singleStore.slug !== rawSlug || JSON.stringify(singleStore.available_dates) !== JSON.stringify([eventDate])) {
              await supabase
                .from("online_store_events")
                .update({
                  slug: rawSlug,
                  title: `${showName} - ${company}`,
                  available_dates: [eventDate],
                  updated_at: new Date().toISOString()
                })
                .eq("id", singleStore.id)
            }
          }
          continue
        }

        if (existingSlugs.has(rawSlug)) continue

        const prices = getPricesForCompany(company)

        const compClean = (company || '').toLowerCase()
        const isExcluded = compClean.includes('terco') || compClean.includes('proxima') || compClean.includes('rock') || compClean.includes('valbus')
        const isRV = !isExcluded && (compClean.includes('rvtraslados') || compClean.includes('rv traslados') || compClean === 'rv' || compClean.startsWith('rv'))
        const isCircus = !isExcluded && !isRV && compClean.includes('circus')

        const isWater = prices.includesWater
        const deadline = getDefaultSalesDeadline(eventDate)
        const storeData = {
          event_master_id: event.id,
          slug: rawSlug,
          title: `${showName} - ${company}`,
          subtitle: venueName ? `Venue: ${venueName}` : "Cena de Regreso",
          description: isWater
            ? `Viandas oficiales para el regreso del show ${showName}. Reservá tu combo directamente con tarjeta o dinero en cuenta.`
            : `Viandas oficiales para el regreso del show ${showName}. Reservá tu sándwich directamente con tarjeta o dinero en cuenta.`,
          is_active: true,
          sales_deadline: deadline || null,
          available_dates: [eventDate],
          combo_trad_enabled: true,
          combo_trad_price: prices.trad,
          combo_trad_name: isWater ? "Combo Tradicional + Agua sin Gas" : "Sándwich Tradicional",
          combo_trad_desc: isRV
            ? "Ciabatta artesanal con jamón cocido, queso, mix de verdes frescos y tomate + Agua mineral 500ml."
            : (isWater
              ? "Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día + Agua Mineral."
              : "Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día."),
          combo_veg_enabled: true,
          combo_veg_price: prices.veg,
          combo_veg_name: isWater ? "Combo Vegetariano + Agua sin Gas" : "Sándwich Vegetariano",
          combo_veg_desc: isRV
            ? "Ciabatta artesanal con huevo, queso, mix de verdes y tomate fresco + Agua mineral 500ml."
            : (isWater
              ? "Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate + Agua Mineral."
              : "Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate."),
          combo_sintacc_enabled: true,
          combo_sintacc_price: prices.sintacc,
          combo_sintacc_name: isRV
            ? "Combo Sin TACC (Apto Celíacos) + Agua sin Gas"
            : (isCircus
              ? "Sándwich Sin TACC (Apto Celíacos)"
              : (isWater ? "Combo Sin TACC + Agua sin Gas" : "Sándwich Sin TACC")),
          combo_sintacc_desc: isRV
            ? "Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten + Agua mineral 500ml. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada)."
            : (isCircus
              ? "Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada). No incluye bebida."
              : (isWater
                ? "Árabe de Jamón y Queso envasado al vacío (Apto Celíacos) + Agua Mineral."
                : "Árabe de Jamón y Queso envasado al vacío (Apto Celíacos).")),
          combo_vegan_enabled: true,
          combo_vegan_price: prices.vegan,
          combo_vegan_name: isWater ? "Combo Vegano + Agua sin Gas" : "Sándwich Vegano",
          combo_vegan_desc: isWater
            ? "Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada + Agua Mineral."
            : "Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada.",
          commercial_rule_id: prices.ruleId
        }

        const { data: insertedStore, error: insErr } = await supabase
          .from("online_store_events")
          .insert([storeData])
          .select("id")
          .single()
        if (!insErr && insertedStore) {
          await seedDefaultStoreEventProducts(insertedStore.id, storeData)
          existingSlugs.add(rawSlug)
          createdCount++
        }
      }
    } else {
      const rawSlug = `${slugify(showName)}-${eventDate}`
      if (!existingSlugs.has(rawSlug)) {
        const prices = getPricesForCompany()
        const isWater = prices.includesWater
        const deadline = getDefaultSalesDeadline(eventDate)

        const storeData = {
          event_master_id: event.id,
          slug: rawSlug,
          title: showName,
          subtitle: venueName ? `Venue: ${venueName}` : "Cena de Regreso",
          description: isWater
            ? `Viandas oficiales para el regreso del show ${showName}. Reservá tu combo directamente con tarjeta o dinero en cuenta.`
            : `Viandas oficiales para el regreso del show ${showName}. Reservá tu sándwich directamente con tarjeta o dinero en cuenta.`,
          is_active: true,
          sales_deadline: deadline || null,
          available_dates: [eventDate],
          combo_trad_enabled: true,
          combo_trad_price: prices.trad,
          combo_trad_name: isWater ? "Combo Tradicional + Agua sin Gas" : "Sándwich Tradicional",
          combo_trad_desc: isWater
            ? "Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día + Agua Mineral."
            : "Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día.",
          combo_veg_enabled: true,
          combo_veg_price: prices.veg,
          combo_veg_name: isWater ? "Combo Vegetariano + Agua sin Gas" : "Sándwich Vegetariano",
          combo_veg_desc: isWater
            ? "Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate + Agua Mineral."
            : "Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate.",
          combo_sintacc_enabled: true,
          combo_sintacc_price: prices.sintacc,
          combo_sintacc_name: isWater ? "Combo Sin TACC + Agua sin Gas" : "Sándwich Sin TACC",
          combo_sintacc_desc: isWater
            ? "Árabe de Jamón y Queso envasado al vacío (Apto Celíacos) + Agua Mineral."
            : "Árabe de Jamón y Queso envasado al vacío (Apto Celíacos).",
          combo_vegan_enabled: true,
          combo_vegan_price: prices.vegan,
          combo_vegan_name: isWater ? "Combo Vegano + Agua sin Gas" : "Sándwich Vegano",
          combo_vegan_desc: isWater
            ? "Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada + Agua Mineral."
            : "Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada.",
          commercial_rule_id: prices.ruleId
        }

        const { data: insertedStore, error: insErr } = await supabase
          .from("online_store_events")
          .insert([storeData])
          .select("id")
          .single()
        if (!insErr && insertedStore) {
          await seedDefaultStoreEventProducts(insertedStore.id, storeData)
          existingSlugs.add(rawSlug)
          createdCount++
        }
      }
    }
  }

  return { success: true, createdCount }
}

export async function deleteStoreEventAction(storeId: string) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from("online_store_events")
    .delete()
    .eq("id", storeId)
  
  if (error) return { success: false, error: error.message }
  return { success: true }
}

// ============================================================
// CUSTOMERS
// ============================================================

export async function upsertCustomerAction(data: {
  email: string
  full_name: string
  phone?: string
}) {
  const supabase = await createClient()
  
  // Try to find existing customer by email
  const { data: existing } = await supabase
    .from("online_customers")
    .select("*")
    .eq("email", data.email.toLowerCase().trim())
    .single()
  
  if (existing) {
    // Update name/phone if provided
    const { error } = await supabase
      .from("online_customers")
      .update({
        full_name: data.full_name,
        phone: data.phone || existing.phone,
        updated_at: new Date().toISOString()
      })
      .eq("id", existing.id)
    
    if (error) return { success: false, error: error.message }
    return { success: true, data: { ...existing, full_name: data.full_name, phone: data.phone || existing.phone } }
  }
  
  // Create new customer
  const { data: newCustomer, error } = await supabase
    .from("online_customers")
    .insert([{
      email: data.email.toLowerCase().trim(),
      full_name: data.full_name,
      phone: data.phone || null
    }])
    .select()
    .single()
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: newCustomer }
}

// ============================================================
// ORDERS
// ============================================================

export async function createOrderAction(data: {
  store_event_id: string
  customer_id: string
  travel_date: string
  bus_identifier?: string
  qty_tradicional: number
  qty_vegetariano: number
  qty_sintacc: number
  qty_vegano: number
  price_trad_unit: number
  price_veg_unit: number
  price_sintacc_unit: number
  price_vegan_unit: number
  total_amount: number
}) {
  const supabase = await createClient()
  
  const { data: order, error } = await supabase
    .from("online_orders")
    .insert([{
      ...data,
      status: 'pending_payment',
      mp_status: 'pending'
    }])
    .select()
    .single()
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: order }
}

export async function updateOrderMPAction(
  orderId: string,
  mpData: {
    mp_preference_id?: string
    mp_payment_id?: string
    mp_status?: string
    mp_detail?: string
    status?: string
  }
) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from("online_orders")
    .update({
      ...mpData,
      updated_at: new Date().toISOString()
    })
    .eq("id", orderId)
  
  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function getOrdersByStoreAction(storeEventId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from("online_orders")
    .select("*, online_customers(*), online_store_events(title, slug)")
    .eq("store_event_id", storeEventId)
    .order("created_at", { ascending: false })
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: data || [] }
}

export async function getAllOnlineOrdersAction() {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from("online_orders")
    .select("*, online_customers(*), online_store_events(title, slug, event_master_id, events_master(show_name, event_date))")
    .order("created_at", { ascending: false })
    .limit(500)
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: data || [] }
}

export async function getOrdersSummaryAction(storeEventId: string): Promise<{ success: boolean, data?: OnlineOrdersSummary, error?: string }> {
  const supabase = await createClient()
  
  const { data: orders, error } = await supabase
    .from("online_orders")
    .select("*")
    .eq("store_event_id", storeEventId)
  
  if (error) return { success: false, error: error.message }
  
  const paid = (orders || []).filter(o => o.status === 'paid')
  const pending = (orders || []).filter(o => o.status === 'pending_payment')
  const cancelled = (orders || []).filter(o => o.status === 'cancelled' || o.status === 'refunded')
  
  const summary: OnlineOrdersSummary = {
    total_orders: (orders || []).length,
    total_paid: paid.length,
    total_pending: pending.length,
    total_cancelled: cancelled.length,
    total_revenue: paid.reduce((acc, o) => acc + Number(o.total_amount), 0),
    total_trad: paid.reduce((acc, o) => acc + (o.qty_tradicional || 0), 0),
    total_veg: paid.reduce((acc, o) => acc + (o.qty_vegetariano || 0), 0),
    total_sintacc: paid.reduce((acc, o) => acc + (o.qty_sintacc || 0), 0),
    total_vegan: paid.reduce((acc, o) => acc + (o.qty_vegano || 0), 0),
    orders_by_date: {},
    orders_by_bus: {}
  }
  
  paid.forEach(o => {
    const date = o.travel_date
    summary.orders_by_date[date] = (summary.orders_by_date[date] || 0) + 1
    
    const bus = o.bus_identifier || 'Sin especificar'
    summary.orders_by_bus[bus] = (summary.orders_by_bus[bus] || 0) + 1
  })
  
  return { success: true, data: summary }
}

// ============================================================
// CUSTOMERS LIST (for dashboard)
// ============================================================

export async function getAllCustomersAction() {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from("online_customers")
    .select("*")
    .order("last_order_at", { ascending: false })
    .limit(500)
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: data || [] }
}

export async function getEventsForStoreCreation() {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from("events_master")
    .select("id, event_date, show_name, status, venues(name)")
    .order("event_date", { ascending: false })
    .limit(50)
  
  if (error) return { success: false, error: error.message }
  return { success: true, data: data || [] }
}

// ============================================================
// AUTO-SYNC PRICES TO FUTURE STORES (> TODAY)
// ============================================================

export async function syncClientPricesToFutureStoresAction(
  companyName: string,
  viandaPrice?: number | null,
  sintaccPrice?: number | null
) {
  try {
    if (!companyName || viandaPrice == null) return { success: false, count: 0 }

    const supabase = await createClient()
    const today = new Date().toISOString().split("T")[0]

    // Fetch all active online store events with their event_master date
    const { data: stores, error } = await supabase
      .from("online_store_events")
      .select("id, slug, title, available_dates, events_master!event_master_id(event_date)")
      .eq("is_active", true)

    if (error || !stores) return { success: false, error: error?.message }

    const compNorm = companyName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")

    const matchingFutureStoreIds: string[] = []

    stores.forEach((s: any) => {
      const sSlug = (s.slug || "").toLowerCase()
      const sTitle = (s.title || "").toLowerCase()
      const isCompanyMatch = sSlug.includes(compNorm) || sTitle.includes(companyName.toLowerCase())

      if (isCompanyMatch) {
        // Check if event date is strictly in the future (> today)
        const eventDate = s.available_dates?.[0] || s.events_master?.event_date
        if (eventDate && eventDate > today) {
          matchingFutureStoreIds.push(s.id)
        }
      }
    })

    if (matchingFutureStoreIds.length > 0) {
      const base = Number(viandaPrice)
      const st = sintaccPrice != null ? Number(sintaccPrice) : base

      await supabase
        .from("online_store_events")
        .update({
          combo_trad_price: base,
          combo_veg_price: base,
          combo_sintacc_price: st,
          combo_vegan_price: base,
          updated_at: new Date().toISOString()
        })
        .in("id", matchingFutureStoreIds)
    }

    return { success: true, count: matchingFutureStoreIds.length }
  } catch (err: any) {
    console.error("Error syncing client prices to stores:", err)
    return { success: false, error: err.message }
  }
}

// ============================================================
// CANCEL ORDERS
// ============================================================

export async function cancelOnlineOrderAction(orderId: string) {
  try {
    const supabase = await createClient()

    const { data: order, error } = await supabase
      .from("online_orders")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .select("*, online_customers(email, full_name), online_store_events(title)")
      .single()

    if (error) throw error

    console.log(`[Notification] Order ${orderId} marked as cancelled for ${order?.online_customers?.email || 'customer'}`)

    return { success: true, data: order }
  } catch (err: any) {
    console.error("Error cancelling order:", err)
    return { success: false, error: err.message }
  }
}

export async function cancelAllPendingOrdersAction() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("online_orders")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString()
      })
      .eq("status", "pending_payment")
      .select()

    if (error) throw error

    return { success: true, count: data?.length || 0 }
  } catch (err: any) {
    console.error("Error cancelling all pending orders:", err)
    return { success: false, error: err.message }
  }
}

export async function moveOnlineOrderBusAction({
  orderId,
  newBusIdentifier
}: {
  orderId: string
  newBusIdentifier: string
}) {
  try {
    const supabase = await createClient()

    const cleanBus = (newBusIdentifier || '').trim()

    const { data, error } = await supabase
      .from("online_orders")
      .update({
        bus_identifier: cleanBus || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .select("*, online_customers(email, full_name)")
      .single()

    if (error) throw error

    return { success: true, data }
  } catch (err: any) {
    console.error("Error moving order bus identifier:", err)
    return { success: false, error: err.message }
  }
}

export async function bulkMoveOnlineOrdersBusAction({
  orderIds,
  newBusIdentifier
}: {
  orderIds: string[]
  newBusIdentifier: string
}) {
  try {
    if (!orderIds || orderIds.length === 0) return { success: false, error: "No se seleccionaron pedidos" }

    const supabase = await createClient()
    const cleanBus = (newBusIdentifier || '').trim()

    const { data, error } = await supabase
      .from("online_orders")
      .update({
        bus_identifier: cleanBus || null,
        updated_at: new Date().toISOString()
      })
      .in("id", orderIds)
      .select("id, bus_identifier")

    if (error) throw error

    return { success: true, count: data?.length || 0 }
  } catch (err: any) {
    console.error("Error bulk moving order bus identifier:", err)
    return { success: false, error: err.message }
  }
}

export async function resendOrderEmailAction({ orderId }: { orderId: string }) {
  try {
    const { sendOrderConfirmationEmail } = await import("@/lib/email")
    const res = await sendOrderConfirmationEmail(orderId, { force: true })
    return res
  } catch (err: any) {
    console.error("Error resending email:", err)
    return { success: false, error: err.message }
  }
}

export async function manuallyApproveOnlineOrderAction(orderId: string) {
  try {
    const supabase = await createClient()

    const { data: order, error } = await supabase
      .from("online_orders")
      .update({
        status: "paid",
        mp_status: "approved",
        updated_at: new Date().toISOString()
      })
      .eq("id", orderId)
      .select("*, online_customers(email, full_name)")
      .single()

    if (error) throw error

    // Send confirmation email directly
    const { sendOrderConfirmationEmail } = await import("@/lib/email")
    await sendOrderConfirmationEmail(orderId, { force: true })

    return { success: true, data: order }
  } catch (err: any) {
    console.error("Error manually approving order:", err)
    return { success: false, error: err.message }
  }
}

export async function sendFirstCutProductionEmailAction(params: {
  eventId?: string
  eventDate?: string
  targetEmail?: string
  ccEmail?: string
}) {
  try {
    const { sendFirstCutProductionEmail } = await import("@/lib/email")
    const res = await sendFirstCutProductionEmail(params)
    return res
  } catch (err: any) {
    console.error("Error sending first cut production email:", err)
    return { success: false, error: err.message }
  }
}

export async function sendDailyProductionCutAction(params: {
  targetDate?: string
  targetEmail?: string
  ccEmail?: string
  force?: boolean
} = {}) {
  try {
    const { sendDailyProductionCutSchedule } = await import("@/lib/email")
    const res = await sendDailyProductionCutSchedule(params)
    return res
  } catch (err: any) {
    console.error("Error running daily production cut action:", err)
    return { success: false, error: err.message }
  }
}

export interface ProductionCutStatusData {
  targetDate: string
  targetDateFormatted: string
  currentTimeArg: string
  isPastCronTime: boolean
  status: 'SENT_OK' | 'PENDING' | 'OVERDUE_NOT_RUN' | 'FAILED'
  lastLog?: {
    id?: string
    triggered_at?: string
    status?: string
    total_viandas?: number
    recipient?: string
    resend_email_id?: string | null
    error_message?: string | null
  } | null
  preview: {
    hasEvents: boolean
    shows: string
    venues: string
    grandTotal: number
    grandTrad: number
    tradCiabatta: number
    tradPbt: number
    grandVeg: number
    vegCiabatta: number
    vegPbt: number
    grandSintacc: number
    grandVegan: number
    grandWater: number
  }
}

export async function getTomorrowProductionCutStatusAction(): Promise<{
  success: boolean
  data?: ProductionCutStatusData
  error?: string
}> {
  try {
    const { sendConsolidatedProductionCutEmail } = await import("@/lib/email")
    const { createClient } = await import("@supabase/supabase-js")

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
    const supabase = createClient(supabaseUrl, supabaseKey)

    // 1. Resolver fechas en America/Argentina/Buenos_Aires
    const now = new Date()
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    })
    const timeFormatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Argentina/Buenos_Aires",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    })

    const todayInArg = formatter.format(now)
    const currentTimeArg = timeFormatter.format(now)
    const [y, m, d] = todayInArg.split("-").map(Number)
    const tomorrowObj = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0))
    const targetDate = formatter.format(tomorrowObj)
    const targetDateFormatted = tomorrowObj.toLocaleDateString("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    }).toUpperCase()

    const [hh, mm] = currentTimeArg.split(":").map(Number)
    const isPastCronTime = (hh > 23) || (hh === 23 && mm >= 15)

    // 2. Consultar logs de auditoría (tabla production_cut_logs con fallback a settings)
    let lastLog: any = null

    try {
      const { data: logRow, error: logErr } = await supabase
        .from('production_cut_logs')
        .select('*')
        .eq('target_date', targetDate)
        .order('triggered_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!logErr && logRow) {
        lastLog = logRow
      }
    } catch (_) {}

    // Fallback a settings si no hay log en tabla
    if (!lastLog) {
      try {
        const { data: settingRow } = await supabase
          .from('settings')
          .select('value')
          .eq('key', `production_cut_status_${targetDate}`)
          .maybeSingle()

        if (settingRow?.value) {
          lastLog = JSON.parse(settingRow.value)
        }
      } catch (_) {}
    }

    // Si aún no hay log pero hay lock_entry en settings:
    if (!lastLog) {
      try {
        const { data: lockRow } = await supabase
          .from('settings')
          .select('value')
          .eq('key', `daily_cut_lock_${targetDate}`)
          .maybeSingle()

        if (lockRow?.value) {
          lastLog = {
            target_date: targetDate,
            triggered_at: lockRow.value,
            status: 'SUCCESS',
            recipient: 'graciel.ch@gmail.com',
            total_viandas: 0
          }
        }
      } catch (_) {}
    }

    // 3. Determinar estado
    let status: 'SENT_OK' | 'PENDING' | 'OVERDUE_NOT_RUN' | 'FAILED' = 'PENDING'
    if (lastLog) {
      if (lastLog.status === 'SUCCESS') {
        status = 'SENT_OK'
      } else if (lastLog.status === 'FAILED') {
        status = 'FAILED'
      } else if (lastLog.status === 'SKIPPED_LOCK') {
        status = 'SENT_OK'
      }
    } else {
      if (isPastCronTime) {
        status = 'OVERDUE_NOT_RUN'
      } else {
        status = 'PENDING'
      }
    }

    // 4. Calcular desglose preliminar mediante dryRun
    const dryRunRes = await sendConsolidatedProductionCutEmail({
      targetDate,
      dryRun: true
    })

    const summary = dryRunRes.summary
    const isNoOrder = dryRunRes.type === 'no_order_simulation' || !summary || summary.grandTotal === 0

    let tradCiabatta = 0
    let tradPbt = 0
    let vegCiabatta = 0
    let vegPbt = 0

    if (summary?.recipeBreakdown) {
      summary.recipeBreakdown.traditional?.forEach((r: any) => {
        const n = (r.recipeName || '').toLowerCase()
        if (n.includes('pbt') || n.includes('pebete')) {
          tradPbt += r.qty
        } else {
          tradCiabatta += r.qty
        }
      })

      summary.recipeBreakdown.vegetarian?.forEach((r: any) => {
        const n = (r.recipeName || '').toLowerCase()
        if (n.includes('pbt') || n.includes('pebete')) {
          vegPbt += r.qty
        } else {
          vegCiabatta += r.qty
        }
      })
    }

    const preview = {
      hasEvents: !isNoOrder,
      shows: summary?.showName || 'Sin eventos programados',
      venues: summary?.venueName || '—',
      grandTotal: summary?.grandTotal || 0,
      grandTrad: summary?.grandTrad || 0,
      tradCiabatta: tradCiabatta || summary?.grandTrad || 0,
      tradPbt,
      grandVeg: summary?.grandVeg || 0,
      vegCiabatta: vegCiabatta || summary?.grandVeg || 0,
      vegPbt,
      grandSintacc: summary?.grandSintacc || 0,
      grandVegan: summary?.grandVegan || 0,
      grandWater: summary?.grandWater || 0
    }

    return {
      success: true,
      data: {
        targetDate,
        targetDateFormatted,
        currentTimeArg,
        isPastCronTime,
        status,
        lastLog,
        preview
      }
    }
  } catch (err: any) {
    console.error("Error in getTomorrowProductionCutStatusAction:", err)
    return { success: false, error: err.message }
  }
}


