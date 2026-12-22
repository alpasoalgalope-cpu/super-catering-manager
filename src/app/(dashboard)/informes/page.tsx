"use client"

import React, { useState, useEffect, useMemo } from "react"
import * as XLSX from "xlsx"
import { getReportsDataAction, ReportRow } from "@/app/actions/reports"
import { 
  Search, Loader2, ArrowUpDown, Download, TrendingUp, 
  BarChart3, ChevronRight, ChevronDown, Trophy, DollarSign, PieChart,
  ClipboardList, Activity, Calculator, Smile, Archive, Gift, Droplets, Package,
  ClipboardCopy, CheckCircle2, AlertTriangle
} from "lucide-react"
import Link from "next/link"
import { IS_FAZON_MODE } from "@/lib/business-mode"

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
]

const formatDateShort = (iso: string) => {
  if (!iso || !iso.includes("-")) return iso || ""
  const [y, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${y}`
}

export default function InformesPage() {
  const [data, setData] = useState<ReportRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters for the detailed table
  const [searchTerm, setSearchTerm] = useState("")
  const [companyFilter, setCompanyFilter] = useState("all")
  const [yearFilter, setYearFilter] = useState("all")
  const [monthFilter, setMonthFilter] = useState<number>(-1) // -1 = Todos los meses
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<{ type: "ok" | "error"; text: string } | null>(null)
  const [sortBy, setSortBy] = useState<'fecha' | 'venta_total' | 'pax_proyectado' | 'pax_total'>('fecha')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [showHistoricalReports, setShowHistoricalReports] = useState(false)

  const notify = (type: "ok" | "error", text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 3500)
  }

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      const res = await getReportsDataAction()
      if (res.error) setError(res.error)
      else if (res.data) setData(res.data)
      setLoading(false)
    }
    loadData()
  }, [])

  const availableCompanies = useMemo(() => {
    return Array.from(new Set(data.map(r => r.empresa).filter(Boolean))).sort()
  }, [data])

  const availableYears = useMemo(() => {
    return Array.from(new Set(data.map(r => String(r.fecha || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)))).sort((a, b) => b.localeCompare(a))
  }, [data])

  const filteredAndSortedData = useMemo(() => {
    let filtered = [...data]
    if (companyFilter !== "all") {
      filtered = filtered.filter(row => row.empresa.toLowerCase() === companyFilter.toLowerCase())
    }
    if (yearFilter !== "all") {
      filtered = filtered.filter(row => String(row.fecha || '').startsWith(yearFilter))
    }
    if (monthFilter !== -1) {
      filtered = filtered.filter(row => {
        const m = Number(String(row.fecha || '').slice(5, 7)) - 1
        return m === monthFilter
      })
    }
    if (searchTerm) {
      const lower = searchTerm.toLowerCase()
      filtered = filtered.filter(row => 
        row.evento.toLowerCase().includes(lower) || 
        row.empresa.toLowerCase().includes(lower) ||
        row.venue.toLowerCase().includes(lower) ||
        row.coordinador.toLowerCase().includes(lower)
      )
    }
    filtered.sort((a, b) => {
      let valA = a[sortBy]
      let valB = b[sortBy]
      if (sortBy === 'fecha') {
        valA = new Date(valA + 'T12:00:00').getTime()
        valB = new Date(valB + 'T12:00:00').getTime()
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1
      return 0
    })
    return filtered
  }, [data, companyFilter, yearFilter, monthFilter, searchTerm, sortBy, sortOrder])

  // Selection helpers (same UX as CommissionLiquidator)
  const selectedVisibleRows = useMemo(
    () => filteredAndSortedData.filter((r) => selectedIds.has(r.id)),
    [filteredAndSortedData, selectedIds]
  )
  const rowsForExport = selectedVisibleRows.length > 0 ? selectedVisibleRows : filteredAndSortedData
  const allVisibleSelected =
    filteredAndSortedData.length > 0 && filteredAndSortedData.every((r) => selectedIds.has(r.id))

  const toggleAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) filteredAndSortedData.forEach((r) => next.delete(r.id))
      else filteredAndSortedData.forEach((r) => next.add(r.id))
      return next
    })
  }

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const summaryStats = useMemo(() => {
    return rowsForExport.reduce(
      (acc, r) => ({
        eventos: acc.eventos + 1,
        pax: acc.pax + (Number(r.pax_total) || 0),
        vendidas: acc.vendidas + (Number(r.unidades_vendidas) || 0),
        liberadas: acc.liberadas + (Number(r.unidades_liberadas) || 0),
        aguas: acc.aguas + (Number(r.aguas_entregadas) || 0),
        totalUnidades: acc.totalUnidades + (Number(r.total_unidades) || 0),
        ventaTotal: acc.ventaTotal + (Number(r.venta_total) || 0),
      }),
      { eventos: 0, pax: 0, vendidas: 0, liberadas: 0, aguas: 0, totalUnidades: 0, ventaTotal: 0 }
    )
  }, [rowsForExport])

  const toggleSort = (field: 'fecha' | 'venta_total' | 'pax_proyectado' | 'pax_total') => {
    if (sortBy === field) setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
    else { setSortBy(field); setSortOrder('desc') }
  }

  const formatCurrency = (amount: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount)

  // Export & Copy for Excel (TSV)
  const exportHeaders = [
    "Fecha", "Coordinador", "Evento", "Venue", "Empresa",
    "PAX", "Venta Proyectada", "Vendidas", "Liberadas", "Aguas",
    "Total Un.", "Tradicionales", "Vegetarianos", "Veganos", "Sin TACC", "Venta ($)"
  ]

  const buildExportMatrix = (): (string | number)[][] =>
    rowsForExport.map((r) => [
      formatDateShort(r.fecha),
      r.coordinador,
      r.evento,
      r.venue,
      r.empresa,
      r.pax_total,
      Math.round(r.pax_proyectado),
      r.unidades_vendidas,
      r.unidades_liberadas,
      r.aguas_entregadas,
      r.total_unidades,
      r.trad_qty,
      r.veg_qty,
      r.vegan_qty,
      r.sintacc_qty,
      Math.round(r.venta_total),
    ])

  const copyForExcel = async () => {
    if (!rowsForExport.length) return
    const lines = [exportHeaders.join("\t"), ...buildExportMatrix().map((l) => l.join("\t"))]
    try {
      await navigator.clipboard.writeText(lines.join("\n"))
      const suffix = selectedVisibleRows.length > 0 ? " (seleccionadas)" : ""
      notify("ok", `${rowsForExport.length} filas${suffix} copiadas — pegalas directo en tu Excel`)
    } catch {
      notify("error", "No se pudo copiar al portapapeles")
    }
  }

  const handleExport = () => {
    if (!rowsForExport.length) return
    try {
      const aoa = [exportHeaders, ...buildExportMatrix()]
      const ws = XLSX.utils.aoa_to_sheet(aoa)
      for (let i = 1; i < aoa.length; i++) {
        const cell = ws[XLSX.utils.encode_cell({ r: i, c: 15 })]
        if (cell) cell.z = '"$" #,##0'
      }
      ws["!cols"] = [
        { wch: 12 }, { wch: 20 }, { wch: 28 }, { wch: 22 }, { wch: 20 },
        { wch: 8 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 9 },
        { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 14 }
      ]
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, "Detalle Eventos")
      const compSlug = companyFilter !== "all" ? `_${companyFilter.replace(/\s+/g, "_")}` : ""
      const periodSlug = yearFilter !== "all"
        ? (monthFilter !== -1 ? `_${yearFilter}-${String(monthFilter + 1).padStart(2, "0")}` : `_${yearFilter}`)
        : (monthFilter !== -1 ? `_${MONTHS[monthFilter]}` : "")
      XLSX.writeFile(wb, `Detalle_Eventos${compSlug}${periodSlug || `_${new Date().toISOString().split('T')[0]}`}.xlsx`)
      notify("ok", `Excel descargado con ${rowsForExport.length} filas`)
    } catch (err) {
      console.error("Export error:", err)
      notify("error", "Error al generar el archivo Excel")
    }
  }

  return (
    <div className="p-8 max-w-[1400px] mx-auto space-y-12 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic flex items-center gap-3">
            <Activity className="text-indigo-600" size={32} /> Central de <span className="text-indigo-600">Informes</span>
          </h1>
          <p className="text-slate-500 font-medium mt-1">Análisis de rendimiento operativo y salud financiera del negocio.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        {/* SECCIÓN 1: RENDIMIENTO OPERATIVO */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp size={20} />
            </div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Rendimiento Operativo</h2>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            <Link href="/informes/proyectado-vs-ventas" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white transition">
                  <BarChart3 size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 uppercase italic">Proyectado vs Ventas</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Análisis de cumplimiento por empresa</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-300 group-hover:text-indigo-500 transform group-hover:translate-x-1 transition" />
            </Link>

            <Link href="/informes/rv-traslados" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-600 group-hover:text-white transition">
                  <Trophy size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 uppercase italic">Desempeño RV Traslados</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Ranking de coordinadores y liquidador de comisiones</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-300 group-hover:text-indigo-500 transform group-hover:translate-x-1 transition" />
            </Link>

            <Link href="/informes/satisfaccion" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl group-hover:bg-amber-600 group-hover:text-white transition">
                  <Smile size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 uppercase italic">Historial de Satisfacción</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Monitoreo de calidad y tasa de respuesta por show</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-300 group-hover:text-indigo-500 transform group-hover:translate-x-1 transition" />
            </Link>
          </div>
        </div>

        {/* SECCIÓN 2: ANÁLISIS FINANCIERO */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <DollarSign size={20} />
            </div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Análisis Financiero</h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <Link href="/informes/flujo-caja" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-emerald-100 transition-all flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-600 group-hover:text-white transition">
                  <DollarSign size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 uppercase italic">Análisis de Flujo de Caja</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Evolución mensual, ingresos/egresos y rubros</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-300 group-hover:text-emerald-500 transform group-hover:translate-x-1 transition" />
            </Link>

            {!IS_FAZON_MODE ? (
              <>
                <Link href="/informes/financieros" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-rose-100 transition-all flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl group-hover:bg-rose-600 group-hover:text-white transition">
                      <PieChart size={24} />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-800 uppercase italic">Rentabilidad y Costos</h3>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Materia Prima vs Logística vs Extras</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className="text-slate-300 group-hover:text-rose-500 transform group-hover:translate-x-1 transition" />
                </Link>

                <Link href="/finanzas/iva" className="group bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-violet-100 transition-all flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    <div className="p-4 bg-violet-50 text-violet-600 rounded-2xl group-hover:bg-violet-600 group-hover:text-white transition">
                      <Calculator size={24} />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-800 uppercase italic">Gestión y Conciliación de IVA</h3>
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Mapeo de comprobantes AFIP y doble párrafo de IVA</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className="text-slate-300 group-hover:text-violet-500 transform group-hover:translate-x-1 transition" />
                </Link>
              </>
            ) : (
              <div className="bg-slate-50 border border-slate-200/80 rounded-[2rem] p-5 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowHistoricalReports((prev) => !prev)}
                  className="w-full flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Archive size={15} className="text-slate-400" />
                    Informes Históricos / Archivo (Local Propio)
                  </span>
                  {showHistoricalReports ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>

                {showHistoricalReports && (
                  <div className="grid grid-cols-1 gap-3 pt-2">
                    <Link href="/informes/financieros" className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-rose-200 transition-all flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
                          <PieChart size={18} />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-700 text-xs uppercase italic">Rentabilidad y Costos MP</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Histórico de costos por ingredientes</p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-slate-300 group-hover:text-rose-500" />
                    </Link>

                    <Link href="/finanzas/iva" className="group bg-white p-4 rounded-2xl border border-slate-200 hover:border-violet-200 transition-all flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-violet-50 text-violet-600 rounded-xl">
                          <Calculator size={18} />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-700 text-xs uppercase italic">Gestión y Conciliación de IVA</h4>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Histórico AFIP / IVA local anterior</p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-slate-300 group-hover:text-violet-500" />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DETALLE OPERATIVO (LA TABLA) */}
      <div className="bg-white rounded-3xl sm:rounded-[3rem] p-4 sm:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0 mt-0.5">
              <ClipboardList size={22} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-800 uppercase italic tracking-tight">
                Detalle Operativo de Eventos
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Filtrá por empresa, mes o año — o tildá filas específicas — para copiar directo a tu Excel o descargar .xlsx.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyForExcel}
              disabled={rowsForExport.length === 0}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-40"
            >
              <ClipboardCopy size={15} />
              Copiar para Excel{selectedVisibleRows.length > 0 ? ` (${selectedVisibleRows.length} sel.)` : ""}
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={rowsForExport.length === 0}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-40"
            >
              <Download size={15} />
              Descargar .XLSX{selectedVisibleRows.length > 0 ? ` (${selectedVisibleRows.length})` : ""}
            </button>
          </div>
        </div>

        {/* Toast de confirmación */}
        {toast && (
          <div
            className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
              toast.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {toast.type === "ok" ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
            <span>{toast.text}</span>
          </div>
        )}

        {/* RESUMEN ACUMULADO (VENDIDAS / LIBERADAS / AGUAS / FACTURACIÓN) */}
        {!loading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Viandas Vendidas {selectedVisibleRows.length > 0 ? "(Sel.)" : ""}
                </p>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                  {summaryStats.vendidas.toLocaleString('es-AR')}
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                  En {summaryStats.eventos} fila(s) · Total {summaryStats.totalUnidades.toLocaleString('es-AR')} u.
                </p>
              </div>
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                <Package size={18} />
              </div>
            </div>

            <div className="bg-amber-50/50 p-4 sm:p-5 rounded-2xl border border-amber-200/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Viandas Liberadas</p>
                <p className="text-2xl sm:text-3xl font-black text-amber-700 tracking-tight mt-1">
                  {summaryStats.liberadas.toLocaleString('es-AR')}
                </p>
                <p className="text-[10px] font-bold text-amber-600/80 mt-0.5">
                  Tripulación / cortesías ({summaryStats.totalUnidades > 0 ? ((summaryStats.liberadas / summaryStats.totalUnidades) * 100).toFixed(1) : '0.0'}%)
                </p>
              </div>
              <div className="p-2.5 bg-amber-100/70 text-amber-600 rounded-xl shrink-0">
                <Gift size={18} />
              </div>
            </div>

            <div className="bg-sky-50/50 p-4 sm:p-5 rounded-2xl border border-sky-200/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-sky-600 uppercase tracking-widest">Aguas Repartidas</p>
                <p className="text-2xl sm:text-3xl font-black text-sky-700 tracking-tight mt-1">
                  {summaryStats.aguas.toLocaleString('es-AR')}
                </p>
                <p className="text-[10px] font-bold text-sky-600/80 mt-0.5">
                  Botellas entregadas en viaje
                </p>
              </div>
              <div className="p-2.5 bg-sky-100/70 text-sky-600 rounded-xl shrink-0">
                <Droplets size={18} />
              </div>
            </div>

            <div className="bg-emerald-50/50 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Facturación Total</p>
                <p className="text-xl sm:text-2xl font-black text-emerald-700 tracking-tight mt-1">
                  {formatCurrency(summaryStats.ventaTotal)}
                </p>
                <p className="text-[10px] font-bold text-emerald-600/80 mt-0.5 truncate">
                  {companyFilter === "all" ? "Todas las empresas" : companyFilter}
                  {monthFilter !== -1 ? ` · ${MONTHS[monthFilter]}` : ""}
                  {yearFilter !== "all" ? ` · ${yearFilter}` : ""}
                </p>
              </div>
              <div className="p-2.5 bg-emerald-100/70 text-emerald-600 rounded-xl shrink-0">
                <DollarSign size={18} />
              </div>
            </div>
          </div>
        )}

        {/* BARRA DE FILTROS: EMPRESA + AÑO + MES + BUSCADOR */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:bg-white cursor-pointer"
            >
              <option value="all">Todas las empresas</option>
              {availableCompanies.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:bg-white cursor-pointer"
            >
              <option value="all">Todos los años</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:bg-white cursor-pointer"
            >
              <option value={-1}>Todos los meses</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx}>{m}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input 
                type="text" 
                placeholder="Buscar evento, coordinador, venue..." 
                className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-100 focus:bg-white transition w-56 sm:w-64"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {selectedVisibleRows.length > 0 && (
            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-bold">
              <span>{selectedVisibleRows.length} fila(s) seleccionada(s)</span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:underline cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            {loading ? (
              <div className="p-20 text-center"><Loader2 className="animate-spin inline-block text-indigo-500" size={32} /></div>
            ) : (
              <table className="w-full text-left whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <th className="p-4 pl-5 w-10">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        title="Seleccionar todas las filas visibles"
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="p-4 cursor-pointer" onClick={() => toggleSort('fecha')}>Fecha</th>
                    <th className="p-4">Coordinador</th>
                    <th className="p-4">Evento</th>
                    <th className="p-4">Empresa</th>
                    <th className="p-4 text-center cursor-pointer" onClick={() => toggleSort('pax_total')}>PAX</th>
                    <th className="p-4 text-center text-slate-700">Vendidas</th>
                    <th className="p-4 text-center text-amber-600">Liberadas</th>
                    <th className="p-4 text-center text-sky-600">Aguas</th>
                    <th className="p-4 text-center text-indigo-600">Total Un.</th>
                    <th className="p-4 pr-6 text-right text-emerald-600 cursor-pointer" onClick={() => toggleSort('venta_total')}>Venta ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                  {filteredAndSortedData.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-12 text-center text-slate-400 font-bold uppercase text-xs tracking-widest">
                        No hay eventos para los filtros seleccionados
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedData.map((row, idx) => {
                      const isChecked = selectedIds.has(row.id)
                      return (
                        <tr
                          key={`${row.id}-${idx}`}
                          className={`transition-colors ${isChecked ? "bg-indigo-50/50" : "hover:bg-slate-50/60"}`}
                        >
                          <td className="p-4 pl-5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOne(row.id)}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="p-4 font-bold">{formatDateShort(row.fecha)}</td>
                          <td className="p-4 text-slate-500">{row.coordinador}</td>
                          <td className="p-4 font-bold text-slate-900">{row.evento}</td>
                          <td className="p-4">
                            <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-[10px] font-black uppercase">{row.empresa}</span>
                          </td>
                          <td className="p-4 text-center font-bold text-slate-500">{row.pax_total}</td>
                          <td className="p-4 text-center font-black text-slate-800">{row.unidades_vendidas}</td>
                          <td className="p-4 text-center font-black text-amber-600">{row.unidades_liberadas}</td>
                          <td className="p-4 text-center font-black text-sky-600">{row.aguas_entregadas}</td>
                          <td className="p-4 text-center font-black text-indigo-600">{row.total_unidades}</td>
                          <td className="p-4 pr-6 text-right font-black text-emerald-600">{formatCurrency(row.venta_total)}</td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
                {filteredAndSortedData.length > 0 && (
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-xs font-black">
                    <tr>
                      <td colSpan={5} className="p-4 pl-5 uppercase text-[10px] tracking-widest text-slate-500">
                        {selectedVisibleRows.length > 0
                          ? `Totales seleccionados (${selectedVisibleRows.length} filas)`
                          : `Totales del filtro (${filteredAndSortedData.length} filas)`}
                      </td>
                      <td className="p-4 text-center text-slate-600">{summaryStats.pax.toLocaleString('es-AR')}</td>
                      <td className="p-4 text-center text-slate-900">{summaryStats.vendidas.toLocaleString('es-AR')}</td>
                      <td className="p-4 text-center text-amber-700">{summaryStats.liberadas.toLocaleString('es-AR')}</td>
                      <td className="p-4 text-center text-sky-700">{summaryStats.aguas.toLocaleString('es-AR')}</td>
                      <td className="p-4 text-center text-indigo-700">{summaryStats.totalUnidades.toLocaleString('es-AR')}</td>
                      <td className="p-4 pr-6 text-right text-emerald-700">{formatCurrency(summaryStats.ventaTotal)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
