'use client'

import { useState, useMemo, useEffect } from 'react'
import { OnlineStoreEvent, ResolvedStoreProduct } from '@/types/online-sales'
import { supabase } from '@/lib/supabase'
import { 
  Plus, 
  Minus, 
  User, 
  Mail, 
  Phone, 
  Bus, 
  Calendar, 
  Loader2, 
  CreditCard,
  Info,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
  X
} from 'lucide-react'

interface PassengerStoreProps {
  store: OnlineStoreEvent
  busAssignments?: any[]
  coordinators?: any[]
  products?: ResolvedStoreProduct[]
}

const COMBO_ICONS: Record<string, { emoji: string; bg: string }> = {
  tradicional: { emoji: "🥪", bg: "bg-amber-50 text-amber-700 border-amber-200" },
  vegetariano: { emoji: "🥗", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  sintacc: { emoji: "🌾", bg: "bg-sky-50 text-sky-700 border-sky-200" },
  vegano: { emoji: "🌱", bg: "bg-teal-50 text-teal-700 border-teal-200" },
  Postres: { emoji: "🍰", bg: "bg-rose-50 text-rose-700 border-rose-200" },
  'Snacks / Chipá': { emoji: "🧀", bg: "bg-amber-50 text-amber-700 border-amber-200" },
  Empanadas: { emoji: "🥟", bg: "bg-orange-50 text-orange-700 border-orange-200" },
  default: { emoji: "🍽️", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" },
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

export default function PassengerStore({ store, busAssignments = [], products = [] }: PassengerStoreProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  const [liveAssignments, setLiveAssignments] = useState<any[] | null>(busAssignments || null)

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    travelDate: store.available_dates?.[0] || store.events_master?.event_date || '',
    busIdentifier: '',
  })

  // Sync live assignments from props
  useEffect(() => {
    if (busAssignments) {
      setLiveAssignments(busAssignments)
    }
  }, [busAssignments])

  // Client-side fallback to guarantee assignments load even with aggressive SSR caching
  useEffect(() => {
    async function fetchLiveAssignments() {
      try {
        const rawStoreCompany = getStoreCompany(store.title, store.slug)
        const cleanStoreComp = cleanNormalizedString(rawStoreCompany)

        const eventIds: string[] = []
        if (store.event_master_id) {
          eventIds.push(store.event_master_id)
        } else if (store.available_dates && store.available_dates.length > 0) {
          const showName = (store.title || '').split(/[—–-]/)[0]?.trim()
          const { data: dateEvents } = await supabase
            .from('events_master')
            .select('id')
            .in('event_date', store.available_dates)
            .ilike('show_name', `%${showName}%`)

          if (dateEvents) {
            dateEvents.forEach(e => {
              if (!eventIds.includes(e.id)) eventIds.push(e.id)
            })
          }
        }

        if (eventIds.length === 0) {
          setLiveAssignments([])
          return
        }

        const { data: assignments, error } = await supabase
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
          .in('event_id', eventIds)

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
            setLiveAssignments(filtered)
          } else {
            setLiveAssignments(assignments)
          }
        } else {
          setLiveAssignments([])
        }
      } catch (err) {
        console.error('Error fetching live assignments:', err)
      }
    }

    fetchLiveAssignments()
  }, [store])

  // Build options for Micro / Coordinator dropdown filtered strictly for this event's assignments
  const busOptions = useMemo(() => {
    const list: string[] = []
    const targetAssignments = liveAssignments !== null ? liveAssignments : (busAssignments || [])

    if (targetAssignments && targetAssignments.length > 0) {
      // Filter assignments by selected travelDate if available
      const matchingDate = targetAssignments.filter((b: any) => {
        const evDate = b.event_date || (Array.isArray(b.events_master) ? b.events_master[0]?.event_date : b.events_master?.event_date)
        if (!evDate || !formData.travelDate) return true
        return evDate === formData.travelDate
      })

      const targetList = matchingDate.length > 0 ? matchingDate : targetAssignments

      targetList.forEach((b: any) => {
        const vehicleObj = Array.isArray(b.vehicles) ? b.vehicles[0] : b.vehicles
        const coordObj = Array.isArray(b.coordinators) ? b.coordinators[0] : b.coordinators

        const vehicleName = vehicleObj?.internal_name?.trim() || ''
        const coorName = coordObj?.name?.trim() || ''

        let label = ''
        if (vehicleName && coorName) {
          label = `${vehicleName} (${coorName})`
        } else if (vehicleName) {
          label = vehicleName
        } else if (coorName) {
          label = coorName
        }

        if (label && !list.includes(label)) {
          list.push(label)
        }
      })
    }

    // If no specific bus/coordinator assignments are planned for this event & company, default to General / A coordinar
    if (list.length === 0) {
      list.push("General / A coordinar")
    }

    return list
  }, [liveAssignments, busAssignments, formData.travelDate])

  // Sync busIdentifier with busOptions
  useEffect(() => {
    if (busOptions.length > 0) {
      if (!formData.busIdentifier || !busOptions.includes(formData.busIdentifier)) {
        setFormData(prev => ({ ...prev, busIdentifier: busOptions[0] }))
      }
    }
  }, [busOptions])

  interface ModalDetailState {
    title: string
    desc: string
    primaryImage?: string
    secondaryImage?: string
    isSinTacc?: boolean
  }

  const [isLoading, setIsLoading] = useState(false)
  const [showInfoModal, setShowInfoModal] = useState<ModalDetailState | null>(null)
  const [activeModalImageTab, setActiveModalImageTab] = useState<'packaged' | 'plate'>('packaged')

  const isCircus = useMemo(() => {
    const rawCompany = getStoreCompany(store.title, store.slug)
    const cleanCompany = cleanNormalizedString(rawCompany)
    const cleanTitle = cleanNormalizedString(store.title || '')
    const cleanSlug = cleanNormalizedString(store.slug || '')

    // Validación estricta: Excluir explícitamente otras empresas para no alterarlas
    if (
      cleanTitle.includes('terco') || cleanSlug.includes('terco') ||
      cleanTitle.includes('proxima') || cleanSlug.includes('proxima') ||
      cleanTitle.includes('rock') || cleanSlug.includes('rock') ||
      cleanTitle.includes('valbus') || cleanSlug.includes('valbus') ||
      cleanTitle.includes('rvtraslados') || cleanSlug.includes('rvtraslados')
    ) {
      return false
    }

    return (
      cleanCompany.includes('circus') ||
      cleanTitle.includes('circus') ||
      cleanSlug.includes('circus')
    )
  }, [store.title, store.slug])

  const isRVTraslados = useMemo(() => {
    const rawCompany = getStoreCompany(store.title, store.slug)
    const cleanCompany = cleanNormalizedString(rawCompany)
    const cleanTitle = cleanNormalizedString(store.title || '')
    const cleanSlug = cleanNormalizedString(store.slug || '')

    // Validación estricta: Excluir explícitamente otras empresas para no alterarlas
    if (
      cleanTitle.includes('terco') || cleanSlug.includes('terco') ||
      cleanTitle.includes('circus') || cleanSlug.includes('circus') ||
      cleanTitle.includes('proxima') || cleanSlug.includes('proxima') ||
      cleanTitle.includes('rock') || cleanSlug.includes('rock') ||
      cleanTitle.includes('valbus') || cleanSlug.includes('valbus')
    ) {
      return false
    }

    return (
      cleanCompany.includes('rvtraslados') ||
      cleanTitle.includes('rvtraslados') ||
      cleanSlug.includes('rv-traslados') ||
      cleanSlug.includes('rvtraslados') ||
      /\brv\b/i.test(store.title || '') ||
      cleanCompany === 'rv' ||
      cleanCompany.startsWith('rv')
    )
  }, [store.title, store.slug])

  const isWaterIncluded = useMemo(() => {
    if (isCircus) return false
    const trad = (store.combo_trad_name || '').toLowerCase()
    const desc = (store.combo_trad_desc || '').toLowerCase()
    return trad.includes('agua') || trad.includes('bebida') || desc.includes('agua')
  }, [store, isCircus])

  const formatProductTitle = (rawName?: string, defaultTitle: string = '') => {
    let text = rawName || defaultTitle
    if (isCircus || !isWaterIncluded) {
      text = text.replace(/^Combo\s+/i, 'Sándwich ').replace(/\s*\+\s*(Agua|Bebida).*$/i, '')
    } else {
      text = text.replace(/\+\s*Bebida/gi, '+ Agua sin Gas').replace(/\+\s*Agua(?!\s*sin\s*Gas)/gi, '+ Agua sin Gas')
    }
    return text
  }

  // Textos y descriptivos de productos adaptados condicionalmente para RV Traslados y Circus Tours
  const productTradName = useMemo(() => {
    return formatProductTitle(store.combo_trad_name, isCircus ? "Sándwich Tradicional" : "Combo Tradicional")
  }, [store.combo_trad_name, isCircus, isWaterIncluded])

  const productTradDesc = useMemo(() => {
    if (isRVTraslados) {
      return "Ciabatta artesanal con jamón cocido, queso, mix de verdes frescos y tomate + Agua mineral 500ml."
    }
    return store.combo_trad_desc
  }, [isRVTraslados, store.combo_trad_desc])

  const productVegName = useMemo(() => {
    return formatProductTitle(store.combo_veg_name, isCircus ? "Sándwich Vegetariano" : "Combo Vegetariano")
  }, [store.combo_veg_name, isCircus, isWaterIncluded])

  const productVegDesc = useMemo(() => {
    if (isRVTraslados) {
      return "Ciabatta artesanal con huevo, queso, mix de verdes y tomate fresco + Agua mineral 500ml."
    }
    return store.combo_veg_desc
  }, [isRVTraslados, store.combo_veg_desc])

  const productSintaccName = useMemo(() => {
    if (isRVTraslados) {
      return "Combo Sin TACC (Apto Celíacos) + Agua sin Gas"
    }
    if (isCircus) {
      return "Sándwich Sin TACC (Apto Celíacos)"
    }
    return formatProductTitle(store.combo_sintacc_name, isCircus ? "Sándwich Sin TACC" : "Combo Sin TACC")
  }, [isRVTraslados, isCircus, store.combo_sintacc_name, isWaterIncluded])

  const productSintaccDesc = useMemo(() => {
    if (isRVTraslados) {
      return "Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten + Agua mineral 500ml. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada)."
    }
    if (isCircus) {
      return "Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada). No incluye bebida."
    }
    return store.combo_sintacc_desc
  }, [isRVTraslados, isCircus, store.combo_sintacc_desc])

  const productSintaccDetailedDesc = useMemo(() => {
    if (isRVTraslados) {
      return `🌾 Opción certificada 100% libre de gluten (Sin TACC):
• Elaboración: Sándwich de jamón cocido y queso en pan tipo brioche sin TACC.
• Bebida: Agua mineral sin gas 500ml.
• Seguridad y Trazabilidad: El producto se entrega termosellado en su paquete original con sello de panadería certificada, garantizando la total ausencia de contaminación cruzada durante el traslado y la logística.

Nota importante sobre el formato: Por estándares bromatológicos y de certificación celíaca, esta vianda cuenta con formato y gramaje individual estándar (a diferencia de nuestras ciabattas tradicionales de gran tamaño), priorizando la máxima seguridad e higiene para el pasajero.`
    }
    if (isCircus) {
      return `🌾 Opción certificada 100% libre de gluten (Sin TACC):
• Elaboración: Sándwich de jamón cocido y queso en pan tipo brioche sin TACC.
• Bebida: Esta opción NO incluye bebida.
• Seguridad y Trazabilidad: El producto se entrega termosellado en su paquete original con sello de panadería certificada, garantizando la total ausencia de contaminación cruzada durante el traslado y la logística.

Nota importante sobre el formato: Por estándares bromatológicos y de certificación celíaca, esta vianda cuenta con formato y gramaje individual estándar (a diferencia de nuestras ciabattas tradicionales de gran tamaño), priorizando la máxima seguridad e higiene para el pasajero.`
    }
    return store.combo_sintacc_desc || undefined
  }, [isRVTraslados, isCircus, store.combo_sintacc_desc])

  const productVeganName = useMemo(() => {
    return formatProductTitle(store.combo_vegan_name, isCircus ? "Sándwich Vegano" : "Combo Vegano")
  }, [store.combo_vegan_name, isCircus, isWaterIncluded])

  const productVeganDesc = useMemo(() => {
    return store.combo_vegan_desc
  }, [store.combo_vegan_desc])

  // Normalize active products list (catalog-driven with automatic legacy fallback)
  const effectiveProducts = useMemo<ResolvedStoreProduct[]>(() => {
    const baseList: ResolvedStoreProduct[] =
      products && products.length > 0
        ? products
        : [
            ...(store.combo_trad_enabled !== false
              ? [{
                  product_id: 'legacy-tradicional',
                  slug: 'legacy-tradicional',
                  name: productTradName,
                  description: productTradDesc || null,
                  category: 'Viandas',
                  price: Number(store.combo_trad_price) || 0,
                  image_url: null,
                  badge: null,
                  sort_order: 10,
                  counts_for_commission: true,
                  legacy_slot: 'tradicional' as const,
                }]
              : []),
            ...(store.combo_veg_enabled !== false
              ? [{
                  product_id: 'legacy-vegetariano',
                  slug: 'legacy-vegetariano',
                  name: productVegName,
                  description: productVegDesc || null,
                  category: 'Viandas',
                  price: Number(store.combo_veg_price) || 0,
                  image_url: null,
                  badge: null,
                  sort_order: 20,
                  counts_for_commission: true,
                  legacy_slot: 'vegetariano' as const,
                }]
              : []),
            ...(store.combo_sintacc_enabled !== false
              ? [{
                  product_id: 'legacy-sintacc',
                  slug: 'legacy-sintacc',
                  name: productSintaccName,
                  description: productSintaccDesc || null,
                  category: 'Viandas',
                  price: Number(store.combo_sintacc_price) || 0,
                  image_url: (isRVTraslados || isCircus) ? '/images/sintacc_packaged.jpg' : null,
                  badge: 'Apto Celíacos',
                  sort_order: 30,
                  counts_for_commission: true,
                  legacy_slot: 'sintacc' as const,
                }]
              : []),
            ...(store.combo_vegan_enabled !== false
              ? [{
                  product_id: 'legacy-vegano',
                  slug: 'legacy-vegano',
                  name: productVeganName,
                  description: productVeganDesc || null,
                  category: 'Viandas',
                  price: Number(store.combo_vegan_price) || 0,
                  image_url: null,
                  badge: null,
                  sort_order: 40,
                  counts_for_commission: true,
                  legacy_slot: 'vegano' as const,
                }]
              : []),
          ]

    // Apply RV / Circus tailored copy for legacy vianda slots while preserving uploaded photos & badges
    return baseList.map((item) => {
      if (item.legacy_slot === 'tradicional') {
        return {
          ...item,
          name: formatProductTitle(item.name || store.combo_trad_name, isCircus ? 'Sándwich Tradicional' : 'Combo Tradicional'),
          description: isRVTraslados
            ? 'Ciabatta artesanal con jamón cocido, queso, mix de verdes frescos y tomate + Agua mineral 500ml.'
            : (item.description || store.combo_trad_desc || null),
        }
      }
      if (item.legacy_slot === 'vegetariano') {
        return {
          ...item,
          name: formatProductTitle(item.name || store.combo_veg_name, isCircus ? 'Sándwich Vegetariano' : 'Combo Vegetariano'),
          description: isRVTraslados
            ? 'Ciabatta artesanal con huevo, queso, mix de verdes y tomate fresco + Agua mineral 500ml.'
            : (item.description || store.combo_veg_desc || null),
        }
      }
      if (item.legacy_slot === 'sintacc') {
        return {
          ...item,
          name: isRVTraslados
            ? 'Combo Sin TACC (Apto Celíacos) + Agua sin Gas'
            : isCircus
              ? 'Sándwich Sin TACC (Apto Celíacos)'
              : formatProductTitle(item.name || store.combo_sintacc_name, 'Combo Sin TACC'),
          description: isRVTraslados
            ? 'Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten + Agua mineral 500ml. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada).'
            : isCircus
              ? 'Sándwich individual de jamón y queso en pan tipo brioche suave libre de gluten. Envasado y sellado en origen por cuadra certificada (garantía 100% libre de contaminación cruzada). No incluye bebida.'
              : (item.description || store.combo_sintacc_desc || null),
          image_url: item.image_url || ((isRVTraslados || isCircus) ? '/images/sintacc_packaged.jpg' : null),
          badge: item.badge || 'Apto Celíacos',
        }
      }
      if (item.legacy_slot === 'vegano') {
        return {
          ...item,
          name: formatProductTitle(item.name || store.combo_vegan_name, isCircus ? 'Sándwich Vegano' : 'Combo Vegano'),
          description: item.description || store.combo_vegan_desc || null,
        }
      }
      return item
    })
  }, [products, store, isRVTraslados, isCircus, isWaterIncluded, productTradName, productTradDesc, productVegName, productVegDesc, productSintaccName, productSintaccDesc, productVeganName, productVeganDesc])

  const viandaProducts = useMemo(
    () => effectiveProducts.filter((p) => p.category === 'Viandas' || Boolean(p.legacy_slot)),
    [effectiveProducts]
  )

  const extraCategories = useMemo(() => {
    const extras = effectiveProducts.filter((p) => p.category !== 'Viandas' && !p.legacy_slot)
    const grouped: Record<string, ResolvedStoreProduct[]> = {}
    extras.forEach((p) => {
      const cat = p.category || 'Extras'
      if (!grouped[cat]) grouped[cat] = []
      grouped[cat].push(p)
    })
    return Object.entries(grouped)
  }, [effectiveProducts])

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const updateQuantity = (productId: string, delta: number) => {
    setQuantities(prev => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + delta)
    }))
  }

  const selectedItems = useMemo(() => {
    return effectiveProducts
      .map(p => ({ ...p, qty: quantities[p.product_id] || 0 }))
      .filter(p => p.qty > 0)
  }, [effectiveProducts, quantities])

  const total = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.qty * (Number(item.price) || 0), 0),
    [selectedItems]
  )

  const totalItems = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.qty, 0),
    [selectedItems]
  )

  const primaryVianda = useMemo(
    () => viandaProducts.find((p) => p.legacy_slot === 'tradicional') || viandaProducts[0] || null,
    [viandaProducts]
  )

  const vegVianda = useMemo(
    () => viandaProducts.find((p) => p.legacy_slot === 'vegetariano') || null,
    [viandaProducts]
  )

  const selectedViandas = useMemo(
    () => selectedItems.filter((p) => p.category === 'Viandas' || Boolean(p.legacy_slot)),
    [selectedItems]
  )

  const totalViandasSelected = useMemo(
    () => selectedViandas.reduce((sum, item) => sum + item.qty, 0),
    [selectedViandas]
  )

  // Target vianda for Pack x2 / Pack x4: if user already picked a single flavor (e.g. Veg), scale that one; else primary (Tradicional)
  const packTargetVianda = useMemo(() => {
    if (selectedViandas.length === 1) return selectedViandas[0]
    return primaryVianda
  }, [selectedViandas, primaryVianda])

  const applyQuickPack = (packSize: 2 | 4) => {
    if (!packTargetVianda) return
    setQuantities((prev) => {
      const next: Record<string, number> = {}
      // Keep any extras already in cart
      effectiveProducts.forEach((p) => {
        const isVianda = p.category === 'Viandas' || Boolean(p.legacy_slot)
        if (!isVianda && (prev[p.product_id] || 0) > 0) {
          next[p.product_id] = prev[p.product_id]
        }
      })
      next[packTargetVianda.product_id] = packSize
      return next
    })
  }

  const applyMixPack2 = () => {
    if (!primaryVianda || !vegVianda) return
    setQuantities((prev) => {
      const next: Record<string, number> = {}
      effectiveProducts.forEach((p) => {
        const isVianda = p.category === 'Viandas' || Boolean(p.legacy_slot)
        if (!isVianda && (prev[p.product_id] || 0) > 0) {
          next[p.product_id] = prev[p.product_id]
        }
      })
      next[primaryVianda.product_id] = 1
      next[vegVianda.product_id] = 1
      return next
    })
  }

  const isPack2Active =
    Boolean(packTargetVianda) &&
    totalViandasSelected === 2 &&
    selectedViandas.length === 1 &&
    selectedViandas[0].product_id === packTargetVianda?.product_id

  const isPackMix2Active =
    Boolean(primaryVianda && vegVianda) &&
    totalViandasSelected === 2 &&
    selectedViandas.length === 2 &&
    (quantities[primaryVianda!.product_id] || 0) === 1 &&
    (quantities[vegVianda!.product_id] || 0) === 1

  const isPack4Active =
    Boolean(packTargetVianda) &&
    totalViandasSelected === 4 &&
    selectedViandas.length === 1 &&
    selectedViandas[0].product_id === packTargetVianda?.product_id

  const renderQuickPackStrip = (compact = false) => {
    if (!packTargetVianda) return null
    const unitPrice = Number(packTargetVianda.price) || 0
    const mixPrice = primaryVianda && vegVianda ? (Number(primaryVianda.price) || 0) + (Number(vegVianda.price) || 0) : 0
    const targetShortName =
      packTargetVianda.legacy_slot === 'vegetariano'
        ? 'Veg'
        : packTargetVianda.legacy_slot === 'sintacc'
          ? 'Sin TACC'
          : packTargetVianda.legacy_slot === 'vegano'
            ? 'Vegano'
            : 'Tradicional'

    return (
      <div className={`rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/80 ${compact ? 'p-3 space-y-2' : 'p-3.5 sm:p-4 space-y-2.5'} shadow-2xs`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm shrink-0">⚡</span>
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-900 truncate">
              {totalViandasSelected === 1 ? '¿Viajás acompañado? Sumá en 1 toque' : 'Packs Rápidos para Compartir'}
            </span>
          </div>
          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100/80 px-2 py-0.5 rounded-full shrink-0">
            Más elegido
          </span>
        </div>

        <div className={`grid ${vegVianda && !compact ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
          <button
            type="button"
            onClick={() => applyQuickPack(2)}
            className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 ${
              isPack2Active
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                : 'bg-white hover:bg-indigo-50/70 text-slate-800 border-indigo-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-black uppercase tracking-tight">Pack x2</span>
              {isPack2Active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
            </div>
            <div className={`text-[10px] font-semibold truncate ${isPack2Active ? 'text-indigo-100' : 'text-slate-500'}`}>
              2x {targetShortName}
            </div>
            <div className={`text-xs font-black mt-0.5 ${isPack2Active ? 'text-white' : 'text-indigo-700'}`}>
              {formatPrice(unitPrice * 2)}
            </div>
          </button>

          {vegVianda && !compact && (
            <button
              type="button"
              onClick={applyMixPack2}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 ${
                isPackMix2Active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                  : 'bg-white hover:bg-emerald-50/70 text-slate-800 border-emerald-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black uppercase tracking-tight">Mix x2</span>
                {isPackMix2Active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </div>
              <div className={`text-[10px] font-semibold truncate ${isPackMix2Active ? 'text-emerald-100' : 'text-slate-500'}`}>
                1 Trad + 1 Veg
              </div>
              <div className={`text-xs font-black mt-0.5 ${isPackMix2Active ? 'text-white' : 'text-emerald-700'}`}>
                {formatPrice(mixPrice)}
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => applyQuickPack(4)}
            className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-95 ${
              isPack4Active
                ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/20'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-black uppercase tracking-tight">Pack x4</span>
              {isPack4Active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
            </div>
            <div className={`text-[10px] font-semibold truncate ${isPack4Active ? 'text-slate-300' : 'text-slate-500'}`}>
              4x {targetShortName}
            </div>
            <div className={`text-xs font-black mt-0.5 ${isPack4Active ? 'text-amber-300' : 'text-slate-900'}`}>
              {formatPrice(unitPrice * 4)}
            </div>
          </button>
        </div>
      </div>
    )
  }

  // Validation checks: allows viandas, viandas + extras, OR extras-only purchases!
  const isTotalSelected = totalItems > 0 && total > 0
  const isFormFilled = formData.fullName.trim() !== '' && formData.email.trim() !== '' && formData.phone.trim() !== '' && formData.travelDate !== '' && formData.busIdentifier !== ''
  const isValid = isTotalSelected && isFormFilled

  const handlePay = async () => {
    if (!isValid || isLoading) return
    setIsLoading(true)

    try {
      const response = await fetch('/api/mercadopago/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId: store.id,
          storeSlug: store.slug,
          storeTitle: store.title,
          formData: {
            fullName: formData.fullName.trim(),
            email: formData.email.toLowerCase().trim(),
            phone: formData.phone.trim(),
            travelDate: formData.travelDate,
            busIdentifier: formData.busIdentifier || null,
          },
          cartItems: selectedItems.map(item => ({
            product_id: item.product_id,
            name: item.name,
            category: item.category,
            qty: item.qty,
            unit_price: Number(item.price) || 0,
            legacy_slot: item.legacy_slot,
            counts_for_commission: item.counts_for_commission,
          })),
        })
      })

      const mpData = await response.json()
      const redirectUrl = mpData.initPoint || mpData.sandboxInitPoint

      if (response.ok && redirectUrl) {
        window.location.href = redirectUrl
      } else {
        throw new Error(mpData.error || 'No se pudo obtener el link de pago de Mercado Pago')
      }

    } catch (error: any) {
      console.error('Error creating order:', error)
      alert(`Error al procesar el pedido: ${error.message || 'Intente nuevamente'}`)
      setIsLoading(false)
    }
  }

  const renderProductCard = (product: ResolvedStoreProduct) => {
    const qty = quantities[product.product_id] || 0
    const isSinTacc = product.legacy_slot === 'sintacc'
    const iconMeta =
      (product.legacy_slot && COMBO_ICONS[product.legacy_slot]) ||
      COMBO_ICONS[product.category] ||
      COMBO_ICONS.default

    const detailedDesc = isSinTacc ? productSintaccDetailedDesc : product.description || undefined
    const infoText = detailedDesc || product.description || undefined
    const primaryImage = product.image_url || undefined
    const secondaryImage = isSinTacc && (isRVTraslados || isCircus) ? '/images/sintacc_plate.jpg' : undefined

    const openModal = () => {
      if (!infoText && !primaryImage) return
      setActiveModalImageTab('packaged')
      setShowInfoModal({
        title: product.name,
        desc: infoText || product.name,
        primaryImage,
        secondaryImage,
        isSinTacc,
      })
    }

    return (
      <div
        key={product.product_id}
        className={`bg-white rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 flex flex-col justify-between ${
          qty > 0
            ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
            : 'border-slate-200 shadow-sm hover:shadow'
        }`}
      >
        <div>
          {primaryImage ? (
            <div
              onClick={openModal}
              className="relative w-full h-32 sm:h-36 rounded-xl overflow-hidden mb-2.5 border border-slate-200/90 bg-slate-50 group cursor-pointer shadow-2xs flex items-center justify-center"
            >
              <img
                src={primaryImage}
                alt={product.name}
                className={`w-full h-full ${isSinTacc && primaryImage.startsWith('/images/') ? 'object-contain p-1.5' : 'object-cover'} group-hover:scale-105 transition-transform duration-300`}
              />
              {product.badge && (
                <span className="absolute bottom-1.5 left-1.5 text-[9px] font-black uppercase tracking-wider bg-white/95 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200/80 shadow-2xs">
                  {product.badge}
                </span>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  openModal()
                }}
                className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-white text-slate-700 p-1 rounded-full shadow-xs border border-slate-200/60 transition cursor-pointer"
                title="Ver foto y detalle"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <span className={`text-xl p-2.5 rounded-xl border ${iconMeta.bg}`}>
                  {iconMeta.emoji}
                </span>
                {product.badge && (
                  <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-200/80">
                    {product.badge}
                  </span>
                )}
              </div>
              {infoText && (
                <button
                  type="button"
                  onClick={openModal}
                  className="text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 cursor-pointer transition"
                  title="Ver detalle"
                >
                  <Info className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-[10px] sm:text-xs text-slate-500 mt-1 line-clamp-2 leading-tight">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            {formatPrice(Number(product.price) || 0)}
          </span>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-full border border-slate-200/80">
            {qty > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => updateQuantity(product.product_id, -1)}
                  className="w-7 h-7 rounded-full bg-white text-slate-700 flex items-center justify-center shadow-xs active:bg-slate-200 transition cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-black text-xs sm:text-sm text-slate-900 w-5 text-center">{qty}</span>
              </>
            )}
            <button
              type="button"
              onClick={() => updateQuantity(product.product_id, 1)}
              className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-xs active:bg-indigo-600 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  const renderFormData = () => (
    <div className="space-y-3">
      {/* Fecha & Micro en desplegables filtrados por empresa */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Fecha Viaje *
          </label>
          <select
            value={formData.travelDate}
            onChange={(e) => setFormData(d => ({ ...d, travelDate: e.target.value }))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
          >
            {store.available_dates?.map((date) => (
              <option key={date} value={date}>
                {new Date(date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Micro / Coor *
          </label>
          <select
            value={formData.busIdentifier}
            onChange={(e) => setFormData(d => ({ ...d, busIdentifier: e.target.value }))}
            disabled={busOptions.length === 1 && (busOptions[0] === 'N/A' || busOptions[0] === 'General / A coordinar')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
          >
            {busOptions.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Nombre y Apellido */}
      <div>
        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
          Nombre y Apellido *
        </label>
        <input
          type="text"
          placeholder="Ej: Juan Pérez"
          value={formData.fullName}
          onChange={(e) => setFormData(d => ({ ...d, fullName: e.target.value }))}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition"
        />
      </div>

      {/* Email & Telefono (WhatsApp) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Email *
          </label>
          <input
            type="email"
            placeholder="juan@email.com"
            value={formData.email}
            onChange={(e) => setFormData(d => ({ ...d, email: e.target.value }))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition"
          />
        </div>

        <div>
          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
            Teléfono (WhatsApp) *
          </label>
          <input
            type="tel"
            placeholder="11 1234-5678"
            value={formData.phone}
            onChange={(e) => setFormData(d => ({ ...d, phone: e.target.value }))}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition"
          />
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-28 lg:pb-12 font-sans">
      
      {/* PEDIDOSYA CLEAN RESPONSIVE HEADER */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-3.5 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hidden sm:block">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 block leading-tight">
                Viandas Oficiales para el Viaje
              </span>
              <h1 className="text-base lg:text-lg font-black italic tracking-tight text-slate-900 uppercase">
                {store.title}
              </h1>
            </div>
          </div>
          
          {store.subtitle && (
            <span className="text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full">
              {store.subtitle}
            </span>
          )}
        </div>
      </header>

      {/* RESPONSIVE LAYOUT CONTAINER */}
      <div className="max-w-6xl mx-auto p-4 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: MENU & PROMO BANNER (7 COLUMNS ON DESKTOP) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* BANNER PROMO */}
            <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-950 rounded-2xl p-5 text-white shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-300 block">
                  {isCircus || !isWaterIncluded ? "Sándwich Oficial de Regreso" : "Combo Oficial de Regreso"}
                </span>
                <h2 className="text-base sm:text-lg font-black uppercase italic">
                  {isWaterIncluded ? "Sándwich en Ciabatta + Agua Mineral" : "Sándwich Artesanal en Ciabatta"}
                </h2>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Reservá tu vianda para el viaje de regreso con confirmación inmediata.
                </p>
              </div>
              <Sparkles className="w-8 h-8 text-amber-400 shrink-0 ml-3 hidden sm:block" />
            </div>

            {/* CIABATTA PHOTO SHOWCASE */}
            <div className="relative rounded-2xl overflow-hidden shadow-md border border-slate-200/90 group bg-slate-100">
              <img 
                src="/images/ciabatta_combo.jpg" 
                alt={isWaterIncluded ? "Combo Ciabatta + Agua Mineral" : "Sándwich en Ciabatta Artesanal"} 
                className="w-full h-48 sm:h-64 md:h-72 object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end p-4">
                <div className="text-white">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500 text-white px-2.5 py-0.5 rounded-full shadow-xs">
                    Elaboración Fresca del Día
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-slate-100 mt-1">
                    {isWaterIncluded 
                      ? "Pan Ciabatta artesanal crocante, fiambre premium, vegetales frescos y agua mineral 500ml"
                      : "Pan Ciabatta artesanal crocante de manteca, fiambre premium y vegetales frescos del día"}
                  </p>
                </div>
              </div>
            </div>

            {/* RESUMEN DE OPCIONES DE MENÚ (RV TRASLADOS Y CIRCUS TOURS) */}
            {(isRVTraslados || isCircus) && (
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <span className="text-base">📋</span>
                  <h3 className="font-extrabold uppercase tracking-wider text-xs sm:text-sm text-slate-900">
                    Resumen de Opciones de Menú
                  </h3>
                </div>
                <div className="space-y-2 text-xs text-slate-700 leading-relaxed font-medium">
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">🥖</span>
                    <p>
                      <strong className="text-slate-900 font-bold">Tradicional:</strong> {isCircus 
                        ? 'Sándwich individual en ciabatta artesanal con jamón cocido, queso y vegetales frescos. (No incluye bebida).' 
                        : 'Ciabatta artesanal con jamón cocido, queso, mix de verdes frescos y tomate + Agua mineral 500ml.'}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">🥑</span>
                    <p>
                      <strong className="text-slate-900 font-bold">Vegetariano:</strong> {isCircus 
                        ? 'Sándwich individual en ciabatta artesanal con huevo, queso y vegetales frescos. (No incluye bebida).' 
                        : 'Ciabatta artesanal con huevo, queso, mix de verdes y tomate fresco + Agua mineral 500ml.'}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">🌾</span>
                    <p>
                      <strong className="text-slate-900 font-bold">Sin TACC:</strong> {isCircus
                        ? 'Sándwich individual en pan tipo brioche libre de gluten (sellado en origen con certificación). No incluye bebida.'
                        : 'Sándwich individual en pan tipo brioche libre de gluten (sellado en origen con certificación) + Agua mineral 500ml.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* VIANDAS PRINCIPALES */}
            {viandaProducts.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-black uppercase tracking-wider text-xs sm:text-sm text-slate-800">
                    Viandas Principales
                  </h2>
                  <span className="text-xs text-slate-500 font-semibold">
                    {totalItems > 0 ? `${totalItems} seleccionado(s)` : 'Elegí tus ítems'}
                  </span>
                </div>

                {/* Quick Pack x2 / Mix x2 / Pack x4 selector */}
                {renderQuickPackStrip(false)}

                <div className="grid grid-cols-2 gap-3.5">
                  {viandaProducts.map((p) => renderProductCard(p))}
                </div>
              </section>
            )}

            {/* CROSS-SELL: SUMÁ UN EXTRA / POSTRES / SNACKS */}
            {extraCategories.length > 0 && (
              <section className="bg-gradient-to-br from-amber-50/80 via-white to-rose-50/60 rounded-3xl p-4 sm:p-5 border border-amber-200/80 shadow-xs space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full inline-block mb-1">
                      ✨ Tentate para el regreso
                    </span>
                    <h2 className="font-black uppercase tracking-tight text-sm sm:text-base text-slate-900">
                      Sumá un Extra / Postres
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Podés agregarlos junto a tu vianda o pedirlos solos si ya reservaste antes.
                    </p>
                  </div>
                </div>

                {extraCategories.map(([category, items]) => (
                  <div key={category} className="space-y-2.5">
                    <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-600 px-1">
                      {category}
                    </h3>
                    <div className="grid grid-cols-2 gap-3.5">
                      {items.map((p) => renderProductCard(p))}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* MOBILE ONLY: PASSENGER FORM IN LEFT COLUMN */}
            <section className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm lg:hidden space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="font-black uppercase tracking-wider text-xs text-slate-800 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-indigo-600" /> Datos para la Entrega
                </h2>
                {isValid ? (
                  <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completo
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                    Campos obligatorios *
                  </span>
                )}
              </div>
              {/* MOBILE QUICK PACK UPSELL BEFORE CHECKOUT */}
              {totalViandasSelected < 2 && renderQuickPackStrip(true)}

              {renderFormData()}
            </section>

          </div>

          {/* RIGHT COLUMN: DESKTOP STICKY CHECKOUT PANEL (5 COLUMNS ON DESKTOP) */}
          <div className="hidden lg:block lg:col-span-5 space-y-6 sticky top-24">
            
            {/* CHECKOUT CARD */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xl space-y-6">
              
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-black uppercase tracking-wider text-sm text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-indigo-600" /> Datos de Entrega y Pago
                </h2>
                {isValid && (
                  <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Listo
                  </span>
                )}
              </div>

              {/* FORM FIELDS */}
              {renderFormData()}

              {/* ORDER SUMMARY */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <span>Resumen del Pedido</span>
                  <span>{totalItems} ítems</span>
                </div>

                {selectedItems.map((item) => (
                  <div key={item.product_id} className="flex justify-between text-xs font-semibold text-slate-700 gap-2">
                    <span className="truncate">{item.qty}x {item.name}</span>
                    <span className="whitespace-nowrap">{formatPrice(item.qty * (Number(item.price) || 0))}</span>
                  </div>
                ))}

                {/* QUICK PACK UPSELL IN DESKTOP CHECKOUT */}
                {totalViandasSelected < 4 && renderQuickPackStrip(true)}

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-black uppercase text-slate-900">Total a Pagar</span>
                  <span className="text-2xl font-black text-slate-900 tracking-tight">{formatPrice(total)}</span>
                </div>
              </div>

              {/* DESKTOP PAY BUTTON */}
              <button
                type="button"
                onClick={handlePay}
                disabled={!isValid || isLoading}
                className={`w-full py-4 px-6 rounded-2xl font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg ${isValid ? 'bg-sky-500 hover:bg-sky-600 text-white shadow-sky-500/25 active:scale-95' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Conectando con Mercado Pago...
                  </>
                ) : !isTotalSelected ? (
                  "Elegí al menos 1 producto"
                ) : !isFormFilled ? (
                  "Completá tus datos arriba *"
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    Pagar con Mercado Pago
                    <ArrowRight className="w-5 h-5 ml-1" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Pago 100% Seguro procesado por Mercado Pago
              </div>

            </div>

          </div>

        </div>
      </div>

      {/* MOBILE STICKY BOTTOM CHECKOUT BAR (PEDIDOSYA STYLE ON MOBILE) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 p-4 shadow-2xl lg:hidden">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Total ({totalItems} items)
            </span>
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              {formatPrice(total)}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePay}
            disabled={!isValid || isLoading}
            className={`flex-1 py-3.5 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${isValid ? 'bg-sky-500 hover:bg-sky-600 text-white shadow-lg shadow-sky-500/30 active:scale-95' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Conectando...
              </>
            ) : !isTotalSelected ? (
              "Elegí 1 producto"
            ) : !isFormFilled ? (
              "Completá tus datos *"
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                Pagar MP
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* INFO MODAL FOR PRODUCT DETAILS WITH IMAGE GALLERY */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 max-w-lg w-full text-left space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 block">
                  {showInfoModal.isSinTacc ? "Garantía Bromatológica Certificada" : isCircus ? "Detalle del Sándwich" : "Detalle del Menú"}
                </span>
                <h3 className="font-black text-slate-900 text-sm sm:text-base leading-snug">
                  {showInfoModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInfoModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* FOTO SIMPLE PARA PRODUCTOS CON 1 FOTO */}
            {showInfoModal.primaryImage && !showInfoModal.secondaryImage && (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-4/3 flex items-center justify-center">
                <img
                  src={showInfoModal.primaryImage}
                  alt={showInfoModal.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* FOTOS DEL PRODUCTO (GALERÍA 2 TABS PARA SIN TACC) */}
            {showInfoModal.primaryImage && showInfoModal.secondaryImage && (
              <div className="space-y-2">
                {/* TABS DE SELECCIÓN DE VISTA */}
                <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setActiveModalImageTab('packaged')}
                    className={`flex-1 py-1.5 px-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider rounded-lg transition cursor-pointer ${
                      activeModalImageTab === 'packaged'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    1. Envasado Sellado (Garantía)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModalImageTab('plate')}
                    className={`flex-1 py-1.5 px-2 text-[10px] sm:text-[11px] font-black uppercase tracking-wider rounded-lg transition cursor-pointer ${
                      activeModalImageTab === 'plate'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    2. Servido en Plato (Textura)
                  </button>
                </div>

                {/* VISOR DE FOTO */}
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-4/3 flex items-center justify-center">
                  <img
                    src={activeModalImageTab === 'packaged' ? showInfoModal.primaryImage : showInfoModal.secondaryImage}
                    alt={showInfoModal.title}
                    className="w-full h-full object-contain p-2 transition-all duration-300"
                  />
                  <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 backdrop-blur-xs text-white px-3 py-1.5 rounded-xl text-[10px] font-medium leading-tight shadow-md">
                    {activeModalImageTab === 'packaged'
                      ? '🔒 Foto Principal: Envasado y termosellado en origen con oblea "SIN GLUTEN" (0% contaminación cruzada).'
                      : '🍽️ Foto Secundaria: Sándwich servido en pan tipo brioche suave libre de gluten con jamón cocido y queso.'}
                  </div>
                </div>
              </div>
            )}

            {/* TEXTO DESCRIPTIVO */}
            <div className="text-slate-700 text-xs sm:text-sm leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-2xl border border-slate-100 font-medium">
              {showInfoModal.desc}
            </div>

            <button
              type="button"
              onClick={() => setShowInfoModal(null)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
