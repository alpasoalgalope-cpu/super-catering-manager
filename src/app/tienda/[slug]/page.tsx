import type { Metadata } from 'next'
import { supabase } from '@/lib/supabase'
import PassengerStore from '@/components/tienda/PassengerStore'
import { notFound } from 'next/navigation'
import { ResolvedStoreProduct } from '@/types/online-sales'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const { data: store } = await supabase
    .from('online_store_events')
    .select('title, subtitle, banner_image_url, events_master(show_name, event_date, venues(name))')
    .eq('slug', params.slug)
    .maybeSingle()

  const evMaster = store?.events_master
    ? (Array.isArray(store.events_master) ? store.events_master[0] : store.events_master)
    : null
  const showName = evMaster?.show_name || store?.title?.split(/[—–-]/)[0]?.trim() || 'Viandas para tu viaje'
  const pageTitle = store?.title ? `${store.title} | Viandas para tu viaje` : `${showName} | Viandas para tu viaje`
  const description = `Viandas para tu viaje — Pedí online para ${showName}.`
  const ogImage = store?.banner_image_url || '/images/ciabatta_combo.jpg'

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: showName,
      description: 'Viandas para tu viaje — Pedí online',
      type: 'website',
      images: [{ url: ogImage }],
    },
    twitter: {
      card: 'summary_large_image',
      title: showName,
      description: 'Viandas para tu viaje — Pedí online',
      images: [ogImage],
    },
  }
}

function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function resolveStoreBySlug(slug: string) {
  const { data: existing } = await supabase
    .from('online_store_events')
    .select('*, events_master(id, event_date, show_name, status, venues(name))')
    .eq('slug', slug)
    .maybeSingle()

  if (existing) return existing

  // Try to resolve and create from slug pattern: show-company-YYYY-MM-DD
  const dateMatch = slug.match(/\d{4}-\d{2}-\d{2}$/)
  if (!dateMatch) return null
  const eventDate = dateMatch[0]

  const { data: events } = await supabase
    .from('events_master')
    .select('id, show_name, event_date, venues(name, address, meeting_point), event_projections(company_name)')
    .eq('event_date', eventDate)

  if (!events || events.length === 0) return null

  for (const ev of events) {
    const matchedComp = (ev.event_projections || []).find((p: any) => {
      const cSlug = slugify(p.company_name)
      return slug.includes(cSlug)
    })
    
    const compName = matchedComp?.company_name || 'Pasajeros'
    const venueName = (ev.venues as any)?.name || ''
    const cleanComp = cleanNormalizedString(compName)

    const { data: existingForComp } = await supabase
      .from('online_store_events')
      .select('*, events_master(id, event_date, show_name, status, venues(name))')
      .eq('event_master_id', ev.id)

    const matchStore = (existingForComp || []).find((s: any) => 
      cleanNormalizedString(getStoreCompany(s.title, s.slug)) === cleanComp
    )

    if (matchStore) {
      if (matchStore.slug !== slug) {
        await supabase
          .from('online_store_events')
          .update({ slug: slug })
          .eq('id', matchStore.id)
      }
      return { ...matchStore, slug: slug }
    }

    const { data: rule } = await supabase
      .from('commercial_rules')
      .select('*')
      .ilike('company_name', compName)
      .maybeSingle()

    const basePrice = rule?.price_base ? Number(rule.price_base) : 10000
    const stPrice = rule?.price_sintacc_base ? Number(rule.price_sintacc_base) : 13000
    const includesWater = rule?.includes_water ?? true

    let defaultDeadline: string | null = null
    try {
      const [y, m, d] = eventDate.split('-').map(Number)
      const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
      dt.setUTCDate(dt.getUTCDate() - 1)
      const pad = (n: number) => n < 10 ? '0' + n : n
      const prevDateStr = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
      defaultDeadline = new Date(`${prevDateStr}T23:00:00-03:00`).toISOString()
    } catch {}

    const cleanSlug = cleanNormalizedString(slug)
    const isExcluded = cleanComp.includes('terco') || cleanSlug.includes('terco') ||
                       cleanComp.includes('proxima') || cleanSlug.includes('proxima') ||
                       cleanComp.includes('rock') || cleanSlug.includes('rock') ||
                       cleanComp.includes('valbus') || cleanSlug.includes('valbus')
    const isRV = !isExcluded && (
      cleanComp.includes('rvtraslados') ||
      cleanSlug.includes('rv-traslados') ||
      cleanSlug.includes('rvtraslados') ||
      cleanComp === 'rv' ||
      cleanComp.startsWith('rv')
    )
    const isCircus = !isExcluded && !isRV && (
      cleanComp.includes('circus') ||
      cleanSlug.includes('circus')
    )

    const storeData = {
      event_master_id: ev.id,
      slug: slug,
      title: `${ev.show_name} — ${compName}`,
      subtitle: venueName ? `Venue: ${venueName}` : 'Cena de Regreso',
      description: `Viandas oficiales para el regreso del show ${ev.show_name}.`,
      is_active: true,
      sales_deadline: defaultDeadline,
      available_dates: [eventDate],
      combo_trad_enabled: true,
      combo_trad_price: basePrice,
      combo_trad_name: includesWater ? 'Combo Tradicional + Agua sin Gas' : 'Sándwich Tradicional',
      combo_trad_desc: isRV
        ? 'Ciabatta artesanal con jamón cocido, queso, mix de verdes frescos y tomate + Agua mineral 500ml.'
        : (includesWater 
          ? 'Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día + Agua Mineral.'
          : 'Sándwich Gigante de Jamón y Queso en pan Ciabatta de manteca fresco del día.'),
      combo_veg_enabled: true,
      combo_veg_price: basePrice,
      combo_veg_name: includesWater ? 'Combo Vegetariano + Agua sin Gas' : 'Sándwich Vegetariano',
      combo_veg_desc: isRV
        ? 'Ciabatta artesanal con huevo, queso, mix de verdes y tomate fresco + Agua mineral 500ml.'
        : (includesWater
          ? 'Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate + Agua Mineral.'
          : 'Sándwich en Ciabatta de Manteca de Queso, Huevo, Lechuga y Tomate.'),
      combo_sintacc_enabled: true,
      combo_sintacc_price: stPrice,
      combo_sintacc_name: isRV
        ? 'Combo Sin TACC (Apto Celíacos) + Agua sin Gas'
        : (isCircus
          ? 'Sándwich Sin TACC (Apto Celíacos)'
          : (includesWater ? 'Combo Sin TACC + Agua sin Gas' : 'Sándwich Sin TACC')),
      combo_sintacc_desc: isRV
        ? 'Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten + Agua mineral 500ml. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada).'
        : (isCircus
          ? 'Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada). No incluye bebida.'
          : (includesWater
            ? 'Árabe de Jamón y Queso envasado al vacío (Apto Celíacos) + Agua Mineral.'
            : 'Árabe de Jamón y Queso envasado al vacío (Apto Celíacos).')),
      combo_vegan_enabled: true,
      combo_vegan_price: basePrice,
      combo_vegan_name: includesWater ? 'Combo Vegano + Agua sin Gas' : 'Sándwich Vegano',
      combo_vegan_desc: includesWater
        ? 'Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada + Agua Mineral.'
        : 'Sándwich en Ciabatta de Manteca de Lechuga, Tomate y Zanahoria rallada.',
      commercial_rule_id: rule?.id || null
    }

    const { data: created } = await supabase
      .from('online_store_events')
      .insert([storeData])
      .select('*, events_master(id, event_date, show_name, status, venues(name))')
      .single()

    if (created) return created
  }

  return null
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

interface Props {
  params: {
    slug: string
  }
}

export default async function TiendaPage({ params }: Props) {
  const store = await resolveStoreBySlug(params.slug)

  if (!store) {
    notFound()
  }

  // Check if store is manually paused by organizer
  if (store.is_active === false) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-slate-800">
          <div className="w-16 h-16 bg-amber-500/20 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 font-black text-2xl">
            ⏸️
          </div>
          <h1 className="text-3xl font-black italic tracking-tighter text-white uppercase mb-3">
            Tienda Pausada
          </h1>
          <p className="text-slate-400 mb-6 text-sm leading-relaxed">
            La recepción de pedidos para <b className="text-white">{store.title}</b> se encuentra temporalmente pausada por el organizador.
          </p>
        </div>
      </div>
    )
  }

  // Check if sales deadline has passed
  if (store.sales_deadline) {
    const deadline = new Date(store.sales_deadline)
    const now = new Date()
    if (now > deadline) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl border border-slate-800">
            <div className="w-16 h-16 bg-rose-500/20 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4 font-black text-2xl">
              ⏰
            </div>
            <h1 className="text-3xl font-black italic tracking-tighter text-white uppercase mb-4">
              Ventas Cerradas
            </h1>
            <p className="text-slate-400 mb-8 text-sm leading-relaxed">
              Lo sentimos, el período de compras para este evento ha finalizado el <b className="text-white">{deadline.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} hs</b>.
            </p>
          </div>
        </div>
      )
    }
  }

  // Fetch bus and coordinator assignments for this event & company
  let busAssignments: any[] = []

  // Extract company name from store title or slug
  const rawStoreCompany = getStoreCompany(store.title, store.slug)
  const cleanStoreComp = cleanNormalizedString(rawStoreCompany)

  const eventIdsToQuery: string[] = []
  if (store.event_master_id) {
    eventIdsToQuery.push(store.event_master_id)
  } else if (store.available_dates && store.available_dates.length > 0) {
    const showName = (store.title || '').split(/[—–-]/)[0]?.trim()
    const { data: dateEvents } = await supabase
      .from('events_master')
      .select('id, event_date')
      .in('event_date', store.available_dates)
      .ilike('show_name', `%${showName}%`)

    if (dateEvents) {
      dateEvents.forEach(ev => {
        if (!eventIdsToQuery.includes(ev.id)) {
          eventIdsToQuery.push(ev.id)
        }
      })
    }
  }

  if (eventIdsToQuery.length > 0) {
    const { data: assignments } = await supabase
      .from('event_bus_assignments')
      .select(`
        id,
        event_id,
        crew_count,
        events_master (
          id,
          event_date,
          show_name
        ),
        clients (
          id,
          name,
          company
        ),
        vehicles (
          id,
          internal_name,
          vehicle_type
        ),
        coordinators (
          id,
          name,
          phone,
          company
        )
      `)
      .in('event_id', eventIdsToQuery)

    if (assignments && assignments.length > 0) {
      if (cleanStoreComp) {
        const filtered = assignments.filter((a: any) => {
          const clientObj = Array.isArray(a.clients) ? a.clients[0] : a.clients
          const coordObj = Array.isArray(a.coordinators) ? a.coordinators[0] : a.coordinators

          const clientNameClean = cleanNormalizedString(clientObj?.name || clientObj?.company || '')
          const coordCompClean = cleanNormalizedString(coordObj?.company || '')

          const matchClient = clientNameClean && cleanStoreComp && (
            clientNameClean === cleanStoreComp ||
            clientNameClean.includes(cleanStoreComp) ||
            cleanStoreComp.includes(clientNameClean)
          )

          const matchCoord = coordCompClean && cleanStoreComp && (
            coordCompClean === cleanStoreComp ||
            coordCompClean.includes(cleanStoreComp) ||
            cleanStoreComp.includes(coordCompClean)
          )

          return matchClient || matchCoord
        })

        // Strictly use only the company's assignments. Never fallback to other companies' buses.
        busAssignments = filtered
      } else {
        busAssignments = assignments
      }
    }
  }

  // Resolve store products from catalog (store_event_products + store_catalog_products)
  // Fallback seamlessly to the 4 legacy combo_* columns if this store doesn't have rows yet
  let resolvedProducts: ResolvedStoreProduct[] = []
  try {
    const [{ data: storeProductRows }, { data: catalogRows }] = await Promise.all([
      supabase
        .from('store_event_products')
        .select('*, store_catalog_products(*)')
        .eq('store_event_id', store.id),
      supabase
        .from('store_catalog_products')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
    ])

    if (storeProductRows && storeProductRows.length > 0) {
      resolvedProducts = storeProductRows
        .filter((row: any) => {
          const cat = Array.isArray(row.store_catalog_products)
            ? row.store_catalog_products[0]
            : row.store_catalog_products
          return Boolean(row.is_enabled) && cat && cat.is_active !== false
        })
        .map((row: any) => {
          const cat = Array.isArray(row.store_catalog_products)
            ? row.store_catalog_products[0]
            : row.store_catalog_products
          const effectivePrice =
            row.custom_price !== null && row.custom_price !== undefined
              ? Number(row.custom_price)
              : Number(cat.default_price) || 0
          return {
            product_id: cat.id,
            slug: cat.slug,
            name: row.custom_name || cat.name,
            description: row.custom_description || cat.description || null,
            category: cat.category || 'Viandas',
            price: effectivePrice,
            image_url: cat.image_url || null,
            badge: cat.badge || null,
            sort_order: row.sort_order ?? cat.sort_order ?? 100,
            counts_for_commission: Boolean(cat.counts_for_commission),
            legacy_slot: cat.legacy_slot || null,
          } as ResolvedStoreProduct
        })
        .sort((a: ResolvedStoreProduct, b: ResolvedStoreProduct) => {
          if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order
          return a.name.localeCompare(b.name)
        })
    } else {
      // Fallback for older / auto-created stores without store_event_products rows
      const bySlot = new Map<string, any>()
      ;(catalogRows || []).forEach((c: any) => {
        if (c.legacy_slot) bySlot.set(c.legacy_slot, c)
      })

      const legacyConfigs: Array<{
        slot: 'tradicional' | 'vegetariano' | 'sintacc' | 'vegano'
        enabled: boolean | undefined
        name: string
        desc: string | null | undefined
        price: number
        sort: number
      }> = [
        {
          slot: 'tradicional',
          enabled: store.combo_trad_enabled,
          name: store.combo_trad_name || 'Combo Tradicional',
          desc: store.combo_trad_desc,
          price: Number(store.combo_trad_price) || 0,
          sort: 10,
        },
        {
          slot: 'vegetariano',
          enabled: store.combo_veg_enabled,
          name: store.combo_veg_name || 'Combo Vegetariano',
          desc: store.combo_veg_desc,
          price: Number(store.combo_veg_price) || 0,
          sort: 20,
        },
        {
          slot: 'sintacc',
          enabled: store.combo_sintacc_enabled,
          name: store.combo_sintacc_name || 'Combo Sin TACC',
          desc: store.combo_sintacc_desc,
          price: Number(store.combo_sintacc_price) || 0,
          sort: 30,
        },
        {
          slot: 'vegano',
          enabled: store.combo_vegan_enabled,
          name: store.combo_vegan_name || 'Combo Vegano',
          desc: store.combo_vegan_desc,
          price: Number(store.combo_vegan_price) || 0,
          sort: 40,
        },
      ]

      resolvedProducts = legacyConfigs
        .filter((cfg) => cfg.enabled !== false)
        .map((cfg) => {
          const cat = bySlot.get(cfg.slot)
          return {
            product_id: cat?.id || `legacy-${cfg.slot}`,
            slug: cat?.slug || `legacy-${cfg.slot}`,
            name: cfg.name,
            description: cfg.desc || cat?.description || null,
            category: 'Viandas',
            price: cfg.price,
            image_url: cat?.image_url || (cfg.slot === 'sintacc' ? '/images/sintacc_packaged.jpg' : null),
            badge: cat?.badge || (cfg.slot === 'sintacc' ? 'Apto Celíacos' : null),
            sort_order: cat?.sort_order ?? cfg.sort,
            counts_for_commission: true,
            legacy_slot: cfg.slot,
          } as ResolvedStoreProduct
        })
    }
  } catch {
    // Graceful fallback if migration 039 hasn't been executed yet
    resolvedProducts = []
  }

  return (
    <PassengerStore store={store} busAssignments={busAssignments} products={resolvedProducts} />
  )
}
