"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { LegacyComboSlot, StoreCatalogProduct, StoreEventProduct } from "@/types/online-sales"

const STORE_PRODUCTS_BUCKET = "store-products"

function slugifyProduct(text: string): string {
  return (text || "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export async function listCatalogProductsAction(includeInactive = true) {
  const supabase = await createClient()
  let query = supabase
    .from("store_catalog_products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (!includeInactive) {
    query = query.eq("is_active", true)
  }

  const { data, error } = await query
  if (error) {
    return { success: false, error: error.message, data: [] as StoreCatalogProduct[] }
  }
  return { success: true, data: (data || []) as StoreCatalogProduct[] }
}

export async function saveCatalogProductAction(input: {
  id?: string
  name: string
  slug?: string
  description?: string | null
  category: string
  default_price: number
  image_url?: string | null
  badge?: string | null
  is_active?: boolean
  sort_order?: number
  counts_for_commission?: boolean
  legacy_slot?: LegacyComboSlot | null
}) {
  const supabase = await createClient()
  const cleanName = (input.name || "").trim()
  if (!cleanName) {
    return { success: false, error: "El nombre del producto es obligatorio." }
  }

  const price = Number(input.default_price)
  if (isNaN(price) || price < 0) {
    return { success: false, error: "El precio debe ser un número válido mayor o igual a 0." }
  }

  const category = (input.category || "Viandas").trim()
  const legacySlot = input.legacy_slot || null
  const countsForCommission =
    typeof input.counts_for_commission === "boolean"
      ? input.counts_for_commission
      : category.toLowerCase() === "viandas"

  const baseSlug = slugifyProduct(input.slug || cleanName) || `prod-${Date.now()}`

  const payload = {
    name: cleanName,
    description: input.description?.trim() || null,
    category,
    default_price: price,
    image_url: input.image_url?.trim() || null,
    badge: input.badge?.trim() || null,
    is_active: input.is_active ?? true,
    sort_order: Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 100,
    counts_for_commission: countsForCommission,
    legacy_slot: legacySlot,
    updated_at: new Date().toISOString(),
  }

  if (input.id) {
    const { data, error } = await supabase
      .from("store_catalog_products")
      .update(payload)
      .eq("id", input.id)
      .select("*")
      .single()

    if (error) return { success: false, error: error.message }
    revalidatePath("/ventas-online")
    return { success: true, data: data as StoreCatalogProduct }
  }

  // Ensure unique slug on insert
  let finalSlug = baseSlug
  const { data: existingSlug } = await supabase
    .from("store_catalog_products")
    .select("id")
    .eq("slug", finalSlug)
    .maybeSingle()

  if (existingSlug) {
    finalSlug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`
  }

  const { data, error } = await supabase
    .from("store_catalog_products")
    .insert([{ ...payload, slug: finalSlug }])
    .select("*")
    .single()

  if (error) return { success: false, error: error.message }
  revalidatePath("/ventas-online")
  return { success: true, data: data as StoreCatalogProduct }
}

export async function toggleCatalogProductActiveAction(id: string, isActive: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("store_catalog_products")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (error) return { success: false, error: error.message }
  revalidatePath("/ventas-online")
  return { success: true }
}

export async function reorderCatalogProductsAction(orderedIds: string[]) {
  const supabase = await createClient()
  try {
    for (let i = 0; i < orderedIds.length; i++) {
      await supabase
        .from("store_catalog_products")
        .update({ sort_order: (i + 1) * 10, updated_at: new Date().toISOString() })
        .eq("id", orderedIds[i])
    }
    revalidatePath("/ventas-online")
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e?.message || "Error al reordenar catálogo" }
  }
}

export async function deleteCatalogProductAction(id: string) {
  const supabase = await createClient()
  const { data: existing } = await supabase
    .from("store_catalog_products")
    .select("legacy_slot, image_url")
    .eq("id", id)
    .maybeSingle()

  if (existing?.legacy_slot) {
    return {
      success: false,
      error: "Las 4 viandas base no se eliminan (podés pausarlas o editarlas).",
    }
  }

  const { error } = await supabase
    .from("store_catalog_products")
    .delete()
    .eq("id", id)

  if (error) return { success: false, error: error.message }
  revalidatePath("/ventas-online")
  return { success: true }
}

export async function uploadCatalogProductImageAction(formData: FormData) {
  const supabase = await createClient()
  const file = formData.get("file") as File | null
  const productId = (formData.get("productId") as string | null) || "new"
  const previousUrl = (formData.get("previousUrl") as string | null) || ""

  if (!file || typeof file.arrayBuffer !== "function") {
    return { success: false, error: "No se recibió ningún archivo de imagen." }
  }

  if (file.size > 5 * 1024 * 1024) {
    return { success: false, error: "La imagen supera el límite de 5 MB." }
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"]
  if (file.type && !allowedTypes.includes(file.type)) {
    return { success: false, error: "Formato no permitido. Usá JPG, PNG, WEBP o AVIF." }
  }

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")
  const safeId = slugifyProduct(productId) || "product"
  const filePath = `products/${safeId}-${Date.now()}.${ext || "jpg"}`

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const { error: uploadErr } = await supabase.storage
    .from(STORE_PRODUCTS_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    })

  if (uploadErr) {
    return { success: false, error: uploadErr.message }
  }

  const { data: pubData } = supabase.storage
    .from(STORE_PRODUCTS_BUCKET)
    .getPublicUrl(filePath)

  // Best-effort cleanup of previous image if it lived inside our bucket
  if (previousUrl && previousUrl.includes(`/object/public/${STORE_PRODUCTS_BUCKET}/`)) {
    try {
      const oldPath = previousUrl.split(`/object/public/${STORE_PRODUCTS_BUCKET}/`)[1]
      if (oldPath) {
        await supabase.storage.from(STORE_PRODUCTS_BUCKET).remove([decodeURIComponent(oldPath)])
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  return { success: true, publicUrl: pubData.publicUrl }
}

export async function getStoreEventProductsAction(storeEventId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("store_event_products")
    .select("*, store_catalog_products(*)")
    .eq("store_event_id", storeEventId)

  if (error) {
    return { success: false, error: error.message, data: [] as StoreEventProduct[] }
  }
  return { success: true, data: (data || []) as StoreEventProduct[] }
}

export interface StoreProductConfigInput {
  product_id: string
  is_enabled: boolean
  custom_price: number | null
  custom_name?: string | null
  custom_description?: string | null
  sort_order?: number | null
}

/**
 * Upserts per-store product selection & custom prices, AND keeps
 * legacy columns (combo_trad_*, combo_veg_*, combo_sintacc_*, combo_vegan_*)
 * in online_store_events synced for 100% backward compatibility.
 */
export async function saveStoreEventProductsAction(
  storeEventId: string,
  items: StoreProductConfigInput[]
) {
  const supabase = await createClient()

  if (!storeEventId) {
    return { success: false, error: "storeEventId requerido." }
  }

  // Fetch catalog metadata so we know legacy_slot & default values
  const { data: catalogRows, error: catErr } = await supabase
    .from("store_catalog_products")
    .select("*")

  if (catErr) {
    return { success: false, error: catErr.message }
  }

  const catalogMap = new Map<string, StoreCatalogProduct>()
  ;(catalogRows || []).forEach((p: any) => catalogMap.set(p.id, p))

  const rowsToUpsert = items.map((item) => ({
    store_event_id: storeEventId,
    product_id: item.product_id,
    is_enabled: Boolean(item.is_enabled),
    custom_price:
      item.custom_price !== null && item.custom_price !== undefined && item.custom_price !== ("" as any)
        ? Number(item.custom_price)
        : null,
    custom_name: item.custom_name?.trim() || null,
    custom_description: item.custom_description?.trim() || null,
    sort_order: item.sort_order ?? null,
    updated_at: new Date().toISOString(),
  }))

  if (rowsToUpsert.length > 0) {
    const { error: upsertErr } = await supabase
      .from("store_event_products")
      .upsert(rowsToUpsert, { onConflict: "store_event_id,product_id" })

    if (upsertErr) {
      return { success: false, error: upsertErr.message }
    }
  }

  // Sync legacy columns in online_store_events for products that have legacy_slot
  const legacyPatch: Record<string, any> = {}
  for (const item of items) {
    const cat = catalogMap.get(item.product_id)
    if (!cat?.legacy_slot) continue

    const effectivePrice =
      item.custom_price !== null && item.custom_price !== undefined
        ? Number(item.custom_price)
        : Number(cat.default_price) || 0
    const effectiveName = item.custom_name?.trim() || cat.name
    const effectiveDesc = item.custom_description?.trim() || cat.description || ""

    const prefixMap: Record<LegacyComboSlot, string> = {
      tradicional: "combo_trad",
      vegetariano: "combo_veg",
      sintacc: "combo_sintacc",
      vegano: "combo_vegan",
    }
    const prefix = prefixMap[cat.legacy_slot]
    legacyPatch[`${prefix}_enabled`] = Boolean(item.is_enabled)
    legacyPatch[`${prefix}_price`] = effectivePrice
    legacyPatch[`${prefix}_name`] = effectiveName
    legacyPatch[`${prefix}_desc`] = effectiveDesc
  }

  if (Object.keys(legacyPatch).length > 0) {
    legacyPatch.updated_at = new Date().toISOString()
    await supabase
      .from("online_store_events")
      .update(legacyPatch)
      .eq("id", storeEventId)
  }

  revalidatePath("/ventas-online")
  return { success: true }
}

/**
 * Helper to seed store_event_products for a newly created store from its legacy combo fields.
 * Safe no-op if catalog table doesn't exist yet or has no legacy_slot rows.
 */
export async function seedDefaultStoreEventProducts(
  storeEventId: string,
  storeData: {
    combo_trad_enabled?: boolean
    combo_trad_price?: number
    combo_trad_name?: string
    combo_trad_desc?: string | null
    combo_veg_enabled?: boolean
    combo_veg_price?: number
    combo_veg_name?: string
    combo_veg_desc?: string | null
    combo_sintacc_enabled?: boolean
    combo_sintacc_price?: number
    combo_sintacc_name?: string
    combo_sintacc_desc?: string | null
    combo_vegan_enabled?: boolean
    combo_vegan_price?: number
    combo_vegan_name?: string
    combo_vegan_desc?: string | null
  }
) {
  try {
    const supabase = await createClient()
    const { data: legacyProducts } = await supabase
      .from("store_catalog_products")
      .select("id, legacy_slot, sort_order")
      .not("legacy_slot", "is", null)

    if (!legacyProducts || legacyProducts.length === 0) return

    const rows: any[] = []
    for (const p of legacyProducts) {
      if (p.legacy_slot === "tradicional") {
        rows.push({
          store_event_id: storeEventId,
          product_id: p.id,
          is_enabled: storeData.combo_trad_enabled ?? true,
          custom_price: storeData.combo_trad_price ?? null,
          custom_name: storeData.combo_trad_name || null,
          custom_description: storeData.combo_trad_desc || null,
          sort_order: p.sort_order,
        })
      } else if (p.legacy_slot === "vegetariano") {
        rows.push({
          store_event_id: storeEventId,
          product_id: p.id,
          is_enabled: storeData.combo_veg_enabled ?? true,
          custom_price: storeData.combo_veg_price ?? null,
          custom_name: storeData.combo_veg_name || null,
          custom_description: storeData.combo_veg_desc || null,
          sort_order: p.sort_order,
        })
      } else if (p.legacy_slot === "sintacc") {
        rows.push({
          store_event_id: storeEventId,
          product_id: p.id,
          is_enabled: storeData.combo_sintacc_enabled ?? true,
          custom_price: storeData.combo_sintacc_price ?? null,
          custom_name: storeData.combo_sintacc_name || null,
          custom_description: storeData.combo_sintacc_desc || null,
          sort_order: p.sort_order,
        })
      } else if (p.legacy_slot === "vegano") {
        rows.push({
          store_event_id: storeEventId,
          product_id: p.id,
          is_enabled: storeData.combo_vegan_enabled ?? true,
          custom_price: storeData.combo_vegan_price ?? null,
          custom_name: storeData.combo_vegan_name || null,
          custom_description: storeData.combo_vegan_desc || null,
          sort_order: p.sort_order,
        })
      }
    }

    if (rows.length > 0) {
      await supabase
        .from("store_event_products")
        .upsert(rows, { onConflict: "store_event_id,product_id" })
    }
  } catch {
    // Graceful no-op if migration 039 hasn't been executed yet
  }
}
