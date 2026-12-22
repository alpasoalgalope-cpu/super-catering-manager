"use client"

import React, { useState } from "react"
import { Search, Loader2, Save, CheckCircle2, Plus, Minus, PackagePlus, Archive } from "lucide-react"
import { updateProductStockAction } from "@/app/actions/inventory"
import { IS_FAZON_MODE, FAZON_DEFAULT_PACK_SIZE, isFazonStockProduct } from "@/lib/business-mode"

interface StockProduct {
  id: string
  nombre: string
  unidad_medida: string
  stock_actual: number
  stock_anterior: number
  familias: { nombre: string } | null
}

interface StockManagerProps {
  initialProducts: StockProduct[]
}

export default function StockManager({ initialProducts }: StockManagerProps) {
  const [products, setProducts] = useState<StockProduct[]>(initialProducts)
  const [deltas, setDeltas] = useState<Record<string, string>>({})
  const [packInputs, setPackInputs] = useState<Record<string, string>>({})
  const [searchTerm, setSearchTerm] = useState("")
  const [showAllHistorical, setShowAllHistorical] = useState(!IS_FAZON_MODE)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)

  const visibleBase = showAllHistorical
    ? products
    : products.filter((p) => isFazonStockProduct(p))

  const filteredProducts = visibleBase.filter(p => {
    const term = searchTerm.toLowerCase()
    return p.nombre.toLowerCase().includes(term) || (p.familias?.nombre || '').toLowerCase().includes(term)
  })

  // Agrupar por familias para una vista ordenada
  const groupedProducts = filteredProducts.reduce((acc, product) => {
    const family = product.familias?.nombre || "Sin Familia"
    if (!acc[family]) acc[family] = []
    acc[family].push(product)
    return acc
  }, {} as Record<string, StockProduct[]>)

  const handleStockChange = (id: string, field: 'stock_actual', value: string) => {
    const numValue = value === "" ? 0 : Number(value)
    setProducts(prev => prev.map(p => p.id === id ? { ...p, [field]: numValue } : p))
  }

  const handleDeltaChange = (id: string, value: string) => {
    setDeltas(prev => ({ ...prev, [id]: value }))
  }

  const addQuickDelta = (id: string, amount: number) => {
    setDeltas(prev => {
      const current = Number(prev[id]) || 0
      const next = current + amount
      return { ...prev, [id]: next === 0 ? "" : String(next) }
    })
  }

  const applyCustomPacks = (id: string, sign: 1 | -1) => {
    const packs = Number(packInputs[id]) || 0
    if (packs <= 0) return
    addQuickDelta(id, sign * packs * FAZON_DEFAULT_PACK_SIZE)
    setPackInputs(prev => ({ ...prev, [id]: "" }))
  }

  const saveStock = async (product: StockProduct) => {
    setSavingId(product.id)
    const delta = Number(deltas[product.id]) || 0
    const finalStock = product.stock_actual + delta

    const result = await updateProductStockAction(product.id, finalStock, 0)

    setSavingId(null)
    if (result.success) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, stock_actual: finalStock, stock_anterior: product.stock_actual } : p))
      setDeltas(prev => ({ ...prev, [product.id]: "" }))
      setSavedId(product.id)
      setTimeout(() => setSavedId(null), 2000)
    } else {
      alert("Error al guardar: " + result.error)
    }
  }

  const saveAll = async () => {
    setSavingId('all')
    let hasError = false
    for (const p of visibleBase) {
      const delta = Number(deltas[p.id]) || 0
      if (delta === 0 && p.stock_actual === initialProducts.find(ip => ip.id === p.id)?.stock_actual) continue

      const finalStock = p.stock_actual + delta
      const res = await updateProductStockAction(p.id, finalStock, 0)
      if (!res.success) hasError = true
      else {
        setProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock_actual: finalStock, stock_anterior: item.stock_actual } : item))
        setDeltas(prev => ({ ...prev, [p.id]: "" }))
      }
    }
    setSavingId(null)
    if (!hasError) {
      setSavedId('all')
      setTimeout(() => setSavedId(null), 2000)
    } else {
      alert("Hubo un error al guardar algunos productos.")
    }
  }

  const hiddenCount = products.length - products.filter((p) => isFazonStockProduct(p)).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto flex-1">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder={showAllHistorical ? "Buscar por nombre o familia..." : "Buscar bebida..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none transition"
            />
          </div>

          {IS_FAZON_MODE && hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllHistorical((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition flex items-center gap-2 cursor-pointer ${
                showAllHistorical
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
              }`}
            >
              <Archive size={14} />
              {showAllHistorical ? "Ver solo Bebidas" : `Ver insumos históricos (+${hiddenCount})`}
            </button>
          )}
        </div>

        <button
          onClick={saveAll}
          disabled={savingId === 'all'}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition shadow-md shadow-indigo-100 disabled:opacity-70 shrink-0 cursor-pointer"
        >
          {savingId === 'all' ? <Loader2 size={18} className="animate-spin" /> : savedId === 'all' ? <CheckCircle2 size={18} /> : <Save size={18} />}
          {savedId === 'all' ? 'Guardado Exitoso' : 'Guardar Todo'}
        </button>
      </div>

      {/* Carga rápida de packs en Modo Fazón */}
      {IS_FAZON_MODE && !showAllHistorical && filteredProducts.length > 0 && (
        <div className="bg-sky-50/70 border border-sky-200/80 rounded-[2rem] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-800">
              <PackagePlus size={18} />
              <span className="text-xs font-black uppercase tracking-wider">
                Ingreso Rápido de Packs ({FAZON_DEFAULT_PACK_SIZE} u. por pack) o Ajuste Manual
              </span>
            </div>
            <span className="text-[11px] font-bold text-sky-700/80">
              Sumá packs con un clic o cargá un ajuste positivo/negativo y tocá Guardar.
            </span>
          </div>

          {filteredProducts.map((product) => {
            const pendingDelta = Number(deltas[product.id]) || 0
            const projectedStock = product.stock_actual + pendingDelta
            const packsEquiv = (projectedStock / FAZON_DEFAULT_PACK_SIZE).toFixed(1)

            return (
              <div
                key={`quick-${product.id}`}
                className="bg-white border border-sky-100 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="min-w-0">
                  <p className="font-black text-slate-900 text-base">{product.nombre}</p>
                  <p className="text-xs font-bold text-slate-500 mt-0.5 tabular-nums">
                    Actual: <span className="text-slate-800">{product.stock_actual} u.</span>
                    {pendingDelta !== 0 && (
                      <>
                        {" "}→ <span className={pendingDelta > 0 ? "text-emerald-600 font-black" : "text-rose-600 font-black"}>
                          {projectedStock} u. ({pendingDelta > 0 ? `+${pendingDelta}` : pendingDelta})
                        </span>
                      </>
                    )}
                    <span className="text-slate-400 ml-2">({packsEquiv} packs de {FAZON_DEFAULT_PACK_SIZE})</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addQuickDelta(product.id, FAZON_DEFAULT_PACK_SIZE)}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    +1 Pack (+{FAZON_DEFAULT_PACK_SIZE})
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickDelta(product.id, 5 * FAZON_DEFAULT_PACK_SIZE)}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    +5 Packs (+{5 * FAZON_DEFAULT_PACK_SIZE})
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickDelta(product.id, 10 * FAZON_DEFAULT_PACK_SIZE)}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    +10 Packs (+{10 * FAZON_DEFAULT_PACK_SIZE})
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickDelta(product.id, -FAZON_DEFAULT_PACK_SIZE)}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    -1 Pack (-{FAZON_DEFAULT_PACK_SIZE})
                  </button>

                  {/* Custom packs */}
                  <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
                    <input
                      type="number"
                      min={1}
                      placeholder="N packs"
                      value={packInputs[product.id] || ""}
                      onChange={(e) => setPackInputs(prev => ({ ...prev, [product.id]: e.target.value }))}
                      className="w-20 bg-transparent px-2 py-1 text-xs font-bold text-slate-800 outline-none text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => applyCustomPacks(product.id, 1)}
                      title="Sumar packs"
                      className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition cursor-pointer"
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => applyCustomPacks(product.id, -1)}
                      title="Restar packs"
                      className="p-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition cursor-pointer"
                    >
                      <Minus size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => saveStock(product)}
                    disabled={savingId === product.id}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    {savingId === product.id ? <Loader2 size={14} className="animate-spin" /> : savedId === product.id ? <CheckCircle2 size={14} /> : <Save size={14} />}
                    {savedId === product.id ? "Listo" : "Guardar"}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-[2rem] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-black text-slate-500 uppercase tracking-widest">
                <th className="p-4 pl-6">{showAllHistorical ? "Insumo / Familia" : "Bebida"}</th>
                <th className="p-4">Unidad</th>
                <th className="p-4 w-40 text-center text-emerald-600">Ajuste (+/- u.)</th>
                <th className="p-4 w-32 text-center text-slate-400">Stock Ant.</th>
                <th className="p-4 w-36 text-center">Stock Actual</th>
                <th className="p-4 w-24 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.keys(groupedProducts).length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-bold italic">No se encontraron productos.</td>
                </tr>
              ) : (
                Object.entries(groupedProducts).map(([family, prods]) => (
                  <React.Fragment key={family}>
                    <tr className="bg-slate-50/50">
                      <td colSpan={6} className="p-3 pl-6 text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50/30 border-y border-indigo-100/50">
                        {family}
                      </td>
                    </tr>
                    {prods.map(product => {
                      const deltaVal = Number(deltas[product.id]) || 0
                      return (
                        <tr key={product.id} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="p-4 pl-6">
                            <p className="font-bold text-slate-900">{product.nombre}</p>
                          </td>
                          <td className="p-4">
                            <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-2 py-1 rounded uppercase">
                              {product.unidad_medida}
                            </span>
                          </td>
                          <td className="p-4">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={deltas[product.id] || ""}
                              onChange={(e) => handleDeltaChange(product.id, e.target.value)}
                              onFocus={(e) => e.target.select()}
                              className={`w-full border rounded-lg p-2 text-sm font-bold text-center outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                deltaVal < 0
                                  ? "bg-rose-50 border-rose-200 text-rose-700 focus:ring-2 focus:ring-rose-200"
                                  : "bg-emerald-50 border-emerald-200 text-emerald-700 focus:ring-2 focus:ring-emerald-300"
                              }`}
                              placeholder="+/- 0"
                            />
                          </td>
                          <td className="p-4 text-center">
                            <span className="text-sm font-bold text-slate-400 tabular-nums">
                              {product.stock_anterior || 0}
                            </span>
                          </td>
                          <td className="p-4">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={product.stock_actual === 0 ? "0" : product.stock_actual}
                              onChange={(e) => handleStockChange(product.id, 'stock_actual', e.target.value)}
                              onFocus={(e) => e.target.select()}
                              className="w-full border bg-slate-50 border-slate-200 text-slate-900 rounded-lg p-2 text-sm font-bold text-center focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              placeholder="0"
                            />
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => saveStock(product)}
                              disabled={savingId === product.id}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                savedId === product.id
                                  ? "bg-emerald-100 text-emerald-600"
                                  : "text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                              }`}
                              title="Guardar fila"
                            >
                              {savingId === product.id ? <Loader2 size={18} className="animate-spin" /> : savedId === product.id ? <CheckCircle2 size={18} /> : <Save size={18} />}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
