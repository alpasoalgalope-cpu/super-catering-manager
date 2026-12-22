"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { X, Save, Loader2, Clock, CheckCircle2, AlertTriangle, ToggleLeft, ToggleRight, Sparkles, Store, Package, Image as ImageIcon } from 'lucide-react'
import { updateStoreEventAction } from '@/app/actions/online-sales'
import { getStoreEventProductsAction } from '@/app/actions/store-catalog'
import { StoreCatalogProduct } from '@/types/online-sales'

interface Props {
  store: any
  catalogProducts?: StoreCatalogProduct[]
  onClose: () => void
  onUpdated: (updatedStore?: any) => void
}

export default function StoreEditModal({ store, catalogProducts = [], onClose, onUpdated }: Props) {
  const [loading, setLoading] = useState(false)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeCatalog = useMemo(
    () => (catalogProducts || []).filter(p => p.is_active),
    [catalogProducts]
  )

  const [productSelections, setProductSelections] = useState<
    Record<string, { enabled: boolean; price: number; custom_name?: string | null; custom_description?: string | null }>
  >({})

  useEffect(() => {
    let cancelled = false
    async function loadStoreProducts() {
      if (!store?.id || activeCatalog.length === 0) return
      setLoadingProducts(true)
      try {
        const res = await getStoreEventProductsAction(store.id)
        if (cancelled) return
        const existingMap = new Map<string, any>()
        if (res.success && res.data) {
          res.data.forEach((row: any) => existingMap.set(row.product_id, row))
        }

        const nextMap: Record<string, { enabled: boolean; price: number; custom_name?: string | null; custom_description?: string | null }> = {}
        activeCatalog.forEach(p => {
          const row = existingMap.get(p.id)
          if (row) {
            nextMap[p.id] = {
              enabled: Boolean(row.is_enabled),
              price: row.custom_price !== null && row.custom_price !== undefined ? Number(row.custom_price) : (Number(p.default_price) || 0),
              custom_name: row.custom_name || null,
              custom_description: row.custom_description || null,
            }
          } else if (p.legacy_slot === 'tradicional') {
            nextMap[p.id] = {
              enabled: store.combo_trad_enabled ?? true,
              price: Number(store.combo_trad_price) || Number(p.default_price) || 0,
              custom_name: store.combo_trad_name || null,
              custom_description: store.combo_trad_desc || null,
            }
          } else if (p.legacy_slot === 'vegetariano') {
            nextMap[p.id] = {
              enabled: store.combo_veg_enabled ?? true,
              price: Number(store.combo_veg_price) || Number(p.default_price) || 0,
              custom_name: store.combo_veg_name || null,
              custom_description: store.combo_veg_desc || null,
            }
          } else if (p.legacy_slot === 'sintacc') {
            nextMap[p.id] = {
              enabled: store.combo_sintacc_enabled ?? true,
              price: Number(store.combo_sintacc_price) || Number(p.default_price) || 0,
              custom_name: store.combo_sintacc_name || null,
              custom_description: store.combo_sintacc_desc || null,
            }
          } else if (p.legacy_slot === 'vegano') {
            nextMap[p.id] = {
              enabled: store.combo_vegan_enabled ?? true,
              price: Number(store.combo_vegan_price) || Number(p.default_price) || 0,
              custom_name: store.combo_vegan_name || null,
              custom_description: store.combo_vegan_desc || null,
            }
          } else {
            nextMap[p.id] = {
              enabled: false,
              price: Number(p.default_price) || 0,
              custom_name: null,
              custom_description: null,
            }
          }
        })
        setProductSelections(nextMap)
      } finally {
        if (!cancelled) setLoadingProducts(false)
      }
    }
    loadStoreProducts()
    return () => { cancelled = true }
  }, [store?.id, activeCatalog])

  const catalogByCategory = useMemo(() => {
    const groups: Record<string, StoreCatalogProduct[]> = {}
    activeCatalog.forEach(p => {
      const cat = p.category || 'Otros'
      if (!groups[cat]) groups[cat] = []
      groups[cat].push(p)
    })
    return Object.entries(groups).sort(([a], [b]) => {
      if (a === 'Viandas') return -1
      if (b === 'Viandas') return 1
      return a.localeCompare(b)
    })
  }, [activeCatalog])

  const eventDate = store?.available_dates?.[0] || store?.events_master?.event_date

  // Format existing sales_deadline to YYYY-MM-DDTHH:MM for input[type="datetime-local"]
  const getInitialDeadline = (deadlineVal?: string) => {
    const val = deadlineVal !== undefined ? deadlineVal : store?.sales_deadline
    if (val) {
      try {
        const d = new Date(val)
        if (!isNaN(d.getTime())) {
          const pad = (n: number) => n < 10 ? '0' + n : n
          return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
        }
      } catch {
        return ''
      }
    }
    if (eventDate) {
      try {
        const [y, m, d] = eventDate.split('-').map(Number)
        const dt = new Date(y, m - 1, d)
        dt.setDate(dt.getDate() - 1)
        const pad = (n: number) => n < 10 ? '0' + n : n
        return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T23:00`
      } catch {}
    }
    return ''
  }

  const [formData, setFormData] = useState({
    title: store.title || '',
    subtitle: store.subtitle || '',
    is_active: store.is_active ?? true,
    sales_deadline: getInitialDeadline(),
    
    // Combos stock & prices
    combo_trad_enabled: store.combo_trad_enabled ?? true,
    combo_trad_price: Number(store.combo_trad_price) || 0,
    combo_trad_name: store.combo_trad_name || 'Combo Tradicional',
    combo_trad_desc: store.combo_trad_desc || '',

    combo_veg_enabled: store.combo_veg_enabled ?? true,
    combo_veg_price: Number(store.combo_veg_price) || 0,
    combo_veg_name: store.combo_veg_name || 'Combo Vegetariano',
    combo_veg_desc: store.combo_veg_desc || '',

    combo_sintacc_enabled: store.combo_sintacc_enabled ?? true,
    combo_sintacc_price: Number(store.combo_sintacc_price) || 0,
    combo_sintacc_name: store.combo_sintacc_name || 'Combo Sin TACC',
    combo_sintacc_desc: store.combo_sintacc_desc || '',

    combo_vegan_enabled: store.combo_vegan_enabled ?? true,
    combo_vegan_price: Number(store.combo_vegan_price) || 0,
    combo_vegan_name: store.combo_vegan_name || 'Combo Vegano',
    combo_vegan_desc: store.combo_vegan_desc || ''
  })

  // Keep formData in sync whenever store prop changes
  useEffect(() => {
    if (store) {
      setFormData({
        title: store.title || '',
        subtitle: store.subtitle || '',
        is_active: store.is_active ?? true,
        sales_deadline: getInitialDeadline(store.sales_deadline),
        
        combo_trad_enabled: store.combo_trad_enabled ?? true,
        combo_trad_price: Number(store.combo_trad_price) || 0,
        combo_trad_name: store.combo_trad_name || 'Combo Tradicional',
        combo_trad_desc: store.combo_trad_desc || '',

        combo_veg_enabled: store.combo_veg_enabled ?? true,
        combo_veg_price: Number(store.combo_veg_price) || 0,
        combo_veg_name: store.combo_veg_name || 'Combo Vegetariano',
        combo_veg_desc: store.combo_veg_desc || '',

        combo_sintacc_enabled: store.combo_sintacc_enabled ?? true,
        combo_sintacc_price: Number(store.combo_sintacc_price) || 0,
        combo_sintacc_name: store.combo_sintacc_name || 'Combo Sin TACC',
        combo_sintacc_desc: store.combo_sintacc_desc || '',

        combo_vegan_enabled: store.combo_vegan_enabled ?? true,
        combo_vegan_price: Number(store.combo_vegan_price) || 0,
        combo_vegan_name: store.combo_vegan_name || 'Combo Vegano',
        combo_vegan_desc: store.combo_vegan_desc || ''
      })
    }
  }, [store])

  const setPresetDayBefore23 = () => {
    if (!eventDate) return
    try {
      const [y, m, d] = eventDate.split('-').map(Number)
      const dt = new Date(y, m - 1, d)
      dt.setDate(dt.getDate() - 1)
      const pad = (n: number) => n < 10 ? '0' + n : n
      const prevDateStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
      setFormData(prev => ({
        ...prev,
        sales_deadline: `${prevDateStr}T23:00`
      }))
    } catch {}
  }

  const setPresetDeadline = (hours: number, minutes: number = 0) => {
    if (!eventDate) return
    const pad = (n: number) => n < 10 ? '0' + n : n
    setFormData(prev => ({
      ...prev,
      sales_deadline: `${eventDate}T${pad(hours)}:${pad(minutes)}`
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const toBuenosAiresISO = (dtString: string) => {
        if (!dtString) return null
        // If it's already a full ISO string with timezone, parse it
        if (dtString.includes('Z') || (dtString.includes('-') && dtString.length > 19)) {
          return new Date(dtString).toISOString()
        }
        // If it's YYYY-MM-DDTHH:mm, attach -03:00 (Buenos Aires ART)
        const clean = dtString.length === 16 ? `${dtString}:00-03:00` : dtString
        return new Date(clean).toISOString()
      }

      const storeProductsPayload = activeCatalog.map(p => {
        const sel = productSelections[p.id] || { enabled: false, price: Number(p.default_price) || 0 }
        return {
          product_id: p.id,
          is_enabled: Boolean(sel.enabled),
          custom_price: Number(sel.price) || 0,
          custom_name: sel.custom_name || null,
          custom_description: sel.custom_description || null,
          sort_order: p.sort_order ?? 100,
        }
      })

      const legacyBySlot = (slot: string) => {
        const prod = activeCatalog.find(p => p.legacy_slot === slot)
        if (!prod) return null
        return productSelections[prod.id] || null
      }
      const tradSel = legacyBySlot('tradicional')
      const vegSel = legacyBySlot('vegetariano')
      const stSel = legacyBySlot('sintacc')
      const vgnSel = legacyBySlot('vegano')

      const payload: any = {
        title: formData.title,
        subtitle: formData.subtitle,
        is_active: formData.is_active,
        sales_deadline: formData.sales_deadline ? toBuenosAiresISO(formData.sales_deadline) : null,
        
        combo_trad_enabled: tradSel ? tradSel.enabled : formData.combo_trad_enabled,
        combo_trad_price: tradSel ? Number(tradSel.price) : Number(formData.combo_trad_price),
        combo_trad_name: tradSel?.custom_name || formData.combo_trad_name,
        combo_trad_desc: tradSel?.custom_description || formData.combo_trad_desc,

        combo_veg_enabled: vegSel ? vegSel.enabled : formData.combo_veg_enabled,
        combo_veg_price: vegSel ? Number(vegSel.price) : Number(formData.combo_veg_price),
        combo_veg_name: vegSel?.custom_name || formData.combo_veg_name,
        combo_veg_desc: vegSel?.custom_description || formData.combo_veg_desc,

        combo_sintacc_enabled: stSel ? stSel.enabled : formData.combo_sintacc_enabled,
        combo_sintacc_price: stSel ? Number(stSel.price) : Number(formData.combo_sintacc_price),
        combo_sintacc_name: stSel?.custom_name || formData.combo_sintacc_name,
        combo_sintacc_desc: stSel?.custom_description || formData.combo_sintacc_desc,

        combo_vegan_enabled: vgnSel ? vgnSel.enabled : formData.combo_vegan_enabled,
        combo_vegan_price: vgnSel ? Number(vgnSel.price) : Number(formData.combo_vegan_price),
        combo_vegan_name: vgnSel?.custom_name || formData.combo_vegan_name,
        combo_vegan_desc: vgnSel?.custom_description || formData.combo_vegan_desc,

        store_products: storeProductsPayload.length > 0 ? storeProductsPayload : undefined
      }

      const res = await updateStoreEventAction(store.id, payload)
      if (!res.success) throw new Error(res.error || 'Error al actualizar tienda')

      onUpdated(res.data || { ...store, ...payload })
    } catch (err: any) {
      console.error("Error updating store:", err)
      setError(err.message || 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/30 text-indigo-300 px-2.5 py-0.5 rounded-full border border-indigo-400/30">
                Ajustes de Tienda
              </span>
              <span className="text-xs text-slate-400 font-bold">/tienda/{store.slug}</span>
            </div>
            <h2 className="text-xl font-black italic uppercase tracking-tight text-white mt-1">
              {formData.title || store.title}
            </h2>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* 1. APERTURA / CIERRE MANUAL & HORARIO */}
          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Store size={15} className="text-indigo-600" />
              1. Estado de Tienda y Horario de Cierre
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {/* Manual Open/Closed Switch */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between shadow-xs">
                <div>
                  <label className="text-xs font-bold text-slate-800 block">
                    {formData.is_active ? "🟢 Tienda Abierta (Recibiendo Pedidos)" : "🔴 Tienda Pausada (Cerrada)"}
                  </label>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {formData.is_active ? "Los pasajeros pueden comprar online." : "Bloquea compras con cartel de pausa."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(d => ({ ...d, is_active: !d.is_active }))}
                  className="cursor-pointer text-indigo-600 hover:opacity-80 transition"
                >
                  {formData.is_active ? <ToggleRight size={36} className="text-emerald-500" /> : <ToggleLeft size={36} className="text-slate-400" />}
                </button>
              </div>

              {/* Automatic Sales Deadline */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    <Clock size={13} className="text-indigo-600" /> Cierre Automático (Hora Bs. As.)
                  </label>
                  {formData.sales_deadline && (
                    <button
                      type="button"
                      onClick={() => setFormData(d => ({ ...d, sales_deadline: '' }))}
                      className="text-[10px] text-rose-500 font-bold hover:underline cursor-pointer"
                    >
                      Quitar límite
                    </button>
                  )}
                </div>

                <input
                  type="datetime-local"
                  value={formData.sales_deadline}
                  onChange={e => setFormData(d => ({ ...d, sales_deadline: e.target.value }))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
                />

                {eventDate && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={setPresetDayBefore23}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold rounded-lg transition cursor-pointer flex items-center gap-1 shadow-xs"
                    >
                      ⭐ Día anterior 23:00 HS (Por Defecto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresetDeadline(12, 0)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition cursor-pointer"
                    >
                      Día del viaje 12:00 PM
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresetDeadline(18, 0)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition cursor-pointer"
                    >
                      Día del viaje 18:00 PM
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* 2. CONTROL DE STOCK Y DISPONIBILIDAD POR PRODUCTO */}
          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Package size={15} className="text-indigo-600" />
                2. Catálogo y Precios Habilitados en esta Tienda
              </h3>
              <span className="text-[11px] text-slate-500 font-semibold">
                Tildá viandas, postres o snacks disponibles y ajustá precios puntuales.
              </span>
            </div>

            {loadingProducts ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                <Loader2 size={16} className="animate-spin text-indigo-600" />
                <span>Cargando catálogo de la tienda...</span>
              </div>
            ) : catalogByCategory.length > 0 ? (
              <div className="space-y-4">
                {catalogByCategory.map(([category, prods]) => (
                  <div key={category} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                        {category}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        {prods.filter(p => productSelections[p.id]?.enabled).length} / {prods.length} activos
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {prods.map(p => {
                        const sel = productSelections[p.id] || { enabled: false, price: Number(p.default_price) || 0 }
                        return (
                          <div
                            key={p.id}
                            className={`p-3.5 rounded-2xl border transition space-y-2.5 ${
                              sel.enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-100/80 border-slate-200 opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                                  {p.image_url ? (
                                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <ImageIcon className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <span className="text-xs font-black text-slate-800 truncate">
                                  {sel.custom_name || p.name}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setProductSelections(prev => ({
                                    ...prev,
                                    [p.id]: { ...sel, enabled: !sel.enabled }
                                  }))
                                }
                                className="cursor-pointer shrink-0"
                              >
                                {sel.enabled ? (
                                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">
                                    DISPONIBLE
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-black rounded-full">
                                    OCULTO
                                  </span>
                                )}
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-400">$</span>
                              <input
                                type="number"
                                min={0}
                                value={sel.price}
                                onChange={e =>
                                  setProductSelections(prev => ({
                                    ...prev,
                                    [p.id]: { ...sel, price: Number(e.target.value) }
                                  }))
                                }
                                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                                placeholder="Precio"
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Tradicional */}
                <div className={`p-4 rounded-2xl border transition ${formData.combo_trad_enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-100/80 border-slate-200 opacity-75'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase text-slate-800">🥪 {formData.combo_trad_name || 'Sándwich Tradicional'}</span>
                    <button
                      type="button"
                      onClick={() => setFormData(d => ({ ...d, combo_trad_enabled: !d.combo_trad_enabled }))}
                      className="cursor-pointer"
                    >
                      {formData.combo_trad_enabled ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">DISPONIBLE</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full">SIN STOCK</span>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">$</span>
                    <input
                      type="number"
                      value={formData.combo_trad_price}
                      onChange={e => setFormData(d => ({ ...d, combo_trad_price: Number(e.target.value) }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                      placeholder="Precio"
                    />
                  </div>
                </div>

                {/* Vegetariano */}
                <div className={`p-4 rounded-2xl border transition ${formData.combo_veg_enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-100/80 border-slate-200 opacity-75'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase text-slate-800">🥗 {formData.combo_veg_name || 'Sándwich Vegetariano'}</span>
                    <button
                      type="button"
                      onClick={() => setFormData(d => ({ ...d, combo_veg_enabled: !d.combo_veg_enabled }))}
                      className="cursor-pointer"
                    >
                      {formData.combo_veg_enabled ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">DISPONIBLE</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full">SIN STOCK</span>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">$</span>
                    <input
                      type="number"
                      value={formData.combo_veg_price}
                      onChange={e => setFormData(d => ({ ...d, combo_veg_price: Number(e.target.value) }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                      placeholder="Precio"
                    />
                  </div>
                </div>

                {/* Sin TACC */}
                <div className={`p-4 rounded-2xl border transition ${formData.combo_sintacc_enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-100/80 border-slate-200 opacity-75'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase text-slate-800">🌾 {formData.combo_sintacc_name || 'Sándwich Sin TACC'}</span>
                    <button
                      type="button"
                      onClick={() => setFormData(d => ({ ...d, combo_sintacc_enabled: !d.combo_sintacc_enabled }))}
                      className="cursor-pointer"
                    >
                      {formData.combo_sintacc_enabled ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">DISPONIBLE</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full">SIN STOCK</span>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">$</span>
                    <input
                      type="number"
                      value={formData.combo_sintacc_price}
                      onChange={e => setFormData(d => ({ ...d, combo_sintacc_price: Number(e.target.value) }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                      placeholder="Precio"
                    />
                  </div>
                </div>

                {/* Vegano */}
                <div className={`p-4 rounded-2xl border transition ${formData.combo_vegan_enabled ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-100/80 border-slate-200 opacity-75'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase text-slate-800">🌱 {formData.combo_vegan_name || 'Sándwich Vegano'}</span>
                    <button
                      type="button"
                      onClick={() => setFormData(d => ({ ...d, combo_vegan_enabled: !d.combo_vegan_enabled }))}
                      className="cursor-pointer"
                    >
                      {formData.combo_vegan_enabled ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">DISPONIBLE</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full">SIN STOCK</span>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">$</span>
                    <input
                      type="number"
                      value={formData.combo_vegan_price}
                      onChange={e => setFormData(d => ({ ...d, combo_vegan_price: Number(e.target.value) }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                      placeholder="Precio"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition shadow-md shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              <span>Guardar Configuración</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}
