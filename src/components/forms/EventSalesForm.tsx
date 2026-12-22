"use client";

import { generateAndDownloadSalesPdf, formatDeliveryTimeRange } from '@/lib/pdf-generator';
import React, { useState, useMemo, useEffect, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { supabase as defaultSupabase } from "@/lib/supabase"
import {
  Calculator, Truck, Users, Plus, Trash2, Calendar,
  ClipboardList, MapPin, AlertCircle, CheckCircle2,
  Save, Printer, Loader2, Building2, ChevronDown, ChevronUp,
  ShieldAlert, Unlock, Navigation, ExternalLink, RotateCcw, Sparkles
} from "lucide-react"
import FleetModal from "@/components/forms/FleetModal"
import CoordinatorModal from "@/components/forms/CoordinatorModal"
import LogisticTransitPlanner from "@/components/logistics/LogisticTransitPlanner"
import { syncStockForSaleAction } from "@/app/actions/stock"
import {
  CommercialRuleConfig,
  UnitRuleInput,
  normalizeCommercialRule,
  evaluateCommercialRules,
} from "@/lib/commercial-rules-engine"

interface UnitExtraRow {
  id: string
  product_id?: string | null
  name: string
  category?: string
  qty: number
  unit_price: number
}

interface UnitRecord {
  id: string
  name: string
  vehicle_id: string
  coordinator_id: string
  pax_projected: number | null
  sold: number
  liberated: number
  traditional: number
  vegetarian: number
  vegana: number
  sin_tacc: number
  water: number
  water_manual_override: boolean
  liberated_override: boolean
  exception_note: string
  observations: string
  details: { id: string; category: string; qty: number; obs: string }[]
  extras: UnitExtraRow[]
  isExpanded: boolean
}

interface EventMaster {
  id: string
  event_date: string
  show_name: string
  status: string
  venues?: { name: string; address?: string; meeting_point?: string }
  coordinators?: { id: string; name: string; phone?: string }
  event_projections?: { id: string; company_name: string; projected_pax: number }[]
}

const newUnit = (name: string): UnitRecord => ({
  id: crypto.randomUUID(),
  name,
  vehicle_id: "",
  coordinator_id: "",
  pax_projected: null,
  sold: 0, liberated: 0,
  traditional: 0, vegetarian: 0, vegana: 0, sin_tacc: 0,
  water: 0,
  water_manual_override: false,
  liberated_override: false,
  exception_note: "",
  observations: "", details: [], extras: [], isExpanded: true,
})

export default function EventSalesForm({ initialEventId, initialCompany, commercialRules = [], coordinators: initCoordinators = [], vehicles: initVehicles = [], clients = [] }: any) {
  const supabase = createClient()
  // Master event selection
  const [events, setEvents] = useState<EventMaster[]>([])
  const [selectedEventId, setSelectedEventId] = useState(initialEventId || "")
  const [selectedCompany, setSelectedCompany] = useState(initialCompany || "")
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [userRole, setUserRole] = useState<string>('admin')

  useEffect(() => {
    async function loadRole() {
      try {
        const clientSupabase = createClient()
        const { data: { user } } = await clientSupabase.auth.getUser()
        if (user) {
          setUserRole('admin')
        }
      } catch (e) {
        console.error("Error loading role in EventSalesForm:", e)
      }
    }
    loadRole()
  }, [])

  // Modals state
  const [fleetModal, setFleetModal] = useState(false)
  const [coordModal, setCoordModal] = useState(false)
  const [vehicles, setVehicles] = useState(initVehicles)
  const [coordinators, setCoordinators] = useState(initCoordinators)
  const [catalogExtras, setCatalogExtras] = useState<Array<{ id: string; name: string; category: string; default_price: number }>>([])

  useEffect(() => {
    async function loadExtraCatalog() {
      try {
        const { data } = await supabase
          .from('store_catalog_products')
          .select('id, name, category, default_price')
          .is('legacy_slot', null)
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
        if (data) setCatalogExtras(data as any[])
      } catch {
        // Ignore if migration 039 isn't applied yet
      }
    }
    loadExtraCatalog()
  }, [])

  // Quick Add Company to Event State
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false)
  const [newCompanyInput, setNewCompanyInput] = useState("")
  const [newPaxInput, setNewPaxInput] = useState(50)
  const [addingCompanyLoading, setAddingCompanyLoading] = useState(false)

  const handleAddCompanyToEvent = async () => {
    if (!selectedEventId || !newCompanyInput.trim()) return
    setAddingCompanyLoading(true)

    try {
      const companyName = newCompanyInput.trim()
      const pax = Number(newPaxInput) || 50

      // 1. Insert projection row into DB
      const { data: newProj, error } = await supabase
        .from('event_projections')
        .insert([{
          event_id: selectedEventId,
          company_name: companyName,
          projected_pax: pax
        }])
        .select()
        .single()

      if (error) throw error

      // 2. Update local state
      setEvents(prev => prev.map(e => {
        if (e.id !== selectedEventId) return e
        const existing = e.event_projections || []
        if (existing.some(p => p.company_name?.toLowerCase() === companyName.toLowerCase())) return e
        return {
          ...e,
          event_projections: [...existing, { id: newProj.id, company_name: companyName, projected_pax: pax }]
        }
      }))

      // 3. Select newly added company
      setSelectedCompany(companyName)
      setShowAddCompanyModal(false)
      setMessage({ type: 'success', text: `¡Empresa ${companyName} vinculada al evento con ${pax} pax!` })
    } catch (err: any) {
      console.error("Error al agregar empresa al evento:", err)
      alert("Error al agregar la empresa al evento: " + (err.message || 'Error desconocido'))
    } finally {
      setAddingCompanyLoading(false)
    }
  }

  // Edición en caliente
  const [savedHeaderId, setSavedHeaderId] = useState<string | null>(null)
  const [isFetchingData, setIsFetchingData] = useState(false)
  const [onlineSalesData, setOnlineSalesData] = useState<any>(null)

  // Form state
  const [skipStock, setSkipStock] = useState(false)
  const [deliveryTime, setDeliveryTime] = useState("22:00")
  const [deliveryPoint, setDeliveryPoint] = useState("")
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [showTransitPlanner, setShowTransitPlanner] = useState(false)
  const [units, setUnits] = useState<UnitRecord[]>([newUnit("Micro 1")])
  const [paxOverride, setPaxOverride] = useState<number | null>(null)
  const [allowCommercialOverride, setAllowCommercialOverride] = useState(false)
  const [recipeNameMap, setRecipeNameMap] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load events_master on mount
  useEffect(() => {
    supabase
      .from("events_master")
      .select("*, venues(name, address, meeting_point), coordinators(id, name, phone), event_projections(id, company_name, projected_pax)")
      .order("event_date", { ascending: true }) // Chronological order
      .then(({ data }) => {
        setEvents(data || [])
        setLoadingEvents(false)
      })
    supabase.from("recetas").select("id, nombre").then(({ data }) => {
      const map: Record<string, string> = {}
      data?.forEach((r: any) => { map[r.id] = r.nombre })
      setRecipeNameMap(map)
    })
  }, [])

  const today = useMemo(() => {
    const d = new Date()
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }, [])

  // --- Derived Data ---
  const selectableEvents = useMemo(() => {
    if (skipStock) {
      // Historical mode: Show past events
      return events.filter(e => e.event_date < today)
    } else {
      // Normal mode: Show today + future events with specific active statuses
      const activeStatuses = ["pendiente", "confirmado", "proyectado", "Pendiente", "Confirmado"]
      return events.filter(e => e.event_date >= today && activeStatuses.includes(e.status))
    }
  }, [events, skipStock, today])

  const selectedEvent = useMemo(() => events.find(e => e.id === selectedEventId) || null, [events, selectedEventId])
  const availableCompanies = useMemo(() => selectedEvent?.event_projections?.map(p => p.company_name) || [], [selectedEvent])
  const projectedPax = useMemo(() => selectedEvent?.event_projections?.find(p => p.company_name === selectedCompany)?.projected_pax || 0, [selectedEvent, selectedCompany])

  // Pre-populate delivery point from venue or existing header
  useEffect(() => {
    if (!savedHeaderId) {
      if (selectedEvent?.venues?.meeting_point) {
        setDeliveryPoint(selectedEvent.venues.meeting_point)
      } else if (selectedEvent?.venues?.name) {
        setDeliveryPoint(selectedEvent.venues.name)
      }
      if (selectedEvent?.venues?.address) {
        setDeliveryAddress(selectedEvent.venues.address)
      }
    }
  }, [selectedEvent, savedHeaderId])

  // Reset company when event changes IF it wasn't pre-filled by link
  useEffect(() => {
    if (initialEventId === selectedEventId && initialCompany) return
    setSelectedCompany("")
  }, [selectedEventId])

  
  const matchCoordinatorByBusName = (bName: string) => {
    if (!bName) return ""
    const cleanB = bName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
    
    // 1. Try matching with company coordinators first
    const companyCoords = (coordinators || []).filter((c: any) => 
      !selectedCompany || c.company?.toLowerCase().trim() === selectedCompany.toLowerCase().trim()
    )
    
    // Exact or partial name match
    const match = companyCoords.find((c: any) => {
      const cleanC = (c.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
      return cleanB === cleanC || cleanB.includes(cleanC) || cleanC.includes(cleanB)
    })
    if (match) return match.id

    // 2. Fallback: try matching across all coordinators
    const anyMatch = (coordinators || []).find((c: any) => {
      const cleanC = (c.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
      return cleanB === cleanC || cleanB.includes(cleanC) || cleanC.includes(cleanB)
    })
    return anyMatch?.id || ""
  }

  // --- Commercial Rule (Centralized from Supabase `commercial_rules` via hybrid engine) ---
  const activeRule: CommercialRuleConfig | null = useMemo(() => {
    if (!selectedCompany) return null
    const cRecord = clients.find((c: any) => c.name?.toLowerCase().trim() === selectedCompany?.toLowerCase().trim())
    const cRule = commercialRules.find((r: any) =>
      (r.client_id && r.client_id === cRecord?.id) ||
      (r.company_name?.toLowerCase().trim() === selectedCompany?.toLowerCase().trim())
    )
    if (!cRule && !cRecord) {
      return normalizeCommercialRule({ noRuleFound: true }, undefined, selectedCompany)
    }
    return normalizeCommercialRule(cRule || null, cRecord, selectedCompany)
  }, [selectedCompany, commercialRules, clients])

  const buildUnitRuleInputs = useCallback((list: UnitRecord[]): UnitRuleInput[] => {
    return list.map((u) => {
      const veh = vehicles.find((v: any) => v.id === u.vehicle_id)
      return {
        id: u.id,
        name: u.name,
        sold: Number(u.sold) || 0,
        liberated: Number(u.liberated) || 0,
        traditional: Number(u.traditional) || 0,
        vegetarian: Number(u.vegetarian) || 0,
        vegana: Number(u.vegana) || 0,
        sin_tacc: Number(u.sin_tacc) || 0,
        water: Number(u.water) || 0,
        pax_projected: u.pax_projected != null && Number(u.pax_projected) > 0 ? Number(u.pax_projected) : null,
        vehicle_type: veh?.vehicle_type || null,
        vehicle_name: veh?.internal_name || u.name,
        water_manual_override: Boolean(u.water_manual_override),
        liberated_override: Boolean(u.liberated_override),
        exception_note: u.exception_note || "",
        extras: (u.extras || []).map((ex) => ({ qty: Number(ex.qty) || 0, unit_price: Number(ex.unit_price) || 0 })),
      }
    })
  }, [vehicles])

  const applyOnlineSalesToUnits = (salesInfo: any, fallbackAssignedBuses: any[] = []) => {
    if (!salesInfo || !salesInfo.ordersByBus) return

    const busKeys = Object.keys(salesInfo.ordersByBus)
    if (busKeys.length === 0) return

    const pax = paxOverride !== null ? paxOverride : (projectedPax || 0)

    setUnits(prevUnits => {
      const draftUnits: UnitRecord[] = busKeys.map((busName, idx) => {
        const b = salesInfo.ordersByBus[busName]
        const totalViandas = (b.trad || 0) + (b.veg || 0) + (b.vegan || 0) + (b.st || 0)

        // Match existing unit by exact/normalized name if it was already configured
        const matchedByName = prevUnits.find(u => u.name?.trim().toLowerCase() === busName?.trim().toLowerCase())
        const existingU = matchedByName || (prevUnits.length === busKeys.length ? prevUnits[idx] : null)
        const fallbackBus = fallbackAssignedBuses[idx]

        const autoMatchedCoordId = matchCoordinatorByBusName(busName)
        const vId = existingU?.vehicle_id || fallbackBus?.vehicle_id || ""
        const cId = (existingU && matchedByName ? existingU.coordinator_id : "") || autoMatchedCoordId || fallbackBus?.coordinator_id || ""
        const libCount = existingU?.liberated ?? 1
        const unitPax = existingU?.pax_projected ?? (fallbackBus?.pax_projected != null ? Number(fallbackBus.pax_projected) : null)

        return {
          id: existingU?.id || crypto.randomUUID(),
          name: busName || existingU?.name || `Micro ${idx + 1}`,
          vehicle_id: vId,
          coordinator_id: cId,
          pax_projected: unitPax,
          sold: totalViandas,
          liberated: libCount,
          traditional: b.trad || 0,
          vegetarian: b.veg || 0,
          vegana: b.vegan || 0,
          sin_tacc: b.st || 0,
          water: existingU?.water_manual_override ? existingU.water : 0,
          water_manual_override: Boolean(existingU?.water_manual_override),
          liberated_override: Boolean(existingU?.liberated_override),
          exception_note: existingU?.exception_note || "",
          observations: `Importado de Tienda Online (${salesInfo.totalOrders} pedidos)`,
          details: existingU?.details || [],
          extras: (b.extras || []).map((ex: any) => ({
            id: crypto.randomUUID(),
            product_id: ex.product_id || null,
            name: ex.name,
            category: ex.category || 'Extras',
            qty: Number(ex.qty) || 0,
            unit_price: Number(ex.unit_price) || 0,
          })),
          isExpanded: true
        }
      })

      // Compute suggested water via hybrid engine without overwriting manual courtesies
      const evaluated = evaluateCommercialRules({
        rule: activeRule,
        globalPax: pax,
        units: buildUnitRuleInputs(draftUnits),
        selectedEventId,
        selectedCompany,
        allowGlobalOverride: allowCommercialOverride,
      })

      return draftUnits.map((u) => {
        if (u.water_manual_override) return u
        const uEval = evaluated.unitEvaluations[u.id]
        return { ...u, water: uEval ? uEval.suggestedWater : u.water }
      })
    })

    const extrasSuffix = salesInfo.totalExtrasQty > 0 ? ` y ${salesInfo.totalExtrasQty} extra(s)/postre(s)` : ''
    setMessage({
      type: 'success',
      text: `¡Se importaron con éxito ${salesInfo.totalViandas} viandas${extrasSuffix} desde la Tienda Online asignando a cada coordinador según su micro!`
    })
  }

  // Auto-fetch data para Edición en Caliente
  useEffect(() => {
    const fetchExistingSale = async () => {
      if (!selectedEventId || !selectedCompany) {
        setSavedHeaderId(null)
        setOnlineSalesData(null)
        setUnits([newUnit("Micro 1")])
        return
      }

      setIsFetchingData(true)
      try {
        // 1. FETCH ASIGNACIONES LOGISTICAS PLANIFICADAS ANTES QUE NADA
        const cRecord = clients.find((c: any) => c.name?.toLowerCase() === selectedCompany.toLowerCase())
        let assignedBuses: any[] = []
        if (cRecord?.id) {
           const { data: ab } = await supabase
             .from('event_bus_assignments')
             .select('*')
             .eq('event_id', selectedEventId)
             .eq('client_id', cRecord.id)
           if (ab) assignedBuses = ab
        }

        // 2. FETCH ONLINE STORE ORDERS FOR THIS EVENT & COMPANY (Resilient multi-store search)
        let detectedOnlineSales: any = null
        try {
          const { data: stores } = await supabase
            .from('online_store_events')
            .select('id, title, slug')
            .eq('event_master_id', selectedEventId)

          const cleanSelected = (selectedCompany || '').toLowerCase().trim().normalize('NFD').replace(/[̀-ͯ]/g, '')
          const matchedStores = (stores || []).filter(s => {
            const sTitle = (s.title || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
            const sSlug = (s.slug || '').toLowerCase()
            const sClean = cleanSelected.replace(/[^a-z0-9]/g, '')
            const sSlugComp = cleanSelected.replace(/\s+/g, '-')
            return sTitle.includes(cleanSelected) || sSlug.includes(sSlugComp) || (sClean && sSlug.includes(sClean))
          })

          const storeIds = matchedStores.map(s => s.id)

          if (storeIds.length > 0) {
            const { data: oOrders } = await supabase
              .from('online_orders')
              .select('*, online_customers(*)')
              .in('store_event_id', storeIds)
              .eq('status', 'paid')
              .order('created_at', { ascending: true })

            if (oOrders && oOrders.length > 0) {
              const ordersByBus: Record<string, {
                trad: number; veg: number; vegan: number; st: number; total: number;
                extrasMap: Record<string, { product_id?: string | null; name: string; category: string; qty: number; unit_price: number }>;
                extras: Array<{ product_id?: string | null; name: string; category: string; qty: number; unit_price: number }>;
              }> = {}
              let trad = 0, veg = 0, vegan = 0, st = 0
              let totalExtrasQty = 0
              let totalExtrasAmount = 0

              oOrders.forEach(o => {
                const rawBus = o.bus_identifier?.trim()
                const bName = (!rawBus || rawBus.toUpperCase() === 'N/A' || rawBus === '') ? "Micro 1" : rawBus
                if (!ordersByBus[bName]) {
                  ordersByBus[bName] = { trad: 0, veg: 0, vegan: 0, st: 0, total: 0, extrasMap: {}, extras: [] }
                }
                const t = Number(o.qty_tradicional) || 0
                const v = Number(o.qty_vegetariano) || 0
                const vg = Number(o.qty_vegano) || 0
                const s = Number(o.qty_sintacc) || 0
                
                ordersByBus[bName].trad += t
                ordersByBus[bName].veg += v
                ordersByBus[bName].vegan += vg
                ordersByBus[bName].st += s
                ordersByBus[bName].total += (t + v + vg + s)

                trad += t
                veg += v
                vegan += vg
                st += s

                // Aggregate non-legacy extras from items_breakdown without touching viandas/sold
                const breakdown = Array.isArray(o.items_breakdown) ? o.items_breakdown : []
                breakdown.forEach((item: any) => {
                  if (item.legacy_slot) return
                  const q = Number(item.qty) || 0
                  if (q <= 0) return
                  const uPrice = Number(item.unit_price) || 0
                  const key = `${item.product_id || item.name}__${uPrice}`
                  if (!ordersByBus[bName].extrasMap[key]) {
                    ordersByBus[bName].extrasMap[key] = {
                      product_id: item.product_id || null,
                      name: item.name || 'Extra',
                      category: item.category || 'Extras',
                      qty: 0,
                      unit_price: uPrice,
                    }
                  }
                  ordersByBus[bName].extrasMap[key].qty += q
                  totalExtrasQty += q
                  totalExtrasAmount += q * uPrice
                })
              })

              Object.values(ordersByBus).forEach(b => {
                b.extras = Object.values(b.extrasMap)
              })

              detectedOnlineSales = {
                storeTitle: matchedStores[0]?.title || selectedCompany,
                totalOrders: oOrders.length,
                totalViandas: trad + veg + vegan + st,
                totalExtrasQty,
                totalExtrasAmount,
                trad, veg, vegan, stacc: st,
                ordersByBus,
                orders: oOrders
              }
              setOnlineSalesData(detectedOnlineSales)
            } else {
              setOnlineSalesData(null)
            }
          } else {
            setOnlineSalesData(null)
          }
        } catch (e) {
          console.error("Error checking online store orders:", e)
        }

        // 3. BUSCAR CABECERA MANUAL EXISTENTE
        const { data: header, error: hErr } = await supabase
          .from('event_sales_headers')
          .select('*')
          .eq('event_master_id', selectedEventId)
          .eq('company_name', selectedCompany)
          .maybeSingle()

        if (hErr) throw hErr

        if (header) {
          setSavedHeaderId(header.id)
          if (header.delivery_time) setDeliveryTime(header.delivery_time)
          if (header.delivery_point) setDeliveryPoint(header.delivery_point)
          if (header.delivery_address) setDeliveryAddress(header.delivery_address)
          if (header.pax_projected) setPaxOverride(header.pax_projected)

          // Buscar Unidades
          const { data: dbUnits, error: uErr } = await supabase
            .from('event_sales_units')
            .select('*')
            .eq('header_id', header.id)
            .order('created_at', { ascending: true })
          
          if (uErr) throw uErr

          if (dbUnits && dbUnits.length > 0) {
            const mappedUnits: UnitRecord[] = dbUnits.map(du => {
              let parsedDetails = []
              try {
                if (du.special_breakdown) {
                  parsedDetails = JSON.parse(du.special_breakdown).map((d: any) => ({
                    id: crypto.randomUUID(),
                    category: d.type,
                    qty: d.qty,
                    obs: d.note
                  }))
                }
              } catch (e) {}

              // Mapear el micro asignado
              let v_id = du.vehicle_id || ""
              let c_id = du.coordinator_id || ""
              let busPax: number | null = du.pax_projected != null && Number(du.pax_projected) > 0 ? Number(du.pax_projected) : null
              if (assignedBuses.length > 0) {
                 const busRecord = assignedBuses.shift()
                 if (!v_id) v_id = busRecord.vehicle_id || ""
                 if (!c_id) c_id = busRecord.coordinator_id || ""
                 if (busPax === null && busRecord.pax_projected != null && Number(busRecord.pax_projected) > 0) {
                   busPax = Number(busRecord.pax_projected)
                 }
              }
              if (!c_id) {
                 c_id = matchCoordinatorByBusName(du.unit_name)
              }

              let parsedExtras: UnitExtraRow[] = []
              try {
                const rawExtras = typeof du.extras_breakdown === 'string'
                  ? JSON.parse(du.extras_breakdown)
                  : du.extras_breakdown
                if (Array.isArray(rawExtras)) {
                  parsedExtras = rawExtras
                    .filter((ex: any) => Number(ex?.qty) > 0)
                    .map((ex: any) => ({
                      id: crypto.randomUUID(),
                      product_id: ex.product_id || null,
                      name: ex.name || 'Extra',
                      category: ex.category || 'Extras',
                      qty: Number(ex.qty) || 0,
                      unit_price: Number(ex.unit_price) || 0,
                    }))
                }
              } catch (e) {}

              return {
                id: crypto.randomUUID(),
                name: du.unit_name || "Micro",
                vehicle_id: v_id,
                coordinator_id: c_id,
                pax_projected: busPax,
                sold: Number(du.sold_qty) || 0,
                liberated: Number(du.liberated_qty) || 0,
                traditional: Number(du.traditional) || 0,
                vegetarian: Number(du.vegetarian) || 0,
                vegana: Number(du.vegana) || 0,
                sin_tacc: Number(du.sin_tacc) || 0,
                water: Number(du.water_qty) || 0,
                water_manual_override: Boolean(du.water_manual_override),
                liberated_override: Boolean(du.liberated_override),
                exception_note: du.exception_note || "",
                observations: du.observations || "",
                details: parsedDetails,
                extras: parsedExtras,
                isExpanded: true
              }
            })
            // Si es una carga histórica (pre-040 donde water_manual_override era null/undefined) y el agua guardada difiere del sugerido, preservarla como cortesía manual para no pisarla al abrir
            const headerPax = Number(header.pax_projected) || projectedPax || 0
            const preCheck = evaluateCommercialRules({
              rule: activeRule,
              globalPax: headerPax,
              units: buildUnitRuleInputs(mappedUnits),
              selectedEventId,
              selectedCompany,
              allowGlobalOverride: false,
            })
            const preservedUnits = mappedUnits.map((u, i) => {
              const rawDu = dbUnits[i]
              if (rawDu && rawDu.water_manual_override == null) {
                const suggested = preCheck.unitEvaluations[u.id]?.suggestedWater
                if (suggested !== undefined && u.water !== suggested) {
                  return { ...u, water_manual_override: true }
                }
              }
              return u
            })
            setUnits(preservedUnits)
          } else {
            if (assignedBuses.length > 0) {
              setUnits(assignedBuses.map((ab, idx) => ({
                ...newUnit(`Micro ${idx + 1}`),
                vehicle_id: ab.vehicle_id || "",
                coordinator_id: ab.coordinator_id || "",
                pax_projected: ab.pax_projected != null && Number(ab.pax_projected) > 0 ? Number(ab.pax_projected) : null,
              })))
            } else {
              setUnits([newUnit("Micro 1")])
            }
          }
        } else {
          // NO HAY CABECERA MANUAL GUARDADA
          setSavedHeaderId(null)
          if (detectedOnlineSales && (detectedOnlineSales.totalViandas > 0 || detectedOnlineSales.totalExtrasQty > 0)) {
            applyOnlineSalesToUnits(detectedOnlineSales, assignedBuses)
          } else if (assignedBuses.length > 0) {
            setUnits(assignedBuses.map((ab, idx) => ({
              ...newUnit(`Micro ${idx + 1}`),
              vehicle_id: ab.vehicle_id || "",
              coordinator_id: ab.coordinator_id || "",
              pax_projected: ab.pax_projected != null && Number(ab.pax_projected) > 0 ? Number(ab.pax_projected) : null,
            })))
          } else {
            setUnits([newUnit("Micro 1")])
          }
          setDeliveryTime("22:00")
        }
      } catch (err: any) {
        console.error("Error cargando venta existente", err)
      } finally {
        setIsFetchingData(false)
      }
    }

    fetchExistingSale()
    setPaxOverride(null)
  }, [selectedEventId, selectedCompany, clients])
  // --- Unit Handlers ---
  const addUnit = () => setUnits(prev => [...prev, newUnit(`Micro ${prev.length + 1}`)])
  const removeUnit = (id: string) => setUnits(prev => prev.length > 1 ? prev.filter(u => u.id !== id) : prev)

  const syncAutoWater = useCallback((list: UnitRecord[]) => {
    const pax = paxOverride !== null ? paxOverride : (projectedPax || 0)
    const evaluated = evaluateCommercialRules({
      rule: activeRule,
      globalPax: pax,
      units: buildUnitRuleInputs(list),
      selectedEventId,
      selectedCompany,
      allowGlobalOverride: allowCommercialOverride,
    })
    return list.map((u) => {
      if (u.water_manual_override) return u
      const suggested = evaluated.unitEvaluations[u.id]?.suggestedWater
      if (suggested !== undefined && u.water !== suggested) {
        return { ...u, water: suggested }
      }
      return u
    })
  }, [activeRule, paxOverride, projectedPax, buildUnitRuleInputs, selectedEventId, selectedCompany, allowCommercialOverride])

  const updateUnit = useCallback((id: string, field: keyof UnitRecord, value: any) => {
    setUnits(prev => {
      const newUnits = prev.map(u => {
        if (u.id !== id) return u
        const updated = { ...u, [field]: value }

        // Auto-logic: If liberated units change, add/subtract from traditional category by default
        if (field === 'liberated') {
          const diff = (Number(value) || 0) - (Number(u.liberated) || 0)
          updated.traditional = Math.max(0, (Number(updated.traditional) || 0) + diff)
        }
        // Manual water edit locks courtesy override so auto-calc never overwrites gifted beverages
        if (field === 'water') {
          updated.water_manual_override = true
        }
        return updated
      })

      if (field === 'sold' || field === 'liberated' || field === 'pax_projected' || field === 'vehicle_id') {
        return syncAutoWater(newUnits)
      }

      return newUnits
    })
  }, [syncAutoWater])

  const resetUnitWaterToAuto = useCallback((id: string) => {
    setUnits(prev => {
      const cleared = prev.map(u => u.id === id ? { ...u, water_manual_override: false } : u)
      return syncAutoWater(cleared)
    })
  }, [syncAutoWater])

  // Recalcular agua automática si cambia la regla o el PAX global (SOLO en unidades sin water_manual_override)
  useEffect(() => {
    if (isFetchingData) return
    setUnits(prev => {
      const synced = syncAutoWater(prev)
      const changed = synced.some((u, idx) => u.water !== prev[idx]?.water)
      return changed ? synced : prev
    })
  }, [activeRule, projectedPax, paxOverride, isFetchingData, syncAutoWater])

  // --- Totals & Validation (Hybrid Engine: Per-Unit + Global) ---
  const totals = useMemo(() => {
    const pax = paxOverride !== null ? paxOverride : (projectedPax || 0)
    return evaluateCommercialRules({
      rule: activeRule,
      globalPax: pax,
      units: buildUnitRuleInputs(units),
      selectedEventId,
      selectedCompany,
      allowGlobalOverride: allowCommercialOverride,
    })
  }, [units, activeRule, projectedPax, paxOverride, selectedEventId, selectedCompany, allowCommercialOverride, buildUnitRuleInputs])

  // --- Save / Update ---
  const saveAll = async () => {
    if (!totals?.allValid) return
    setLoading(true)
    setMessage(null)
    try {
      const payload = {
        event_id: selectedEventId,
        event_master_id: selectedEventId,
        company: selectedCompany,
        company_name: selectedCompany,
        event_date: selectedEvent?.event_date,
        venue: selectedEvent?.venues?.name,
        coordinator_name: selectedEvent?.coordinators?.name,
        delivery_time: deliveryTime,
        delivery_point: deliveryPoint,
        delivery_address: deliveryAddress,
        pax_projected: paxOverride !== null ? paxOverride : projectedPax,
        total_amount: totals.amount
      }

      let headerId = savedHeaderId

      let header
      if (savedHeaderId) {
        const { data, error: hErr } = await supabase
          .from('event_sales_headers')
          .update(payload)
          .eq('id', savedHeaderId)
          .select()
          .single()
        if (hErr) throw hErr
        header = data
      } else {
        const { data, error: hErr } = await supabase
          .from('event_sales_headers')
          .insert([payload])
          .select()
          .single()
        if (hErr) throw hErr
        header = data
      }

      // Sync updated pax_projected to event_projections table in database
      const finalPax = paxOverride !== null ? paxOverride : projectedPax
      if (selectedEventId && selectedCompany) {
        await supabase
          .from('event_projections')
          .update({ projected_pax: finalPax })
          .eq('event_id', selectedEventId)
          .eq('company_name', selectedCompany)
      }

      headerId = header.id

      // LIMPIAR DEPENDENCIAS ANTERIORES SI ESTAMOS ACTUALIZANDO
      if (savedHeaderId) {
         await supabase.from('event_sales_units').delete().eq('header_id', savedHeaderId)
      }

      // SIEMPRE LIMPIAR BUS ASSIGNMENTS VIEJOS (Vengan de planning o de ventas anteriores)
      const validClientRecord = clients.find((c: any) => c.name?.toLowerCase() === selectedCompany?.toLowerCase())
      const cId = validClientRecord?.id
      if (cId) {
         await supabase.from('event_bus_assignments').delete()
           .eq('event_id', selectedEventId)
           .eq('client_id', cId)
      }

      // INSERTAR NUEVAS UNIDADES
      const unitsToInsert = units.map(u => {
        const breakdown = u.details.map(d => ({
          type: d.category,
          qty: d.qty,
          note: d.obs
        }))
        const cleanExtras = (u.extras || [])
          .filter(ex => ex.name?.trim() && Number(ex.qty) > 0)
          .map(ex => ({
            product_id: ex.product_id || null,
            name: ex.name.trim(),
            category: ex.category || 'Extras',
            qty: Number(ex.qty) || 0,
            unit_price: Number(ex.unit_price) || 0,
          }))
        const unitExtrasAmount = cleanExtras.reduce((s, ex) => s + ex.qty * ex.unit_price, 0)
        return {
          header_id: headerId,
          unit_name: u.name,
          vehicle_id: u.vehicle_id || null,
          pax_projected: u.pax_projected != null && Number(u.pax_projected) > 0 ? Number(u.pax_projected) : null,
          sold_qty: u.sold,
          liberated_qty: u.liberated,
          traditional: u.traditional,
          vegetarian: u.vegetarian,
          vegana: u.vegana,
          sin_tacc: u.sin_tacc,
          water_qty: u.water,
          water_manual_override: Boolean(u.water_manual_override),
          liberated_override: Boolean(u.liberated_override),
          exception_note: u.exception_note?.trim() || null,
          special_breakdown: breakdown.length > 0 ? JSON.stringify(breakdown) : null,
          traditional_special: breakdown.filter(b => b.type === 'traditional').reduce((a, b) => a + b.qty, 0),
          vegetarian_special: breakdown.filter(b => b.type === 'vegetarian').reduce((a, b) => a + b.qty, 0),
          vegana_special: breakdown.filter(b => b.type === 'vegana').reduce((a, b) => a + b.qty, 0),
          extras_breakdown: cleanExtras,
          extras_amount: unitExtrasAmount,
          observations: u.observations,
          recipe_trad_id: activeRule?.recipe_trad_id,
          recipe_veg_id: activeRule?.recipe_veg_id,
          recipe_vegan_id: activeRule?.recipe_vegan_id,
          recipe_sintacc_id: activeRule?.recipe_sintacc_id,
          coordinator_id: u.coordinator_id || null
        }
      })

      let { error: uErr } = await supabase.from('event_sales_units').insert(unitsToInsert)
      if (uErr && (
        uErr.message?.includes('pax_projected') ||
        uErr.message?.includes('water_manual_override') ||
        uErr.message?.includes('liberated_override') ||
        uErr.message?.includes('exception_note') ||
        uErr.message?.includes('vehicle_id') ||
        uErr.code === 'PGRST204'
      )) {
        const pre040Units = unitsToInsert.map(({ vehicle_id: _v, pax_projected: _p, water_manual_override: _w, liberated_override: _l, exception_note: _e, ...rest }) => rest)
        const retry040 = await supabase.from('event_sales_units').insert(pre040Units)
        uErr = retry040.error
        if (uErr && uErr.message?.includes('extras_breakdown')) {
          const pre039Units = pre040Units.map(({ extras_breakdown: _eb, extras_amount: _ea, ...rest }) => rest)
          const retry039 = await supabase.from('event_sales_units').insert(pre039Units)
          uErr = retry039.error
        }
      } else if (uErr && uErr.message?.includes('extras_breakdown')) {
        const legacyUnitsToInsert = unitsToInsert.map(({ extras_breakdown: _eb, extras_amount: _ea, ...rest }) => rest)
        const retryRes = await supabase.from('event_sales_units').insert(legacyUnitsToInsert)
        uErr = retryRes.error
      }
      if (uErr) throw uErr

      // DEDUCT STOCK FOR NEW UNITS
      if (headerId && !skipStock) {
         await syncStockForSaleAction(headerId)
      }

      // INSERTAR NUEVA FLOTA
      const busesToSave = units.filter(u => u.vehicle_id || u.coordinator_id).map(u => ({
         event_id: selectedEventId,
         client_id: cId,
         vehicle_id: u.vehicle_id || null,
         coordinator_id: u.coordinator_id || null,
         pax_projected: u.pax_projected != null && Number(u.pax_projected) > 0 ? Number(u.pax_projected) : null,
      }))
      
      if (busesToSave.length > 0 && cId) {
         const { error: bErr } = await supabase.from('event_bus_assignments').insert(busesToSave)
         if (bErr) {
           if (bErr.message?.includes('pax_projected') || bErr.code === 'PGRST204') {
             const legacyBuses = busesToSave.map(({ pax_projected: _p, ...rest }) => rest)
             const { error: bRetryErr } = await supabase.from('event_bus_assignments').insert(legacyBuses)
             if (bRetryErr) throw bRetryErr
           } else {
             throw bErr
           }
         }
      }
      
      // ACTUALIZAR COMISIONES EN EL MAESTRO DE EVENTOS (usando motor híbrido)
      if (activeRule && (Number(activeRule.commission_per_unit) > 0 || totals.commissionAmount > 0)) {
        await supabase
          .from('events_master')
          .update({ commissions_cost: totals.commissionAmount })
          .eq('id', selectedEventId)
      }

      // Persistir estado de edición
      setSavedHeaderId(headerId)
      setMessage({ type: 'success', text: `¡Venta ${savedHeaderId ? 'actualizada' : 'guardada'} para ${selectedCompany}!` })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || "Error al guardar" })
    } finally {
      setLoading(false)
    }
  }

  // --- Delete ---
  const handleDelete = async () => {
    if (!savedHeaderId) return
    const sure = window.confirm(`ATENCIÓN DOBLE SEGURO:\n¿Estás absolutamente seguro de eliminar toda la carga y asignaciones de flota de ${selectedCompany} para este evento? Esta acción no se puede deshacer.`)
    if (!sure) return

    setLoading(true)
    setMessage(null)
    try {
      // 1. Borrar Flota
      const validClientRecord = clients.find((c: any) => c.name?.toLowerCase() === selectedCompany?.toLowerCase())
      if (validClientRecord?.id) {
          await supabase.from('event_bus_assignments').delete()
            .eq('event_id', selectedEventId)
            .eq('client_id', validClientRecord.id)
      }
      
      // 2. Borrar Units primero para que la sincronización calcule consumo deseado = 0
      await supabase.from('event_sales_units').delete().eq('header_id', savedHeaderId)

      // 3. Sincronizar stock (calculará reversión delta total automática)
      await syncStockForSaleAction(savedHeaderId)

      // 4. Borrar Header
      const { error: dErr } = await supabase.from('event_sales_headers').delete().eq('id', savedHeaderId)
      if (dErr) throw dErr

      // Reset
      setSavedHeaderId(null)
      setUnits([newUnit("Micro 1")])
      setDeliveryTime("")
      setMessage({ type: 'success', text: `Carga eliminada por completo.` })
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || "Error al eliminar" })
    } finally {
      setLoading(false)
    }
  }

  // --- PDF Export Controller (Direct Instant Vector Download) ---
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null)

  const handlePrint = async (mode: any = 'all') => {
    const selectedMode: 'all' | 'remito' | 'passengers' = (mode === 'remito' || mode === 'passengers') ? mode : 'all'

    if (!selectedEvent) {
      alert("Por favor selecciona un evento primero.")
      return
    }

    setDownloadingPdf(selectedMode)

    try {
      // Fetch all paid online orders directly from database for absolute certainty
      let onlineOrdersList: any[] = []
      if (selectedEventId && selectedCompany) {
        try {
          const { data: stores } = await supabase
            .from('online_store_events')
            .select('id, title, slug')
            .eq('event_master_id', selectedEventId)

          const cleanSelected = (selectedCompany || '').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          const matchedStores = (stores || []).filter(s => {
            const sTitle = (s.title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            const sSlug = (s.slug || '').toLowerCase()
            const sClean = cleanSelected.replace(/[^a-z0-9]/g, '')
            const sSlugComp = cleanSelected.replace(/\s+/g, '-')
            return sTitle.includes(cleanSelected) || sSlug.includes(sSlugComp) || (sClean && sSlug.includes(sClean))
          })

          const storeIds = matchedStores.map(s => s.id)
          if (storeIds.length > 0) {
            const { data: oOrders } = await supabase
              .from('online_orders')
              .select('*, online_customers(*)')
              .in('store_event_id', storeIds)
              .eq('status', 'paid')
              .order('created_at', { ascending: true })

            if (oOrders) onlineOrdersList = oOrders
          }
        } catch (e) {
          console.error("Error fetching online orders for PDF:", e)
        }
      }

      if (selectedMode === 'passengers' && onlineOrdersList.length === 0) {
        alert(`No se encontraron pedidos online pagados para ${selectedCompany} en este evento.`)
        setDownloadingPdf(null)
        return
      }

      // Generate and trigger direct instant browser download!
      generateAndDownloadSalesPdf({
        mode: selectedMode,
        selectedEvent,
        selectedCompany,
        deliveryTime,
        deliveryPoint,
        units,
        vehicles,
        coordinators,
        onlineOrders: onlineOrdersList
      })
    } catch (err: any) {
      console.error("Error generating PDF:", err)
      alert("Error al generar PDF: " + (err.message || 'Error desconocido'))
    } finally {
      setDownloadingPdf(null)
    }
  }

  return (
    <div className="flex flex-col gap-8 pb-32">

      {/* BANNER DE IMPORTACIÓN DESDE TIENDA ONLINE */}
      {onlineSalesData && (
        <div id="online-sales-import-banner" className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white rounded-[2rem] p-6 shadow-lg shadow-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-white/20 px-2.5 py-0.5 rounded-md">
              🛒 Tienda Online Detectada
            </span>
            <h3 className="text-xl font-black uppercase tracking-tight">
              {onlineSalesData.totalOrders} Pedidos Pagados ({onlineSalesData.totalViandas} Viandas{onlineSalesData.totalExtrasQty > 0 ? ` + ${onlineSalesData.totalExtrasQty} Extras` : ''})
            </h3>
            <p className="text-xs font-semibold text-white/90">
              Desglose: 🥪 {onlineSalesData.trad} Tradicionales | 🥗 {onlineSalesData.veg} Veg | 🌾 {onlineSalesData.stacc} Sin TACC | 🌱 {onlineSalesData.vegan} Veganas
              {onlineSalesData.totalExtrasQty > 0 && ` | 🍰 ${onlineSalesData.totalExtrasQty} Extras/Postres ($${Number(onlineSalesData.totalExtrasAmount || 0).toLocaleString('es-AR')})`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => applyOnlineSalesToUnits(onlineSalesData)}
            className="px-5 py-3 bg-white hover:bg-slate-50 text-amber-900 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md transition active:scale-95 cursor-pointer shrink-0 flex items-center gap-2"
          >
            <span>⚡ Importar / Cargar a Unidades</span>
          </button>
        </div>
      )}

      {/* SECTION 1: EVENTO + EMPRESA */}
      <div className="bg-white rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 md:p-8 shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6 border-b pb-4">
          <div className="flex items-center gap-2">
            <ClipboardList className="text-indigo-500 shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Selección de Evento</h2>
          </div>
          <label className="flex items-center justify-between sm:justify-end gap-3 cursor-pointer group bg-slate-50 px-3.5 py-2 rounded-2xl border border-slate-100 hover:border-indigo-200 transition-all">
             <div className="sm:text-right">
                <p className={`text-[10px] font-black uppercase tracking-widest ${skipStock ? 'text-indigo-600' : 'text-slate-400'} transition`}>Carga Histórica</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase">No afecta stock actual</p>
             </div>
             <input type="checkbox" checked={skipStock} onChange={e => setSkipStock(e.target.checked)} 
                    className="w-5 h-5 rounded-lg border-2 border-slate-200 text-indigo-600 focus:ring-indigo-500 transition-all cursor-pointer" />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative">
          {/* Overlay loading indicador */}
          {isFetchingData && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-2xl">
              <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-lg border border-slate-200 text-indigo-600 font-bold text-sm">
                <Loader2 className="animate-spin" size={16} /> Consultando base...
              </div>
            </div>
          )}

          {/* Event Selector */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <Calendar size={10} /> Evento Maestro
            </label>
            {loadingEvents ? (
              <div className="flex items-center gap-2 p-4 text-slate-400">
                <Loader2 size={16} className="animate-spin" /> Cargando eventos...
              </div>
            ) : (
              <select
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-100 transition font-bold"
                value={selectedEventId}
                onChange={e => setSelectedEventId(e.target.value)}
              >
                <option value="">-- Seleccionar Evento --</option>
                {selectableEvents.map(e => (
                  <option key={e.id} value={e.id}>
                    {new Date(e.event_date + 'T12:00:00').toLocaleDateString('es-AR')} — {e.show_name} @ {e.venues?.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Company Selector */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                <Building2 size={10} /> Empresa
              </label>
              {selectedEventId && (
                <button
                  type="button"
                  onClick={() => {
                    setNewCompanyInput(clients?.[0]?.name || '')
                    setNewPaxInput(50)
                    setShowAddCompanyModal(true)
                  }}
                  className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline cursor-pointer bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 transition"
                >
                  <Plus size={12} /> Agregar Empresa al Evento
                </button>
              )}
            </div>
            <select
              disabled={!selectedEventId}
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-100 transition font-bold disabled:opacity-50 cursor-pointer"
              value={selectedCompany}
              onChange={e => {
                if (e.target.value === '__ADD_NEW__') {
                  setNewCompanyInput(clients?.[0]?.name || '')
                  setNewPaxInput(50)
                  setShowAddCompanyModal(true)
                } else {
                  setSelectedCompany(e.target.value)
                }
              }}
            >
              <option value="">-- Seleccionar Empresa --</option>
              {availableCompanies.map(c => <option key={c} value={c}>{c}</option>)}
              {selectedEventId && (
                <option value="__ADD_NEW__" className="font-bold text-indigo-600 bg-indigo-50">
                  + Agregar nueva empresa a este evento...
                </option>
              )}
            </select>
          </div>
        </div>

        {/* Warning: No Rule */}
        {activeRule?.noRuleFound && (
          <div className="mt-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-700 animate-pulse">
            <AlertCircle size={20} />
            <div className="text-sm">
              <p className="font-bold uppercase">Falta Configuración Comercial</p>
              <p className="font-medium opacity-80">Esta empresa no tiene reglas de precios definidas. Contacte al administrador para evitar errores de liquidación.</p>
            </div>
          </div>
        )}

        {/* Event Info Banner */}
        {selectedEvent && selectedCompany && (
          <div className="mt-6 space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">PAX Global (Referencia)</p>
                <input 
                  type="text" inputMode="numeric"
                  className="w-full bg-transparent text-2xl font-bold text-slate-900 outline-none border-b-2 border-transparent focus:border-indigo-500 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  value={paxOverride !== null ? paxOverride : projectedPax}
                  onChange={e => setPaxOverride(parseInt(e.target.value.replace(/\D/g, '')) || 0)}
                  onFocus={e => e.target.select()}
                />
              </div>
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">Venue</p>
                <p className="text-sm font-bold text-slate-700">{selectedEvent.venues?.name || "S/D"}</p>
              </div>
              {userRole !== 'cocina' && (
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Precio Sin TACC</p>
                  <p className="text-sm font-bold text-slate-700 flex items-center gap-1">
                    {totals?.price_sintacc_effective ? `$${Number(totals.price_sintacc_effective).toLocaleString('es-AR')}` : '—'}
                    {totals?.hasSpecialSinTaccPrice && (
                      <span className="text-[8px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-bold uppercase">especial</span>
                    )}
                  </p>
                </div>
              )}
              <div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">PAX en Micros</p>
                <p className="text-sm font-black text-indigo-700">
                  {totals.unitsWithPaxCount > 0
                    ? `${totals.totalAssignedUnitPax} / ${totals.pax} PAX`
                    : "Sin asignar aún"}
                </p>
                <p className="text-[10px] font-medium text-slate-400">
                  {totals.unitsWithPaxCount}/{units.length} unidad(es) con PAX
                </p>
              </div>
            </div>

            {totals.unitsWithPaxCount > 0 && (
              <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border text-xs font-bold ${
                totals.paxDiff === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : totals.paxDiff > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-800'
              }`}>
                <span className="flex items-center gap-1.5">
                  <Users size={14} className="shrink-0" />
                  {totals.paxDiff === 0
                    ? `✓ Asignados ${totals.totalAssignedUnitPax} / ${totals.pax} PAX entre los ${totals.unitsWithPaxCount} micro(s).`
                    : totals.paxDiff > 0
                    ? `Asignados ${totals.totalAssignedUnitPax} / ${totals.pax} PAX — faltan ${totals.paxDiff} PAX por asignar en micros (el PAX global no se pisa automáticamente).`
                    : `Asignados ${totals.totalAssignedUnitPax} / ${totals.pax} PAX (+${Math.abs(totals.paxDiff)} sobre el PAX global inicial).`}
                </span>
                {totals.paxDiff !== 0 && (
                  <button
                    type="button"
                    onClick={() => setPaxOverride(totals.totalAssignedUnitPax)}
                    className="px-3 py-1 rounded-xl bg-white border border-current/25 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition text-[10px] font-black uppercase tracking-wider cursor-pointer"
                  >
                    Ajustar global a {totals.totalAssignedUnitPax} PAX
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Delivery */}
        {selectedEvent && selectedCompany && (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Horario Entrega (Inicio)</label>
                  <span className="text-[9px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-full">
                    Rango 1 hs
                  </span>
                </div>
                <input type="time"
                  className="w-full p-3 border border-slate-200 rounded-2xl bg-white outline-none font-bold text-indigo-600 focus:border-indigo-400 transition-colors"
                  value={deliveryTime}
                  onChange={e => setDeliveryTime(e.target.value)} />
                <p className="text-[11px] font-medium text-slate-500 pl-1">
                  Remito: <span className="font-bold text-indigo-600">{formatDeliveryTimeRange(deliveryTime)}</span>
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><MapPin size={10} /> Punto de Encuentro</label>
                <input className="w-full p-3 border border-slate-200 rounded-2xl bg-white outline-none"
                  placeholder="Ej: Portón 4"
                  value={deliveryPoint}
                  onChange={e => setDeliveryPoint(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Dirección / Referencia</label>
                <input className="w-full p-3 border border-slate-200 rounded-2xl bg-white outline-none"
                  placeholder="Ej: Av. Figueroa Alcorta..."
                  value={deliveryAddress}
                  onChange={e => setDeliveryAddress(e.target.value)} />
              </div>
            </div>

            {/* ACCESO Y VISUALIZADOR DEL PLANIFICADOR DE TRÁNSITO */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Logística de Tránsito:</span>
                <span className="text-xs font-bold text-slate-600">Estimación en tiempo real con Google Maps Routes API.</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransitPlanner(!showTransitPlanner)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-black flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                >
                  <Navigation size={13} className="text-indigo-600" />
                  {showTransitPlanner ? "Ocultar Planificador de Tránsito" : "🗺️ Abrir Planificador de Tránsito Google Maps"}
                </button>
                <a
                  href={`/logistica-evento?eventId=${selectedEventId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition"
                  title="Abrir Portal de Monitoreo GPS"
                >
                  <ExternalLink size={13} /> Portal en Vivo
                </a>
              </div>
            </div>

            {showTransitPlanner && selectedEventId && (
              <div className="pt-4 border-t border-indigo-100 animate-in fade-in slide-in-from-top-2">
                <LogisticTransitPlanner eventId={selectedEventId} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 2: UNITS */}
      {selectedEventId && selectedCompany && (
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          <div className="flex-1 space-y-6">
            <div className="flex justify-between items-center px-2">
              <h3 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                <Truck size={18} className="text-indigo-500" /> Unidades de Transporte
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {units.map((u) => {
                const validity = totals?.unitsValidity.find(v => v.id === u.id)
                const unitEval = totals?.unitEvaluations?.[u.id]
                // Filter dropdowns by Master selectedCompany
                const selectedClientName = selectedCompany.toLowerCase()
                const cRecord = clients.find((c: any) => c.name?.toLowerCase() === selectedClientName)
                const clientId = cRecord?.id
                const filteredVehicles = vehicles.filter((v: any) => v.client_id === clientId)
                const filteredCoordinators = coordinators.filter((c: any) => c.company?.toLowerCase() === selectedClientName)
                const selectedVehicle = filteredVehicles.find((v: any) => v.id === u.vehicle_id)
                const hasUnitBlockingError = unitEval && (unitEval.sinTaccExceedsCommon || (unitEval.liberatedExceedsMax && !u.liberated_override))

                return (
                  <div key={u.id} className={`bg-white rounded-2xl sm:rounded-[2rem] border shadow-sm overflow-hidden flex flex-col ${hasUnitBlockingError ? 'border-rose-300 ring-2 ring-rose-100' : unitEval?.hasCourtesyOrException ? 'border-amber-300' : 'border-slate-200'}`}>
                    {/* Card Header */}
                    <div className={`p-4 sm:p-5 flex justify-between items-center gap-2 ${!validity?.isValid || hasUnitBlockingError ? 'bg-rose-50' : unitEval?.hasCourtesyOrException ? 'bg-amber-50/70' : 'bg-emerald-50'}`}>
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <div className={`w-3 h-3 rounded-full shrink-0 ${!validity?.isValid || hasUnitBlockingError ? 'bg-rose-500 animate-pulse' : unitEval?.hasCourtesyOrException ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                        <input
                          className="bg-transparent font-bold text-slate-900 outline-none flex-1 min-w-0 text-sm sm:text-base"
                          value={u.name}
                          onChange={e => updateUnit(u.id, 'name', e.target.value)} />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {unitEval && (
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border whitespace-nowrap ${
                            unitEval.hasOwnPax
                              ? (unitEval.unitPct! >= 70
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : unitEval.unitPct! >= 30
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                : unitEval.unitPct! >= 10
                                ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200')
                              : 'bg-white/80 text-slate-500 border-slate-200'
                          }`} title={unitEval.hasOwnPax ? `Ocupación propia del micro: ${u.sold}/${unitEval.unitPax} PAX` : 'Sin PAX propio — usando % global como referencia'}>
                            {unitEval.hasOwnPax ? `${unitEval.unitPct!.toFixed(0)}% · ${u.sold}/${unitEval.unitPax}` : 'PAX Global'}
                          </span>
                        )}
                        <button onClick={() => removeUnit(u.id)} className="text-slate-400 hover:text-rose-500 transition shrink-0 p-1">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                      
                      {/* Logística integrada + PAX propio del micro */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 border-b pb-5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <div className="sm:col-span-5 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Vehículo Físico</label>
                            {unitEval && (
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${unitEval.isTrafic ? 'bg-amber-100 text-amber-700' : 'bg-slate-200/80 text-slate-600'}`}>
                                {unitEval.vehicleCapLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <select
                              className="flex-1 min-w-0 px-2.5 py-2.5 bg-white border border-slate-200 rounded-xl outline-none font-bold text-slate-700 text-xs focus:border-indigo-400 transition"
                              value={u.vehicle_id}
                              onChange={e => updateUnit(u.id, 'vehicle_id', e.target.value)}
                            >
                              <option value="">-- Seleccionar --</option>
                              {filteredVehicles.map((v: any) => (
                                <option key={v.id} value={v.id}>
                                  {v.internal_name} {v.plate ? `(${v.plate})` : ''}
                                </option>
                              ))}
                            </select>
                            <button type="button" onClick={() => setFleetModal(true)} className="px-2.5 bg-white border border-slate-200 text-slate-400 rounded-xl hover:bg-slate-50 transition shrink-0">
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="sm:col-span-4 space-y-1">
                          <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Coordinador M.</label>
                          <div className="flex gap-1">
                            <select
                              className="flex-1 min-w-0 px-2.5 py-2.5 bg-white border border-slate-200 rounded-xl outline-none font-bold text-slate-700 text-xs focus:border-indigo-400 transition"
                              value={u.coordinator_id}
                              onChange={e => updateUnit(u.id, 'coordinator_id', e.target.value)}
                            >
                              <option value="">-- Seleccionar --</option>
                              {filteredCoordinators.map((c: any) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                            <button type="button" onClick={() => setCoordModal(true)} className="px-2.5 bg-white border border-slate-200 text-slate-400 rounded-xl hover:bg-slate-50 transition shrink-0">
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-[10px] font-black text-indigo-600 uppercase tracking-wider flex items-center gap-1">
                            <Users size={10} /> PAX Micro
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder={selectedVehicle?.capacity ? String(selectedVehicle.capacity) : "Global"}
                            title="Pasajeros de este micro (opcional; no pisa el PAX global)"
                            className="w-full px-2.5 py-2 bg-indigo-50/50 border border-indigo-200 rounded-xl text-center font-black text-sm text-indigo-900 placeholder:text-slate-300 outline-none focus:bg-white focus:border-indigo-500 transition"
                            value={u.pax_projected != null && u.pax_projected > 0 ? u.pax_projected : ''}
                            onChange={e => {
                              const parsed = parseInt(e.target.value.replace(/\D/g, ''), 10)
                              updateUnit(u.id, 'pax_projected', parsed > 0 ? parsed : null)
                            }}
                            onFocus={e => e.target.select()}
                          />
                        </div>
                      </div>

                      {/* Operatividad */}
                      <div className="space-y-3 border-b pb-5">
                        <div className="grid grid-cols-2 gap-4">
                          {['sold', 'liberated'].map(field => (
                            <div key={field} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="text-[9px] font-bold text-slate-400 uppercase">{field === 'sold' ? 'Vendidos' : 'Liberados'}</label>
                                {field === 'liberated' && unitEval && (
                                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                    unitEval.liberatedExceedsMax
                                      ? (u.liberated_override ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700')
                                      : 'bg-slate-100 text-slate-500'
                                  }`}>
                                    Tope: {unitEval.maxLiberatedAllowed}
                                  </span>
                                )}
                              </div>
                              <input type="text" inputMode="numeric"
                                className={`w-full p-3 border rounded-xl text-center font-bold text-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                  field === 'liberated' && unitEval?.liberatedExceedsMax && !u.liberated_override
                                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                                    : field === 'liberated' && u.liberated_override
                                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                                    : 'bg-slate-50 border-slate-100'
                                }`}
                                value={(u as any)[field]}
                                onChange={e => updateUnit(u.id, field as any, parseInt(e.target.value.replace(/\D/g, '')) || 0)}
                                onFocus={e => e.target.select()} />
                            </div>
                          ))}
                        </div>

                        {/* Semáforo Comercial de este Micro */}
                        {unitEval && userRole !== 'cocina' && (
                          <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-2.5 space-y-2">
                            {totals.isMayorista ? (
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                <span className="font-black text-purple-700 uppercase">Régimen Mayorista</span>
                                <span className="font-bold text-slate-600">
                                  Tope tripulación: {unitEval.maxLiberatedAllowed} ({unitEval.vehicleCapLabel})
                                </span>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {totals.tier10Enabled && (
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                                      unitEval.tier10Reached
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-white text-slate-400 border-slate-200'
                                    }`}>
                                      {unitEval.tier10Reached ? '✓' : '○'} 10% Coordi ({unitEval.tier10UsesUnit ? 'Micro' : 'Global'})
                                    </span>
                                  )}
                                  {totals.tier30Enabled && (
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                                      unitEval.tier30Reached
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-white text-slate-400 border-slate-200'
                                    }`}>
                                      {unitEval.tier30Reached ? '✓' : '○'} 30% Chofer ({unitEval.tier30UsesUnit ? 'Micro' : 'Global'})
                                    </span>
                                  )}
                                  {totals.tier50Enabled && (
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                                      unitEval.tier50Reached
                                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                                        : 'bg-white text-slate-400 border-slate-200'
                                    }`}>
                                      {unitEval.tier50Reached ? '✓' : '○'} 50% Aguas ({unitEval.tier50UsesUnit ? 'Micro' : 'Global'})
                                    </span>
                                  )}
                                  {totals.tier70Enabled && (
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${
                                      unitEval.tier70Reached
                                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                                        : 'bg-white text-slate-500 border-slate-200'
                                    }`}>
                                      {unitEval.tier70Reached
                                        ? `★ Bono 70% (+$${totals.tier70Bonus.toLocaleString('es-AR')})`
                                        : unitEval.viandasMissingFor70 !== null
                                        ? `○ 70%: faltan ${unitEval.viandasMissingFor70} v. (${unitEval.tier70UsesUnit ? 'Micro' : 'Global'})`
                                        : `○ 70% (${totals.tier70Scope === 'per_unit' ? 'Micro' : 'Global'})`}
                                    </span>
                                  )}
                                </div>
                                {!unitEval.hasOwnPax && (totals.tier10Scope === 'per_unit' || totals.tier30Scope === 'per_unit' || totals.tier50Scope === 'per_unit' || (totals.tier70Enabled && totals.tier70Scope === 'per_unit')) && (
                                  <p className="text-[9px] font-semibold text-slate-500 italic">
                                    Cargá el PAX de este micro para evaluar su % individual (hoy usa {totals.ocupationPct.toFixed(1)}% global).
                                  </p>
                                )}
                              </>
                            )}

                            {/* Botón de cortesía / excepción comercial de liberados POR MICRO */}
                            {(unitEval.liberatedExceedsMax || u.liberated_override) && (
                              <div className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${
                                u.liberated_override ? 'border-amber-200 text-amber-800' : 'border-rose-200 text-rose-700'
                              }`}>
                                <span className="text-[10px] font-bold">
                                  {u.liberated_override
                                    ? `⚡ Cortesía autorizada (${u.liberated} lib. vs tope ${unitEval.maxLiberatedAllowed})`
                                    : `Excede tope (${u.liberated} > ${unitEval.maxLiberatedAllowed} en ${unitEval.vehicleCapLabel})`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateUnit(u.id, 'liberated_override', !u.liberated_override)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-1 ${
                                    u.liberated_override
                                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                                      : 'bg-rose-600 text-white hover:bg-rose-700'
                                  }`}
                                >
                                  {u.liberated_override ? <CheckCircle2 size={12} /> : <Unlock size={12} />}
                                  {u.liberated_override ? 'Cortesía Activa' : 'Autorizar Cortesía'}
                                </button>
                              </div>
                            )}

                            {unitEval.sinTaccExceedsCommon && (
                              <div className="pt-2 border-t border-rose-200 text-[10px] font-bold text-rose-700">
                                ⚠ Las viandas Sin TACC no pueden liberarse ({u.liberated} lib. vs {(u.traditional + u.vegetarian + u.vegana)} comunes).
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Categories */}
                      <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                        {[
                          { key: 'traditional', label: 'Tradicional', price: activeRule?.price_base, recipeId: activeRule?.recipe_trad_id },
                          { key: 'vegetarian', label: 'Vegetariana', price: activeRule?.price_base, recipeId: activeRule?.recipe_veg_id },
                          { key: 'vegana', label: 'Vegana', price: activeRule?.price_base, recipeId: activeRule?.recipe_vegan_id },
                          { key: 'sin_tacc', label: 'Sin TACC', price: totals?.price_sintacc_effective, recipeId: activeRule?.recipe_sintacc_id },
                        ].map(({ key, label, price, recipeId }) => {
                          const recipeName = recipeId ? recipeNameMap[recipeId] : null
                          return (
                            <div key={key} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{label}</label>
                                {recipeName && (
                                  <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded truncate max-w-[120px]" title={recipeName}>
                                    {recipeName}
                                  </span>
                                )}
                              </div>
                            <input type="text" inputMode="numeric"
                              disabled={activeRule?.noRuleFound}
                              className="w-full p-2 border border-slate-200 rounded-xl text-center font-bold outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:bg-slate-100"
                              value={(u as any)[key]}
                              onChange={e => updateUnit(u.id, key as any, parseInt(e.target.value.replace(/\D/g, '')) || 0)}
                              onFocus={e => e.target.select()} />
                            {userRole !== 'cocina' && (
                              <p className="text-[8px] font-bold text-slate-400 text-center uppercase tracking-tighter">
                                 ${Number(price || 0).toLocaleString('es-AR')} c/u
                              </p>
                            )}
                          </div>
                        ) })}
                      </div>

                      {/* Water & Specials */}
                      <div className="space-y-4 pt-4 border-t">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center gap-2">
                            <div>
                              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider block">
                                {!activeRule?.water_on_sold
                                  ? 'Agua (No incluida por regla)'
                                  : `Agua ${u.water_manual_override ? '(Cortesía manual)' : `(Sugerida: ${unitEval?.suggestedWater ?? u.water})`}`}
                              </label>
                              {u.water_manual_override ? (
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="text-[9px] font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md uppercase flex items-center gap-1">
                                    <Sparkles size={10} /> Cortesía / Manual bloqueada
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => resetUnitWaterToAuto(u.id)}
                                    className="text-[9px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <RotateCcw size={10} /> Restaurar auto ({unitEval?.suggestedWater ?? 0})
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[9px] text-slate-400">
                                  {!activeRule?.water_on_sold
                                    ? 'Editá el número si querés regalar bebidas por cortesía.'
                                    : 'Cálculo automático según regla. Al editar queda bloqueado como cortesía.'}
                                </span>
                              )}
                            </div>
                            <input type="text" inputMode="numeric"
                              className={`w-20 p-2 rounded-xl text-center font-bold shrink-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                u.water_manual_override
                                  ? 'bg-amber-50 border-2 border-amber-400 text-amber-900'
                                  : !activeRule?.water_on_sold
                                  ? 'bg-slate-50 border border-slate-200 text-slate-500'
                                  : 'bg-indigo-50 border border-indigo-100 text-indigo-700'
                              }`}
                              value={u.water}
                              onChange={e => updateUnit(u.id, 'water', parseInt(e.target.value.replace(/\D/g, '')) || 0)}
                              onFocus={e => e.target.select()} />
                          </div>

                          {(u.water_manual_override || u.liberated_override) && (
                            <input
                              type="text"
                              placeholder="Motivo de cortesía / excepción comercial (ej: autorizado con Ricardo)..."
                              className="w-full px-3 py-2 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] font-medium text-amber-900 placeholder:text-amber-500/70 outline-none focus:bg-white focus:border-amber-400"
                              value={u.exception_note}
                              onChange={e => updateUnit(u.id, 'exception_note', e.target.value)}
                            />
                          )}
                        </div>

                        {/* Special Orders */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-indigo-600 border-b border-indigo-50 pb-2">
                            <label className="text-[10px] font-bold uppercase">Pedidos Especiales</label>
                            <button onClick={() => updateUnit(u.id, 'details', [...u.details, { id: crypto.randomUUID(), category: 'traditional', qty: 0, obs: '' }])}
                              className="p-1 hover:bg-indigo-50 rounded-lg transition">
                              <Plus size={14} />
                            </button>
                          </div>

                          {u.details.map(det => (
                            <div key={det.id} className="grid grid-cols-12 items-center bg-slate-50/50 rounded-lg border border-slate-100 overflow-hidden divide-x divide-slate-100">
                              <select
                                className="col-span-3 bg-transparent text-[9px] font-bold px-2 h-8 outline-none uppercase text-slate-400 appearance-none"
                                value={det.category}
                                onChange={e => updateUnit(u.id, 'details', u.details.map(d => d.id === det.id ? { ...d, category: e.target.value } : d))}>
                                <option value="traditional">TRAD.</option>
                                <option value="vegetarian">VEGIE</option>
                                <option value="vegana">VEGAN</option>
                                <option value="sin_tacc">ST</option>
                              </select>
                              <input type="text" inputMode="numeric"
                                className="col-span-2 bg-white text-center font-bold text-indigo-600 text-xs h-8 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                value={det.qty || 0}
                                onChange={e => updateUnit(u.id, 'details', u.details.map(d => d.id === det.id ? { ...d, qty: parseInt(e.target.value.replace(/\D/g, '')) || 0 } : d))}
                                onFocus={e => e.target.select()} />
                              <input
                                placeholder="Sin Cebolla, Sin Mayo..."
                                className="col-span-6 bg-transparent text-[10px] px-3 h-8 outline-none text-slate-600 italic placeholder:text-slate-300"
                                value={det.obs}
                                onChange={e => updateUnit(u.id, 'details', u.details.map(d => d.id === det.id ? { ...d, obs: e.target.value } : d))} />
                              <button
                                onClick={() => updateUnit(u.id, 'details', u.details.filter(d => d.id !== det.id))}
                                className="col-span-1 h-8 flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition">
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}

                          {/* Extras / Postres (Bulto aparte - NO suma a viandas ni comisiones RV) */}
                          <div className="space-y-2.5 pt-3 border-t border-amber-100">
                            <div className="flex justify-between items-center text-amber-700 border-b border-amber-100 pb-2">
                              <div>
                                <label className="text-[10px] font-black uppercase tracking-wider">
                                  🍰 Extras / Postres (Bulto aparte)
                                </label>
                                <span className="block text-[9px] text-slate-400 font-medium">
                                  No afecta viandas, agua ni comisión RV. Sí suma a Tesorería.
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const firstCat = catalogExtras[0]
                                  updateUnit(u.id, 'extras', [
                                    ...(u.extras || []),
                                    {
                                      id: crypto.randomUUID(),
                                      product_id: firstCat?.id || null,
                                      name: firstCat?.name || '',
                                      category: firstCat?.category || 'Postres',
                                      qty: 1,
                                      unit_price: Number(firstCat?.default_price) || 0,
                                    }
                                  ])
                                }}
                                className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg transition text-[10px] font-black flex items-center gap-1 cursor-pointer"
                              >
                                <Plus size={12} /> Extra
                              </button>
                            </div>

                            {(u.extras || []).map(ex => (
                              <div key={ex.id} className="grid grid-cols-12 items-center gap-1 bg-amber-50/50 rounded-xl border border-amber-200/70 p-1.5">
                                <div className="col-span-6">
                                  {catalogExtras.length > 0 ? (
                                    <select
                                      className="w-full bg-white text-[10px] font-bold px-2 h-8 rounded-lg border border-amber-200/60 outline-none text-slate-800"
                                      value={ex.product_id || '__CUSTOM__'}
                                      onChange={e => {
                                        const val = e.target.value
                                        if (val === '__CUSTOM__') {
                                          updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? { ...row, product_id: null } : row))
                                        } else {
                                          const picked = catalogExtras.find(c => c.id === val)
                                          if (picked) {
                                            updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? {
                                              ...row,
                                              product_id: picked.id,
                                              name: picked.name,
                                              category: picked.category,
                                              unit_price: Number(picked.default_price) || row.unit_price,
                                            } : row))
                                          }
                                        }
                                      }}
                                    >
                                      {catalogExtras.map(c => (
                                        <option key={c.id} value={c.id}>{c.name} ({c.category})</option>
                                      ))}
                                      <option value="__CUSTOM__">Otro (manual)...</option>
                                    </select>
                                  ) : (
                                    <input
                                      placeholder="Nombre extra (ej: Cuadrado 8x8)"
                                      className="w-full bg-white text-[10px] font-bold px-2 h-8 rounded-lg border border-amber-200/60 outline-none text-slate-800"
                                      value={ex.name}
                                      onChange={e => updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? { ...row, name: e.target.value } : row))}
                                    />
                                  )}
                                  {!ex.product_id && catalogExtras.length > 0 && (
                                    <input
                                      placeholder="Nombre extra..."
                                      className="mt-1 w-full bg-white text-[10px] font-bold px-2 h-7 rounded-lg border border-amber-200/60 outline-none text-slate-800"
                                      value={ex.name}
                                      onChange={e => updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? { ...row, name: e.target.value } : row))}
                                    />
                                  )}
                                </div>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  title="Cantidad"
                                  className="col-span-2 bg-white text-center font-black text-amber-800 text-xs h-8 rounded-lg border border-amber-200/60 outline-none"
                                  value={ex.qty || 0}
                                  onChange={e => updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? { ...row, qty: parseInt(e.target.value.replace(/\D/g, '')) || 0 } : row))}
                                  onFocus={e => e.target.select()}
                                />
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  title="Precio unitario ($)"
                                  className="col-span-3 bg-white text-right font-bold text-slate-700 text-[11px] px-2 h-8 rounded-lg border border-amber-200/60 outline-none"
                                  value={ex.unit_price || 0}
                                  onChange={e => updateUnit(u.id, 'extras', (u.extras || []).map(row => row.id === ex.id ? { ...row, unit_price: parseInt(e.target.value.replace(/\D/g, '')) || 0 } : row))}
                                  onFocus={e => e.target.select()}
                                />
                                <button
                                  type="button"
                                  onClick={() => updateUnit(u.id, 'extras', (u.extras || []).filter(row => row.id !== ex.id))}
                                  className="col-span-1 h-8 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            ))}

                            {(u.extras || []).length > 0 && (
                              <div className="flex justify-between items-center text-[10px] font-black text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                                <span>
                                  Total extras micro: {(u.extras || []).reduce((s, e) => s + (Number(e.qty) || 0), 0)} u.
                                </span>
                                {userRole !== 'cocina' && (
                                  <span>
                                    ${(u.extras || []).reduce((s, e) => s + (Number(e.qty) || 0) * (Number(e.unit_price) || 0), 0).toLocaleString('es-AR')}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-400 uppercase">Observaciones Generales</label>
                            <textarea rows={1}
                              className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs outline-none resize-none"
                              placeholder="Otras notas..."
                              value={u.observations}
                              onChange={e => updateUnit(u.id, 'observations', e.target.value)} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {!validity?.isValid && (
                      <div className="bg-rose-500 text-white text-[10px] font-bold py-1 text-center">
                        ERROR: {(Number(u.traditional||0)+Number(u.vegetarian||0)+Number(u.vegana||0)+Number(u.sin_tacc||0))} categorías ≠ {(Number(u.sold||0)+Number(u.liberated||0))} producción
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Add Unit Button */}
              <button onClick={addUnit}
                className="flex flex-col items-center justify-center gap-3 border-4 border-dashed border-slate-200 rounded-[2rem] p-8 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/30 transition group">
                <div className="p-4 bg-slate-100 rounded-full group-hover:bg-indigo-600 group-hover:text-white transition shadow-sm">
                  <Plus size={32} />
                </div>
                <span className="font-bold text-sm uppercase tracking-widest">Añadir Micro / Traffic</span>
              </button>
            </div>

            {/* Action Bar */}
            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-slate-200">
              {totals?.rvValidationErrors && totals.rvValidationErrors.length > 0 && (
                <div className={`mb-6 p-5 rounded-2xl border transition-all ${
                  allowCommercialOverride 
                    ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm' 
                    : 'bg-rose-50 border-rose-200 text-rose-700 shadow-xs'
                }`}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {allowCommercialOverride ? (
                        <ShieldAlert className="shrink-0 text-amber-600 mt-0.5" size={20} />
                      ) : (
                        <AlertCircle className="shrink-0 text-rose-600 mt-0.5" size={20} />
                      )}
                      <div>
                        <p className={`uppercase text-[9px] font-black tracking-widest ${allowCommercialOverride ? 'text-amber-800' : 'text-rose-800'}`}>
                          {allowCommercialOverride ? '⚠️ Excepción Comercial Habilitada' : `Bloqueo por Regla Comercial — ${selectedCompany || 'Empresa'}`}
                        </p>
                        <div className="mt-1 space-y-1">
                          {totals.rvValidationErrors.map((err, i) => (
                            <p key={i} className="text-xs font-semibold leading-relaxed">{err}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowCommercialOverride(!allowCommercialOverride)}
                      className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-sm active:scale-95 ${
                        allowCommercialOverride
                          ? 'bg-amber-600 text-white hover:bg-amber-700 shadow-amber-600/20'
                          : 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20'
                      }`}
                    >
                      {allowCommercialOverride ? (
                        <>
                          <CheckCircle2 size={16} /> Excepción Autorizada (Quitar)
                        </>
                      ) : (
                        <>
                          <Unlock size={16} /> Autorizar Excepción Comercial
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {message && (
                <div className={`mb-4 p-3 rounded-xl text-sm font-bold text-center ${message?.type === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-500'}`}>
                  {message?.type === 'success' ? <CheckCircle2 className="inline mr-2" size={14} /> : <AlertCircle className="inline mr-2" size={14} />}
                  {message?.text}
                </div>
              )}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 sm:gap-6">
                <div className="flex flex-wrap items-center justify-between md:justify-start gap-4 sm:gap-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                      {userRole === 'cocina' ? 'Total Viandas' : 'Total a Liquidar'}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-slate-900">
                      {userRole === 'cocina' ? `${totals?.totalViandas || 0} u.` : `$${totals?.amount.toLocaleString("es-AR")}`}
                    </p>
                    {userRole !== 'cocina' && (totals?.totalExtrasAmount || 0) > 0 && (
                      <p className="text-[10px] font-bold text-amber-700 mt-0.5">
                        Viandas ${(totals?.viandasAmount || 0).toLocaleString("es-AR")} + Extras ${(totals?.totalExtrasAmount || 0).toLocaleString("es-AR")} ({totals?.totalExtrasQty} u.)
                      </p>
                    )}
                  </div>
                  <div className="h-10 w-px bg-slate-200 hidden md:block" />
                  <div>
                    <span className={`text-xs font-bold flex items-center gap-2 ${totals?.allValid ? (allowCommercialOverride && totals?.rvValidationErrors?.length ? 'text-amber-600' : 'text-emerald-600') : 'text-rose-500'}`}>
                      {totals?.allValid ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                      {totals?.allValid 
                        ? (allowCommercialOverride && totals?.rvValidationErrors?.length ? 'Excepción Comercial Autorizada' : 'Datos Validados') 
                        : (totals?.rvValidationErrors?.length ? 'Bloqueo Regla Comercial' : 'Error en Distribución')}
                    </span>
                    <p className="text-[10px] text-slate-400">
                      {totals?.allValid ? 'Listo para persistir' : (totals?.rvValidationErrors?.length ? 'Revisá la regla o autorizá la excepción' : 'Revisá las advertencias rojas arriba')}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full md:w-auto">
                  {savedHeaderId && (
                     <button onClick={handleDelete} disabled={loading}
                       className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl border-2 border-rose-100 text-rose-500 font-bold hover:bg-rose-50 transition flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                       <Trash2 size={16} /> ELIMINAR CARGA
                     </button>
                  )}
                  {/* BOTÓN DE DESCARGA DIRECTA PACK COMPLETO PDF */}
                  <button 
                    type="button"
                    onClick={() => handlePrint('all')}
                    disabled={downloadingPdf !== null}
                    className="w-full sm:w-auto px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold rounded-xl transition flex items-center justify-center text-xs uppercase tracking-wider shadow-md gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                    title="Descargar directamente el Pack Completo (Remito + Planilla de Pasajeros) en PDF"
                  >
                    {downloadingPdf ? <Loader2 size={16} className="animate-spin text-white" /> : <Printer size={16} />}
                    <span>{downloadingPdf ? 'Generando PDF...' : 'Pack Completo PDF'}</span>
                  </button>
                  <button onClick={saveAll} disabled={!totals?.allValid || loading}
                    className={`w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer ${totals?.allValid ? 'bg-emerald-600 text-white hover:bg-emerald-500 hover:shadow-emerald-600/30 hover:-translate-y-0.5' : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'}`}>
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                    {loading ? 'GUARDANDO...' : (savedHeaderId ? 'ACTUALIZAR CARGA' : 'GUARDAR Y CONFIRMAR')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-[380px] flex flex-col gap-6 lg:sticky lg:top-24">
            <div className="bg-[#1e293b] text-white p-5 sm:p-8 rounded-3xl sm:rounded-[3rem] shadow-2xl space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <Calculator className="text-indigo-400" />
                <h2 className="text-xl font-bold">{userRole === 'cocina' ? 'Resumen de Viandas' : 'Liquidación Global'}</h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 p-4 rounded-2xl">
                  <p className="text-[10px] text-white/40 font-bold uppercase mb-1">Vendidos</p>
                  <p className="text-3xl font-bold">{totals?.sold}</p>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl">
                  <p className="text-[10px] text-white/40 font-bold uppercase mb-1">Liberados</p>
                  <p className="text-3xl font-bold">{totals?.liberated}</p>
                </div>
              </div>

              {userRole !== 'cocina' && (
                <>
                  {activeRule ? (
                    <div className="bg-indigo-950/70 p-5 rounded-2xl border border-indigo-500/30 space-y-3 text-xs">
                      <div className="flex justify-between items-center pb-2 border-b border-white/10">
                        <span className="text-indigo-300 font-extrabold uppercase text-[9px] tracking-widest">
                          {activeRule.company_name || selectedCompany}
                        </span>
                        <span className={`text-[8px] font-bold px-2 py-0.5 rounded uppercase ${
                          totals.isMayorista ? 'bg-purple-500/30 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {totals.isMayorista ? 'Mayorista' : 'Minorista'}
                        </span>
                      </div>

                      {/* Ocupación */}
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-white/60">Ocupación Global</span>
                          <span className="font-bold text-white">
                            {totals.ocupationPct.toFixed(1)}% ({totals.sold} / {totals.pax})
                          </span>
                        </div>
                        {totals.unitsWithPaxCount > 0 && (
                          <div className="flex justify-between text-[10px]">
                            <span className="text-white/50">PAX en micros</span>
                            <span className="font-bold text-indigo-300">
                              {totals.totalAssignedUnitPax} / {totals.pax} ({totals.unitsWithPaxCount}/{units.length} u.)
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Escala de Liberados & Bonificaciones (Híbrida) */}
                      <div className="bg-black/30 p-2.5 rounded-xl space-y-1.5 border border-white/5">
                        <div className="text-[9px] font-black uppercase text-indigo-400 tracking-wider mb-1">
                          {totals.isMayorista ? 'Régimen Mayorista' : 'Escala Comercial (Híbrida)'}
                        </div>

                        {totals.isMayorista ? (
                          <div className="space-y-1.5 text-[10px]">
                            <div className="flex justify-between items-center">
                              <span className="text-emerald-400 font-bold flex items-center gap-1">
                                ✓ Tripulación:
                              </span>
                              <span className="font-bold text-emerald-400">
                                SIEMPRE LIBERADA
                              </span>
                            </div>
                            <p className="text-[9px] text-white/50">
                              Tope: {activeRule.max_liberated_micro} (Micro/Minibus) · {activeRule.max_liberated_trafic} (Trafic/Combi).
                            </p>
                            
                            <div className="flex justify-between items-center pt-1 border-t border-white/5">
                              <span className="text-white/70">Cupo Sin TACC ({activeRule.sintacc_limit_pct !== undefined && activeRule.sintacc_limit_pct !== null ? activeRule.sintacc_limit_pct : 0}%):</span>
                              <span className="font-bold text-white">{totals.CupoGratis} un.</span>
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const evalList = Object.values(totals.unitEvaluations || {})
                            const n10 = evalList.filter(e => e.tier10Reached).length
                            const n30 = evalList.filter(e => e.tier30Reached).length
                            const n50 = evalList.filter(e => e.tier50Reached).length
                            const totalU = evalList.length
                            return (
                              <>
                                {/* 10% Venta */}
                                {totals.tier10Enabled && (
                                  <div className="flex justify-between items-center text-[10px] gap-1">
                                    <span className="text-white/70 flex items-center gap-1 min-w-0">
                                      <span className={n10 > 0 ? 'text-emerald-400 font-bold' : 'text-white/40'}>
                                        {n10 > 0 ? '✓' : '○'} 10%:
                                      </span>
                                      <span className="truncate">Coordi</span>
                                      <span className="text-[8px] px-1 py-0.2 rounded bg-white/10 text-indigo-200 uppercase font-black shrink-0">
                                        {totals.tier10Scope === 'per_unit' ? 'Micro' : 'Global'}
                                      </span>
                                    </span>
                                    <span className={`font-bold shrink-0 ${n10 > 0 ? 'text-emerald-400' : 'text-white/40'}`}>
                                      {totals.tier10Scope === 'per_unit'
                                        ? `${n10}/${totalU} micro(s)`
                                        : (totals.ocupationPct >= 10 ? `Máx ${activeRule.max_liberated_tier10}` : 'Bloqueado')}
                                    </span>
                                  </div>
                                )}

                                {/* 30% Venta */}
                                {totals.tier30Enabled && (
                                  <div className="flex justify-between items-center text-[10px] gap-1">
                                    <span className="text-white/70 flex items-center gap-1 min-w-0">
                                      <span className={n30 > 0 ? 'text-emerald-400 font-bold' : 'text-white/40'}>
                                        {n30 > 0 ? '✓' : '○'} 30%:
                                      </span>
                                      <span className="truncate">Chofer/es</span>
                                      <span className="text-[8px] px-1 py-0.2 rounded bg-white/10 text-indigo-200 uppercase font-black shrink-0">
                                        {totals.tier30Scope === 'per_unit' ? 'Micro' : 'Global'}
                                      </span>
                                    </span>
                                    <span className={`font-bold shrink-0 ${n30 > 0 ? 'text-emerald-400' : 'text-white/40'}`}>
                                      {totals.tier30Scope === 'per_unit'
                                        ? `${n30}/${totalU} micro(s)`
                                        : (totals.ocupationPct >= 30 ? `${activeRule.max_liberated_micro}M / ${activeRule.max_liberated_trafic}T` : 'Bloqueado')}
                                    </span>
                                  </div>
                                )}

                                {/* 50% Venta */}
                                {totals.tier50Enabled && (
                                  <div className="flex justify-between items-center text-[10px] gap-1">
                                    <span className="text-white/70 flex items-center gap-1 min-w-0">
                                      <span className={n50 > 0 ? 'text-sky-400 font-bold' : 'text-white/40'}>
                                        {n50 > 0 ? '✓' : '○'} 50%:
                                      </span>
                                      <span className="truncate">Aguas Lib.</span>
                                      <span className="text-[8px] px-1 py-0.2 rounded bg-white/10 text-indigo-200 uppercase font-black shrink-0">
                                        {totals.tier50Scope === 'per_unit' ? 'Micro' : 'Global'}
                                      </span>
                                    </span>
                                    <span className={`font-bold shrink-0 ${n50 > 0 ? 'text-sky-400' : 'text-white/40'}`}>
                                      {totals.tier50Scope === 'per_unit'
                                        ? `${n50}/${totalU} micro(s)`
                                        : (totals.ocupationPct >= 50 ? '100% Gratis' : 'Solo Vendidas')}
                                    </span>
                                  </div>
                                )}

                                {/* 70% Venta */}
                                {totals.tier70Enabled && (
                                  <div className="flex justify-between items-center text-[10px] gap-1">
                                    <span className="text-white/70 flex items-center gap-1 min-w-0">
                                      <span className={totals.bonus70Count > 0 ? 'text-amber-400 font-bold' : 'text-white/40'}>
                                        {totals.bonus70Count > 0 ? '★' : '○'} 70%:
                                      </span>
                                      <span className="truncate">Bono Extra</span>
                                      <span className="text-[8px] px-1 py-0.2 rounded bg-white/10 text-amber-200 uppercase font-black shrink-0">
                                        {totals.tier70Scope === 'per_unit' ? 'Micro' : 'Global'}
                                      </span>
                                    </span>
                                    <span className={`font-bold shrink-0 ${totals.bonus70Count > 0 ? 'text-amber-300' : 'text-white/40'}`}>
                                      {totals.bonus70Count > 0
                                        ? `${totals.tier70Scope === 'per_unit' ? `${totals.bonus70Count}x · ` : ''}+$${totals.bonus70TotalAmount.toLocaleString('es-AR')}`
                                        : 'Sin Bono'}
                                    </span>
                                  </div>
                                )}
                              </>
                            )
                          })()
                        )}
                      </div>

                      {totals.unitsWithExceptionsCount > 0 && (
                        <div className="bg-amber-500/20 border border-amber-400/30 text-amber-200 rounded-xl px-3 py-2 text-[10px] font-bold flex items-center gap-1.5">
                          <Sparkles size={12} className="shrink-0" />
                          <span>{totals.unitsWithExceptionsCount} micro(s) con cortesía / excepción autorizada</span>
                        </div>
                      )}

                      {/* Sin TACC Detalle */}
                      <div className="flex justify-between text-amber-300">
                        <span className="text-white/60">Sin TACC ($/un)</span>
                        <span className="font-bold">${Number(totals.price_sintacc_effective).toLocaleString('es-AR')}</span>
                      </div>

                      {/* Comisiones */}
                      <div className="flex justify-between border-t border-white/10 pt-2">
                        <span className="text-white/60">Comisión Total</span>
                        <div className="text-right">
                          <span className="font-bold text-sky-300 text-sm">
                            ${totals.commissionAmount.toLocaleString('es-AR')}
                          </span>
                          <span className="text-[9px] text-white/50 block font-normal">
                            ${totals.commissionPerUnit.toLocaleString('es-AR')}/v
                            {totals.bonus70Count > 0 && ` + ${totals.bonus70Count} bono(s) 70%`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </>
              )}

              {userRole === 'cocina' ? (
                <div className="pt-4 border-t border-white/10 text-center">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Total Viandas a Producir</p>
                  <p className="text-6xl font-bold tracking-tighter text-emerald-400">
                    {totals?.totalViandas || 0}
                  </p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Unidades Totales</p>
                </div>
              ) : (
                <div className="pt-4 border-t border-white/10 text-center">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Monto Total</p>
                  <p className="text-6xl font-bold tracking-tighter text-white">
                    ${totals?.amount.toLocaleString("es-AR")}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-indigo-50 p-6 rounded-[2rem] border border-indigo-100 space-y-4">
              <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest border-b border-indigo-200 pb-3">Resumen Cocina</h4>
              <div className="space-y-2">
                {[
                  { key: 'trad', label: 'Tradicional' },
                  { key: 'veg', label: 'Vegetariana' },
                  { key: 'vegan', label: 'Vegana' },
                  { key: 'st', label: 'Sin TACC' },
                ].map(({ key, label }) => (
                  <div key={key} className="flex justify-between items-center">
                    <span className="text-sm font-bold text-indigo-800">{label}</span>
                    <span className="text-2xl font-bold text-indigo-950">{(totals as any)?.[key]}</span>
                  </div>
                ))}
                <div className="pt-3 border-t border-indigo-200 flex justify-between items-center">
                  <span className="text-xs font-bold text-indigo-400">AGUA TOTAL</span>
                  <span className="text-2xl font-bold text-indigo-600">{totals?.water}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Empty State */}
      {(!selectedEventId || !selectedCompany) && (
        <div className="text-center py-24 bg-slate-50 rounded-[4rem] border-4 border-dashed border-slate-200">
          <Truck className="mx-auto text-slate-200 mb-6" size={80} />
          <h3 className="text-xl font-black text-slate-400 uppercase tracking-widest mb-2">Seleccioná un Evento y una Empresa</h3>
          <p className="text-slate-400">Una vez seleccionados, podrás cargar los micros y sus viandas.</p>
        </div>
      )}

      {/* QUICK ADD COMPANY MODAL */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b pb-4 border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Agregar Empresa al Evento</h3>
                  <p className="text-xs text-slate-400">Vincular una empresa sin ir a Gestión de Eventos</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  Seleccionar Empresa *
                </label>
                <select
                  value={newCompanyInput}
                  onChange={e => setNewCompanyInput(e.target.value)}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-100 font-bold text-slate-800 text-sm"
                >
                  {clients.map((c: any) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  O Escribir Nombre Personalizado
                </label>
                <input
                  type="text"
                  placeholder="Ej: Nueva Empresa SA"
                  value={newCompanyInput}
                  onChange={e => setNewCompanyInput(e.target.value)}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-100 font-bold text-slate-800 text-sm placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  Pasajeros Proyectados (Pax) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={newPaxInput}
                  onChange={e => setNewPaxInput(parseInt(e.target.value) || 0)}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-100 font-bold text-slate-800 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddCompanyModal(false)}
                className="flex-1 py-3.5 rounded-2xl border border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-wider hover:bg-slate-50 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleAddCompanyToEvent}
                disabled={addingCompanyLoading || !newCompanyInput.trim()}
                className="flex-1 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs uppercase tracking-wider transition shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {addingCompanyLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Guardando...
                  </>
                ) : (
                  <>
                    <Plus size={16} /> Agregar al Evento
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <FleetModal 
        isOpen={fleetModal} 
        onClose={() => setFleetModal(false)} 
        onSuccess={() => {
          supabase.from("vehicles").select("id, internal_name, plate, client_id, vehicle_type, capacity").order("internal_name").then(({ data }) => setVehicles(data || []))
        }} 
        clients={clients.map((c: any) => ({ id: c.id, name: c.name }))} 
      />
      <CoordinatorModal 
        isOpen={coordModal} 
        onClose={() => setCoordModal(false)} 
        onSuccess={() => {
          supabase.from("coordinators").select("id, name, company, phone").order("name").then(({ data }) => setCoordinators(data || []))
        }} 
      />
    </div>
  )
}