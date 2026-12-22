import { NextRequest, NextResponse } from "next/server"
import { preferenceClient } from "@/lib/mercadopago"
import { createClient } from "@/lib/supabase/server"
import { LegacyComboSlot, OrderItemBreakdown } from "@/types/online-sales"

interface IncomingCartItem {
  product_id?: string | null
  name?: string
  category?: string
  qty: number
  unit_price?: number
  legacy_slot?: LegacyComboSlot | null
  counts_for_commission?: boolean
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.MP_ACCESS_TOKEN) {
      console.error("ERROR: Falta MP_ACCESS_TOKEN en las variables de entorno.")
      return NextResponse.json(
        { error: "Error de configuración: Falta MP_ACCESS_TOKEN en las Variables de Entorno de Netlify." },
        { status: 500 }
      )
    }

    const body = await request.json()
    const {
      storeId,
      storeSlug,
      storeTitle,
      formData,
      cartItems,
      combos,
      prices,

      // Legacy direct-order fallback
      orderId: legacyOrderId,
      items: legacyItems,
      customer: legacyCustomer,
      payerEmail,
      payerName,
    } = body

    const supabase = await createClient()

    let activeOrderId: string | undefined = legacyOrderId
    let activeItems: Array<{ id?: string; title: string; quantity: number; unit_price: number }> = legacyItems || []
    const email = (formData?.email || payerEmail || legacyCustomer?.email || "").toLowerCase().trim()
    const fullName = (formData?.fullName || payerName || legacyCustomer?.name || "Cliente").trim()
    const phone = formData?.phone?.trim() || null
    const slug = storeSlug || body.slug || ""
    const title = storeTitle || "Viandas Regreso"

    // If order is not created yet, create Customer and Order securely on the server
    if (!activeOrderId) {
      if (!email || !formData) {
        return NextResponse.json({ error: "Faltan datos de contacto del cliente" }, { status: 400 })
      }
      if (!storeId) {
        return NextResponse.json({ error: "Falta identificador de la tienda (storeId)" }, { status: 400 })
      }

      // 1. Fetch store + authoritative product pricing from DB
      const { data: storeRow, error: storeErr } = await supabase
        .from("online_store_events")
        .select("*")
        .eq("id", storeId)
        .maybeSingle()

      if (storeErr || !storeRow) {
        return NextResponse.json({ error: "Tienda no encontrada." }, { status: 404 })
      }
      if (storeRow.is_active === false) {
        return NextResponse.json({ error: "Esta tienda se encuentra pausada." }, { status: 400 })
      }
      if (storeRow.sales_deadline && new Date() > new Date(storeRow.sales_deadline)) {
        return NextResponse.json({ error: "El período de compras para este evento ha finalizado." }, { status: 400 })
      }

      // 2. Upsert Customer securely on server
      const { data: existingCustomer } = await supabase
        .from("online_customers")
        .select("id")
        .eq("email", email)
        .maybeSingle()

      let customerId = existingCustomer?.id

      if (existingCustomer) {
        await supabase
          .from("online_customers")
          .update({
            full_name: fullName,
            phone: phone,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingCustomer.id)
      } else {
        const { data: newCust, error: custErr } = await supabase
          .from("online_customers")
          .insert([{
            email,
            full_name: fullName,
            phone: phone,
          }])
          .select("id")
          .single()

        if (custErr) throw new Error("Error al registrar cliente: " + custErr.message)
        customerId = newCust.id
      }

      // 3. Resolve & validate items (New flexible cartItems OR legacy combos payload)
      let itemsBreakdown: OrderItemBreakdown[] = []
      let tradQty = 0
      let vegQty = 0
      let staccQty = 0
      let veganQty = 0
      let tradPrice = Number(storeRow.combo_trad_price) || 0
      let vegPrice = Number(storeRow.combo_veg_price) || 0
      let staccPrice = Number(storeRow.combo_sintacc_price) || 0
      let veganPrice = Number(storeRow.combo_vegan_price) || 0

      if (Array.isArray(cartItems) && cartItems.length > 0) {
        // Load store_event_products + store_catalog_products for authoritative price validation
        const [{ data: storeProducts }, { data: catalogProducts }] = await Promise.all([
          supabase.from("store_event_products").select("*").eq("store_event_id", storeId),
          supabase.from("store_catalog_products").select("*").eq("is_active", true),
        ])

        const storeProdByProductId = new Map<string, any>()
        ;(storeProducts || []).forEach((sp: any) => storeProdByProductId.set(sp.product_id, sp))

        const catalogById = new Map<string, any>()
        ;(catalogProducts || []).forEach((cp: any) => catalogById.set(cp.id, cp))

        for (const rawItem of cartItems as IncomingCartItem[]) {
          const qty = Math.floor(Number(rawItem.qty) || 0)
          if (qty <= 0) continue

          const prodId = rawItem.product_id && !rawItem.product_id.startsWith("legacy-") ? rawItem.product_id : null
          const catRow = prodId ? catalogById.get(prodId) : null
          const spRow = prodId ? storeProdByProductId.get(prodId) : null

          let resolvedSlot: LegacyComboSlot | null = catRow?.legacy_slot || rawItem.legacy_slot || null
          let resolvedName = spRow?.custom_name || catRow?.name || rawItem.name || "Producto"
          let resolvedCategory = catRow?.category || rawItem.category || (resolvedSlot ? "Viandas" : "Extras")
          let resolvedCountsForCommission =
            catRow !== undefined && catRow !== null
              ? Boolean(catRow.counts_for_commission)
              : Boolean(resolvedSlot)

          // Resolve authoritative unit price
          let unitPrice = 0
          if (spRow && spRow.is_enabled) {
            unitPrice =
              spRow.custom_price !== null && spRow.custom_price !== undefined
                ? Number(spRow.custom_price)
                : Number(catRow?.default_price) || 0
          } else if (resolvedSlot) {
            if (resolvedSlot === "tradicional") unitPrice = Number(storeRow.combo_trad_price) || 0
            else if (resolvedSlot === "vegetariano") unitPrice = Number(storeRow.combo_veg_price) || 0
            else if (resolvedSlot === "sintacc") unitPrice = Number(storeRow.combo_sintacc_price) || 0
            else if (resolvedSlot === "vegano") unitPrice = Number(storeRow.combo_vegan_price) || 0
          } else if (catRow) {
            unitPrice = Number(catRow.default_price) || 0
          } else {
            unitPrice = Number(rawItem.unit_price) || 0
          }

          if (unitPrice <= 0) continue

          // Use custom display title passed from storefront for RV/Circus copy consistency when it matches
          if (rawItem.name && rawItem.name.trim()) {
            resolvedName = rawItem.name.trim()
          }

          const subtotal = qty * unitPrice
          itemsBreakdown.push({
            product_id: prodId,
            name: resolvedName,
            category: resolvedCategory,
            qty,
            unit_price: unitPrice,
            subtotal,
            legacy_slot: resolvedSlot,
            counts_for_commission: resolvedCountsForCommission,
          })

          // Sync ONLY legacy_slot viandas into legacy qty_* columns (extras NEVER touch qty_*)
          if (resolvedSlot === "tradicional") {
            tradQty += qty
            tradPrice = unitPrice
          } else if (resolvedSlot === "vegetariano") {
            vegQty += qty
            vegPrice = unitPrice
          } else if (resolvedSlot === "sintacc") {
            staccQty += qty
            staccPrice = unitPrice
          } else if (resolvedSlot === "vegano") {
            veganQty += qty
            veganPrice = unitPrice
          }
        }
      } else {
        // Legacy fallback payload: { combos, prices }
        tradQty = Number(combos?.tradicional) || 0
        vegQty = Number(combos?.vegetariano) || 0
        staccQty = Number(combos?.sintacc) || 0
        veganQty = Number(combos?.vegano) || 0

        tradPrice = Number(prices?.trad) || Number(storeRow.combo_trad_price) || 0
        vegPrice = Number(prices?.veg) || Number(storeRow.combo_veg_price) || 0
        staccPrice = Number(prices?.sintacc) || Number(storeRow.combo_sintacc_price) || 0
        veganPrice = Number(prices?.vegan) || Number(storeRow.combo_vegan_price) || 0

        if (tradQty > 0) {
          itemsBreakdown.push({
            product_id: null,
            name: storeRow.combo_trad_name || "Combo Tradicional",
            category: "Viandas",
            qty: tradQty,
            unit_price: tradPrice,
            subtotal: tradQty * tradPrice,
            legacy_slot: "tradicional",
            counts_for_commission: true,
          })
        }
        if (vegQty > 0) {
          itemsBreakdown.push({
            product_id: null,
            name: storeRow.combo_veg_name || "Combo Vegetariano",
            category: "Viandas",
            qty: vegQty,
            unit_price: vegPrice,
            subtotal: vegQty * vegPrice,
            legacy_slot: "vegetariano",
            counts_for_commission: true,
          })
        }
        if (staccQty > 0) {
          itemsBreakdown.push({
            product_id: null,
            name: storeRow.combo_sintacc_name || "Combo Sin TACC",
            category: "Viandas",
            qty: staccQty,
            unit_price: staccPrice,
            subtotal: staccQty * staccPrice,
            legacy_slot: "sintacc",
            counts_for_commission: true,
          })
        }
        if (veganQty > 0) {
          itemsBreakdown.push({
            product_id: null,
            name: storeRow.combo_vegan_name || "Combo Vegano",
            category: "Viandas",
            qty: veganQty,
            unit_price: veganPrice,
            subtotal: veganQty * veganPrice,
            legacy_slot: "vegano",
            counts_for_commission: true,
          })
        }
      }

      const totalAmount = itemsBreakdown.reduce((acc, item) => acc + item.subtotal, 0)
      const extrasAmount = itemsBreakdown
        .filter((item) => !item.legacy_slot)
        .reduce((acc, item) => acc + item.subtotal, 0)

      // Allow extras-only orders: require totalAmount > 0 and at least 1 item of ANY category
      if (itemsBreakdown.length === 0 || totalAmount <= 0) {
        return NextResponse.json({ error: "Seleccioná al menos un producto para continuar." }, { status: 400 })
      }

      // 4. Create Order in DB securely on server
      const orderPayload: Record<string, any> = {
        store_event_id: storeId,
        customer_id: customerId,
        travel_date: formData.travelDate,
        bus_identifier: formData.busIdentifier || null,
        qty_tradicional: tradQty,
        qty_vegetariano: vegQty,
        qty_sintacc: staccQty,
        qty_vegano: veganQty,
        price_trad_unit: tradPrice,
        price_veg_unit: vegPrice,
        price_sintacc_unit: staccPrice,
        price_vegan_unit: veganPrice,
        items_breakdown: itemsBreakdown,
        extras_amount: extrasAmount,
        total_amount: totalAmount,
        status: "pending_payment",
      }

      let insertRes = await supabase
        .from("online_orders")
        .insert([orderPayload])
        .select("id")
        .single()

      // Fallback only if migration 039 columns aren't applied yet in DB
      if (insertRes.error && insertRes.error.message?.includes("items_breakdown")) {
        const { items_breakdown, extras_amount, ...legacyOrderPayload } = orderPayload
        insertRes = await supabase
          .from("online_orders")
          .insert([legacyOrderPayload])
          .select("id")
          .single()
      }

      if (insertRes.error || !insertRes.data) {
        throw new Error("Error al crear la orden: " + (insertRes.error?.message || "desconocido"))
      }

      activeOrderId = insertRes.data.id

      activeItems = itemsBreakdown.map((item, idx) => ({
        id: item.product_id || `${activeOrderId}-${idx}`,
        title: item.name,
        quantity: item.qty,
        unit_price: item.unit_price,
      }))
    }

    if (!activeItems || activeItems.length === 0) {
      return NextResponse.json({ error: "No hay ítems válidos para procesar el pago." }, { status: 400 })
    }

    // Dynamic Host Resolution
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "alpasoalgalope.netlify.app"
    const proto = request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https")
    const baseUrl = `${proto}://${host}`

    // 5. Create Mercado Pago Preference
    const preference = await preferenceClient.create({
      body: {
        items: activeItems.map((item) => ({
          id: item.id || activeOrderId || "item",
          title: item.title,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          currency_id: "ARS",
        })),
        payer: {
          email: email,
          name: fullName,
        },
        back_urls: {
          success: `${baseUrl}/tienda/${slug}/confirmacion?order_id=${activeOrderId}&status=approved`,
          failure: `${baseUrl}/tienda/${slug}/confirmacion?order_id=${activeOrderId}&status=failure`,
          pending: `${baseUrl}/tienda/${slug}/confirmacion?order_id=${activeOrderId}&status=pending`,
        },
        external_reference: activeOrderId,
        notification_url: `${baseUrl}/api/mercadopago/webhook`,
        statement_descriptor: title.substring(0, 22),
      },
    })

    // 6. Update order with preference ID
    await supabase
      .from("online_orders")
      .update({
        mp_preference_id: preference.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeOrderId)

    return NextResponse.json({
      success: true,
      orderId: activeOrderId,
      preferenceId: preference.id,
      initPoint: preference.init_point,
      sandboxInitPoint: preference.sandbox_init_point,
    })
  } catch (error: any) {
    console.error("Error creating order or MP preference:", error)
    return NextResponse.json(
      { error: error.message || "Error al procesar el pedido con Mercado Pago" },
      { status: 500 }
    )
  }
}
