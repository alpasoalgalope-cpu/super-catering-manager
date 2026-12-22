"use client"

import React, { useState, useEffect, useMemo } from "react"
import { getReportsDataAction, ReportRow } from "@/app/actions/reports"
import { 
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  Cell, ReferenceLine 
} from 'recharts'
import { 
  TrendingUp, Calendar, Filter, Loader2, ChevronLeft, ChevronRight, 
  BarChart3, DollarSign, Package, PieChart, Target, ArrowUpRight, ArrowDownRight, Layers,
  Gift, Droplets
} from "lucide-react"
import Link from "next/link"

export default function ProyectadoVsVentasPage() {
  const [data, setData] = useState<ReportRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth())
  const [viewMode, setViewMode] = useState<'weekly' | 'daily' | 'yoy'>('weekly')
  const [selectedWeek, setSelectedWeek] = useState<number>(0) // 0 = Todo el Mes, 1 = Semana 1, etc.
  const [selectedCompany, setSelectedCompany] = useState<string>('all')
  const [yoyCurveMode, setYoyCurveMode] = useState<'accumulated' | 'monthly'>('accumulated')
  const [yoyCompany, setYoyCompany] = useState<string>('all')

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      const res = await getReportsDataAction()
      if (res.error) {
        setError(res.error)
      } else if (res.data) {
        setData(res.data)
      }
      setLoading(false)
    }
    loadData()
  }, [])

  // Helper for grouping and formatting
  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ]

  // Get active companies list of the month dynamically
  const activeCompaniesList = useMemo(() => {
    const filtered = data.filter(row => {
      const d = new Date(row.fecha + 'T12:00:00')
      return d.getFullYear() === selectedYear && (selectedMonth === -1 || d.getMonth() === selectedMonth)
    })
    return Array.from(new Set(filtered.map(row => row.empresa).filter(Boolean))).sort()
  }, [data, selectedYear, selectedMonth])

  // Get client KPI summary cards + global totals & market share
  const { companySummaryData, globalTotals } = useMemo(() => {
    const filtered = data.filter(row => {
      const d = new Date(row.fecha + 'T12:00:00')
      return d.getFullYear() === selectedYear && (selectedMonth === -1 || d.getMonth() === selectedMonth)
    })

    const summaries: Record<string, { empresa: string, proyectado: number, vendido: number, liberadas: number, aguas: number, venta_total: number }> = {}

    filtered.forEach(row => {
      const key = row.empresa || 'S/D'
      if (!summaries[key]) {
        summaries[key] = { empresa: key, proyectado: 0, vendido: 0, liberadas: 0, aguas: 0, venta_total: 0 }
      }
      summaries[key].proyectado += row.pax_proyectado || 0
      summaries[key].vendido += row.unidades_vendidas || 0
      summaries[key].liberadas += row.unidades_liberadas || 0
      summaries[key].aguas += row.aguas_entregadas || 0
      summaries[key].venta_total += row.venta_total || 0
    })

    const rawList = Object.values(summaries).map(s => ({
      empresa: s.empresa,
      proyectado: Math.round(s.proyectado),
      vendido: Math.round(s.vendido),
      liberadas: Math.round(s.liberadas),
      aguas: Math.round(s.aguas),
      venta_total: Math.round(s.venta_total),
      efectividad: s.proyectado > 0 ? Math.round((s.vendido / s.proyectado) * 100) : 0
    }))

    const totalFacturacion = rawList.reduce((acc, c) => acc + c.venta_total, 0)
    const totalVendido = rawList.reduce((acc, c) => acc + c.vendido, 0)
    const totalProyectado = rawList.reduce((acc, c) => acc + c.proyectado, 0)
    const totalLiberadas = rawList.reduce((acc, c) => acc + c.liberadas, 0)
    const totalAguas = rawList.reduce((acc, c) => acc + c.aguas, 0)
    const efectividadGlobal = totalProyectado > 0 ? Math.round((totalVendido / totalProyectado) * 100) : 0
    const ticketPromedio = totalVendido > 0 ? Math.round(totalFacturacion / totalVendido) : 0

    const enriched = rawList
      .map(c => ({
        ...c,
        shareFacturacion: totalFacturacion > 0 ? (c.venta_total / totalFacturacion) * 100 : 0,
        shareUnidades: totalVendido > 0 ? (c.vendido / totalVendido) * 100 : 0
      }))
      .sort((a, b) => b.venta_total - a.venta_total)

    return {
      companySummaryData: enriched,
      globalTotals: {
        totalFacturacion,
        totalVendido,
        totalProyectado,
        totalLiberadas,
        totalAguas,
        efectividadGlobal,
        ticketPromedio,
        empresasActivas: enriched.length
      }
    }
  }, [data, selectedYear, selectedMonth])

  // Get recharts chart data
  const chartData = useMemo(() => {
    // Filter by year and month
    const filtered = data.filter(row => {
      const d = new Date(row.fecha + 'T12:00:00')
      return d.getFullYear() === selectedYear && (selectedMonth === -1 || d.getMonth() === selectedMonth)
    })

    if (viewMode === 'weekly') {
      if (selectedMonth === -1) {
        // Group by Month (12 months)
        const monthsData = months.map((m, idx) => ({
          name: m,
          proyectado: 0,
          vendido: 0,
          proyectado_pesos: 0,
          vendido_pesos: 0
        }))

        filtered.forEach(row => {
          const d = new Date(row.fecha + 'T12:00:00')
          const monthIdx = d.getMonth()
          if (monthIdx >= 0 && monthIdx < 12) {
            monthsData[monthIdx].proyectado += row.pax_proyectado || 0
            monthsData[monthIdx].vendido += row.unidades_vendidas || 0
            
            const estProjPesos = (row.pax_proyectado || 0) * (row.unidades_vendidas > 0 ? row.venta_total / row.unidades_vendidas : 0)
            monthsData[monthIdx].proyectado_pesos += estProjPesos
            monthsData[monthIdx].vendido_pesos += row.venta_total || 0
          }
        })

        return monthsData.map(m => ({
          name: m.name.substring(0, 3) + ".", // "Ene.", "Feb." etc.
          proyectado: Math.round(m.proyectado),
          vendido: Math.round(m.vendido),
          proyectado_pesos: Math.round(m.proyectado_pesos),
          vendido_pesos: Math.round(m.vendido_pesos)
        }))
      }

      // Group by Week (Weeks 1 to 4+)
      const weeks = [
        { name: "Semana 1 (01-07)", proyectado: 0, vendido: 0, proyectado_pesos: 0, vendido_pesos: 0 },
        { name: "Semana 2 (08-14)", proyectado: 0, vendido: 0, proyectado_pesos: 0, vendido_pesos: 0 },
        { name: "Semana 3 (15-21)", proyectado: 0, vendido: 0, proyectado_pesos: 0, vendido_pesos: 0 },
        { name: "Semana 4 (22+)", proyectado: 0, vendido: 0, proyectado_pesos: 0, vendido_pesos: 0 }
      ]

      filtered.forEach(row => {
        const d = new Date(row.fecha + 'T12:00:00')
        const day = d.getDate()
        let weekIdx = 3 // default Week 4 (day 22+)
        if (day <= 7) weekIdx = 0
        else if (day <= 14) weekIdx = 1
        else if (day <= 21) weekIdx = 2

        weeks[weekIdx].proyectado += row.pax_proyectado || 0
        weeks[weekIdx].vendido += row.unidades_vendidas || 0
        
        const estProjPesos = (row.pax_proyectado || 0) * (row.unidades_vendidas > 0 ? row.venta_total / row.unidades_vendidas : 0)
        weeks[weekIdx].proyectado_pesos += estProjPesos
        weeks[weekIdx].vendido_pesos += row.venta_total || 0
      })

      return weeks.map(w => ({
        name: w.name,
        proyectado: Math.round(w.proyectado),
        vendido: Math.round(w.vendido),
        proyectado_pesos: Math.round(w.proyectado_pesos),
        vendido_pesos: Math.round(w.vendido_pesos)
      }))
    } else {
      // Daily mode
      let dailyData = filtered

      // Apply company filter
      if (selectedCompany !== 'all') {
        dailyData = dailyData.filter(row => row.empresa === selectedCompany)
      }

      // Apply week zoom filter
      if (selectedWeek > 0) {
        dailyData = dailyData.filter(row => {
          const d = new Date(row.fecha + 'T12:00:00')
          const day = d.getDate()
          if (selectedWeek === 1) return day <= 7
          if (selectedWeek === 2) return day > 7 && day <= 14
          if (selectedWeek === 3) return day > 14 && day <= 21
          return day > 21
        })
      }

      return dailyData.map(row => ({
        name: `${new Date(row.fecha + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} - ${row.empresa}`,
        fecha: row.fecha,
        empresa: row.empresa,
        proyectado: Math.round(row.pax_proyectado || 0),
        vendido: Math.round(row.unidades_vendidas || 0),
        proyectado_pesos: Math.round(row.pax_proyectado * (row.unidades_vendidas > 0 ? row.venta_total / row.unidades_vendidas : 0)),
        vendido_pesos: Math.round(row.venta_total || 0)
      })).sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
    }
  }, [data, selectedYear, selectedMonth, viewMode, selectedWeek, selectedCompany])

  // Interanual (YoY) comparison: (selectedYear - 1) vs selectedYear
  const yoyData = useMemo(() => {
    const prevYear = selectedYear - 1
    const currYear = selectedYear

    const yearRows = data.filter(row => {
      const y = new Date(row.fecha + 'T12:00:00').getFullYear()
      return y === prevYear || y === currYear
    })

    const companiesList = Array.from(new Set(yearRows.map(r => r.empresa).filter(Boolean))).sort()

    const filteredRows = yoyCompany === 'all'
      ? yearRows
      : yearRows.filter(r => r.empresa === yoyCompany)

    const monthly = months.map((m) => ({
      name: m.substring(0, 3) + ".",
      prevUnits: 0,
      currUnits: 0,
      prevRevenue: 0,
      currRevenue: 0,
      prevUnitsAcc: 0,
      currUnitsAcc: 0,
      prevRevenueAcc: 0,
      currRevenueAcc: 0,
    }))

    let prevUnitsTotal = 0, currUnitsTotal = 0
    let prevRevTotal = 0, currRevTotal = 0
    let prevPaxTotal = 0, currPaxTotal = 0

    filteredRows.forEach(row => {
      const d = new Date(row.fecha + 'T12:00:00')
      const y = d.getFullYear()
      const mIdx = d.getMonth()
      if (mIdx < 0 || mIdx > 11) return

      const u = Number(row.unidades_vendidas) || 0
      const rev = Number(row.venta_total) || 0
      const pax = Number(row.pax_total) || 0

      if (y === prevYear) {
        monthly[mIdx].prevUnits += u
        monthly[mIdx].prevRevenue += rev
        prevUnitsTotal += u
        prevRevTotal += rev
        prevPaxTotal += pax
      } else if (y === currYear) {
        monthly[mIdx].currUnits += u
        monthly[mIdx].currRevenue += rev
        currUnitsTotal += u
        currRevTotal += rev
        currPaxTotal += pax
      }
    })

    let accPrevU = 0, accCurrU = 0, accPrevR = 0, accCurrR = 0
    const series = monthly.map(m => {
      accPrevU += m.prevUnits
      accCurrU += m.currUnits
      accPrevR += m.prevRevenue
      accCurrR += m.currRevenue
      return {
        name: m.name,
        prevUnits: Math.round(m.prevUnits),
        currUnits: Math.round(m.currUnits),
        prevRevenue: Math.round(m.prevRevenue),
        currRevenue: Math.round(m.currRevenue),
        prevUnitsAcc: Math.round(accPrevU),
        currUnitsAcc: Math.round(accCurrU),
        prevRevenueAcc: Math.round(accPrevR),
        currRevenueAcc: Math.round(accCurrR),
      }
    })

    // Per-company breakdown across both years (always shows all companies)
    const compMap: Record<string, {
      empresa: string
      prevUnits: number
      currUnits: number
      prevRevenue: number
      currRevenue: number
      prevPax: number
      currPax: number
    }> = {}

    yearRows.forEach(row => {
      const key = row.empresa || 'S/D'
      if (!compMap[key]) {
        compMap[key] = { empresa: key, prevUnits: 0, currUnits: 0, prevRevenue: 0, currRevenue: 0, prevPax: 0, currPax: 0 }
      }
      const y = new Date(row.fecha + 'T12:00:00').getFullYear()
      if (y === prevYear) {
        compMap[key].prevUnits += Number(row.unidades_vendidas) || 0
        compMap[key].prevRevenue += Number(row.venta_total) || 0
        compMap[key].prevPax += Number(row.pax_total) || 0
      } else if (y === currYear) {
        compMap[key].currUnits += Number(row.unidades_vendidas) || 0
        compMap[key].currRevenue += Number(row.venta_total) || 0
        compMap[key].currPax += Number(row.pax_total) || 0
      }
    })

    const byCompany = Object.values(compMap).map(c => {
      const unitsGrowth = c.prevUnits > 0 ? ((c.currUnits - c.prevUnits) / c.prevUnits) * 100 : null
      const revGrowth = c.prevRevenue > 0 ? ((c.currRevenue - c.prevRevenue) / c.prevRevenue) * 100 : null
      const prevConv = c.prevPax > 0 ? (c.prevUnits / c.prevPax) * 100 : null
      const currConv = c.currPax > 0 ? (c.currUnits / c.currPax) * 100 : null
      return {
        ...c,
        prevUnits: Math.round(c.prevUnits),
        currUnits: Math.round(c.currUnits),
        prevRevenue: Math.round(c.prevRevenue),
        currRevenue: Math.round(c.currRevenue),
        unitsGrowth,
        revGrowth,
        prevConv,
        currConv,
      }
    }).sort((a, b) => b.currRevenue - a.currRevenue)

    const revGrowthPct = prevRevTotal > 0 ? ((currRevTotal - prevRevTotal) / prevRevTotal) * 100 : null
    const unitsGrowthPct = prevUnitsTotal > 0 ? ((currUnitsTotal - prevUnitsTotal) / prevUnitsTotal) * 100 : null
    const prevConvPct = prevPaxTotal > 0 ? (prevUnitsTotal / prevPaxTotal) * 100 : 0
    const currConvPct = currPaxTotal > 0 ? (currUnitsTotal / currPaxTotal) * 100 : 0

    return {
      prevYear,
      currYear,
      companiesList,
      series,
      byCompany,
      totals: {
        prevUnits: Math.round(prevUnitsTotal),
        currUnits: Math.round(currUnitsTotal),
        prevRevenue: Math.round(prevRevTotal),
        currRevenue: Math.round(currRevTotal),
        revGrowthPct,
        unitsGrowthPct,
        prevConvPct,
        currConvPct,
        convDiffPp: currConvPct - prevConvPct,
      }
    }
  }, [data, selectedYear, yoyCompany])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <Loader2 className="animate-spin mb-4" size={40} />
        <p className="font-bold tracking-widest uppercase text-sm">Cargando informes...</p>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-4 mb-1">
            <Link href="/informes" className="p-2 hover:bg-slate-100 rounded-full transition text-slate-400">
              <ChevronLeft size={24} />
            </Link>
            <h1 className="text-3xl font-black text-slate-800 tracking-tighter uppercase italic flex items-center gap-3">
              <TrendingUp className="text-indigo-600" size={32} />
              Proyectado vs Ventas
            </h1>
          </div>
          <p className="text-slate-500 font-medium ml-12">Análisis de efectividad y desvíos comerciales por empresa.</p>
        </div>

        {/* Month/Year Selector */}
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-slate-200">
          <Calendar className="text-slate-400 ml-2" size={20} />
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="bg-transparent border-none font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value={-1}>Todo el Año</option>
            {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
          </select>
          <select 
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-transparent border-none font-bold text-slate-700 outline-none cursor-pointer pr-4"
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* 0. RESUMEN GLOBAL DEL PERÍODO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Facturación Total */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-[2rem] p-6 shadow-md border border-slate-700/60 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1.5">
              Facturación Total {selectedMonth === -1 ? selectedYear : `${months[selectedMonth]} ${selectedYear}`}
            </p>
            <p className="text-3xl font-black tracking-tight tabular-nums truncate">
              {formatCurrency(globalTotals.totalFacturacion)}
            </p>
            <p className="text-xs font-semibold text-slate-400 mt-1.5 tabular-nums">
              Ticket promedio: <span className="text-slate-200 font-bold">{formatCurrency(globalTotals.ticketPromedio)}</span> / u
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
            <DollarSign className="text-emerald-400" size={28} />
          </div>
        </div>

        {/* Unidades Vendidas Total */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1.5">
              Unidades Vendidas Total
            </p>
            <p className="text-3xl font-black text-slate-800 tracking-tight tabular-nums">
              {globalTotals.totalVendido.toLocaleString('es-AR')} <span className="text-base font-bold text-slate-400">u</span>
            </p>
            <p className="text-xs font-semibold text-slate-400 mt-1.5 tabular-nums">
              Proyectado global: <span className="text-slate-600 font-bold">{globalTotals.totalProyectado.toLocaleString('es-AR')} u</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 tabular-nums">
                <Gift size={10} /> {globalTotals.totalLiberadas.toLocaleString('es-AR')} lib.
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80 tabular-nums">
                <Droplets size={10} /> {globalTotals.totalAguas.toLocaleString('es-AR')} aguas
              </span>
            </div>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <Package className="text-indigo-600" size={28} />
          </div>
        </div>

        {/* Efectividad Global */}
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
              Efectividad Global
            </p>
            <div className="flex items-baseline gap-2.5">
              <p className="text-3xl font-black text-slate-800 tracking-tight tabular-nums">
                {globalTotals.efectividadGlobal}%
              </p>
              <span className="text-xs font-bold text-slate-400">
                ({globalTotals.empresasActivas} {globalTotals.empresasActivas === 1 ? 'empresa' : 'empresas'})
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  globalTotals.efectividadGlobal >= 90
                    ? 'bg-emerald-500'
                    : globalTotals.efectividadGlobal >= 70
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(globalTotals.efectividadGlobal, 100)}%` }}
              />
            </div>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
            <Target className="text-slate-600" size={26} />
          </div>
        </div>
      </div>

      {/* 1. SECCIÓN DE TARJETAS RESUMEN POR CLIENTE (PANORAMA GENERAL) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {companySummaryData.length === 0 ? (
          <div className="col-span-full py-10 text-center bg-slate-50 border border-slate-100 rounded-3xl text-slate-400 font-bold uppercase text-xs">
             No hay datos de clientes para este período
          </div>
        ) : (
          companySummaryData.map((client) => {
            const isGood = client.efectividad >= 90
            const isMedium = client.efectividad >= 70 && client.efectividad < 90
            const progressColor = isGood ? 'bg-emerald-500' : isMedium ? 'bg-amber-500' : 'bg-rose-500'
            const badgeColor = isGood ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : isMedium ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'
            
            return (
              <div 
                key={client.empresa} 
                className="bg-white hover:bg-slate-50/50 border border-slate-200 hover:border-indigo-200 rounded-[2rem] p-6 transition-all duration-300 shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-4">
                    <h3 className="font-black text-slate-800 text-base uppercase leading-tight truncate max-w-[170px]" title={client.empresa}>
                      {client.empresa}
                    </h3>
                    <span className={`text-[10px] font-black px-2.5 py-1 border rounded-full uppercase tracking-wider tabular-nums ${badgeColor}`}>
                      {client.efectividad.toFixed(0)}% Efec.
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-slate-100 h-2 rounded-full mb-6 overflow-hidden">
                    <div className={`h-full ${progressColor} rounded-full`} style={{ width: `${Math.min(client.efectividad, 100)}%` }} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Vendido</p>
                      <p className="text-lg font-black text-slate-700 tabular-nums">{client.vendido.toLocaleString('es-AR')} u</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Proyectado</p>
                      <p className="text-lg font-black text-slate-500 tabular-nums">{client.proyectado.toLocaleString('es-AR')} u</p>
                    </div>
                  </div>

                  {/* Liberadas y Aguas entregadas */}
                  <div className="grid grid-cols-2 gap-2.5 mb-4">
                    <div className="bg-amber-50/70 border border-amber-100 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
                      <span className="text-[9px] font-black text-amber-700 uppercase tracking-wider flex items-center gap-1">
                        <Gift size={10} className="shrink-0" /> Lib.
                      </span>
                      <span className="text-xs font-black text-amber-800 tabular-nums">
                        {client.liberadas.toLocaleString('es-AR')} u
                      </span>
                    </div>
                    <div className="bg-sky-50/70 border border-sky-100 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
                      <span className="text-[9px] font-black text-sky-700 uppercase tracking-wider flex items-center gap-1">
                        <Droplets size={10} className="shrink-0" /> Aguas
                      </span>
                      <span className="text-xs font-black text-sky-800 tabular-nums">
                        {client.aguas.toLocaleString('es-AR')} u
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-400">Facturación</span>
                    <span className="font-black text-slate-800 tabular-nums">{formatCurrency(client.venta_total)}</span>
                  </div>

                  {/* Market Share */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100/80">
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-wider flex items-center gap-1">
                      <PieChart size={12} />
                      Share
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        title="Participación sobre la facturación total"
                        className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 tabular-nums"
                      >
                        $ {client.shareFacturacion.toFixed(1)}%
                      </span>
                      <span
                        title="Participación sobre las unidades vendidas totales"
                        className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 tabular-nums"
                      >
                        {client.shareUnidades.toFixed(1)}% u
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* 2. BARRA DE CONTROLES: VIEW MODE TABS Y ZOOM FILTERS */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center bg-white p-4 rounded-3xl border border-slate-200 gap-4">
        
        {/* View Mode Tabs */}
        <div className="flex flex-wrap bg-slate-100 p-1.5 rounded-2xl self-start lg:self-auto shadow-inner gap-1">
          <button
            onClick={() => setViewMode('weekly')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              viewMode === 'weekly' 
                ? 'bg-white text-indigo-600 shadow-md font-extrabold' 
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            Resumen Semanal
          </button>
          <button
            onClick={() => setViewMode('daily')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              viewMode === 'daily' 
                ? 'bg-white text-indigo-600 shadow-md font-extrabold' 
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            Detalle Diario
          </button>
          <button
            onClick={() => setViewMode('yoy')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'yoy' 
                ? 'bg-indigo-600 text-white shadow-md font-extrabold' 
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            <Layers size={14} />
            Interanual ({selectedYear - 1} vs {selectedYear})
          </button>
        </div>

        {/* Dynamic Zoom & Focus Filters - Only shown in Daily Mode */}
        {viewMode === 'daily' && (
          <div className="flex flex-wrap items-center gap-4">
            
            {/* Week Zoom Filter */}
            {selectedMonth !== -1 && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-600">
                <Calendar size={14} className="text-slate-400" />
                <span>Zoom Semana:</span>
                <select
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(Number(e.target.value))}
                  className="bg-transparent border-none outline-none font-black text-slate-800 cursor-pointer"
                >
                  <option value={0}>Todo el Mes</option>
                  <option value={1}>Semana 1 (Días 1-7)</option>
                  <option value={2}>Semana 2 (Días 8-14)</option>
                  <option value={3}>Semana 3 (Días 15-21)</option>
                  <option value={4}>Semana 4 (Días 22+)</option>
                </select>
              </div>
            )}

            {/* Company Focus Filter */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-600">
              <Filter size={14} className="text-slate-400" />
              <span>Enfoque Empresa:</span>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="bg-transparent border-none outline-none font-black text-slate-800 cursor-pointer max-w-[150px]"
              >
                <option value="all">Todas las Empresas</option>
                {activeCompaniesList.map(comp => (
                  <option key={comp} value={comp}>{comp}</option>
                ))}
              </select>
            </div>

          </div>
        )}

        {/* Controls for Interanual (YoY) Mode */}
        {viewMode === 'yoy' && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Curve Mode: Acumulado vs Mes a Mes */}
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setYoyCurveMode('accumulated')}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  yoyCurveMode === 'accumulated'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Acumulado (YTD)
              </button>
              <button
                onClick={() => setYoyCurveMode('monthly')}
                className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  yoyCurveMode === 'monthly'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Mes a Mes
              </button>
            </div>

            {/* Company Focus Filter for YoY */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold text-slate-600">
              <Filter size={14} className="text-slate-400" />
              <span>Empresa:</span>
              <select
                value={yoyCompany}
                onChange={(e) => setYoyCompany(e.target.value)}
                className="bg-transparent border-none outline-none font-black text-slate-800 cursor-pointer max-w-[170px]"
              >
                <option value="all">Todas las Empresas</option>
                {yoyData.companiesList.map(comp => (
                  <option key={comp} value={comp}>{comp}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {viewMode === 'yoy' ? (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* YoY Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* YoY Facturación */}
            <div className="bg-white rounded-[2rem] p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                  Facturación {yoyData.prevYear} vs {yoyData.currYear}
                </p>
                {yoyData.totals.revGrowthPct !== null && (
                  <span className={`inline-flex items-center gap-0.5 text-[11px] font-black px-2.5 py-0.5 rounded-full tabular-nums ${
                    yoyData.totals.revGrowthPct >= 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {yoyData.totals.revGrowthPct >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {yoyData.totals.revGrowthPct >= 0 ? '+' : ''}{yoyData.totals.revGrowthPct.toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-3xl font-black text-slate-800 tabular-nums">{formatCurrency(yoyData.totals.currRevenue)}</p>
              <p className="text-xs font-bold text-slate-400 mt-1.5 tabular-nums">
                {yoyData.prevYear}: <span className="text-slate-600">{formatCurrency(yoyData.totals.prevRevenue)}</span>
              </p>
            </div>

            {/* YoY Unidades */}
            <div className="bg-white rounded-[2rem] p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                  Unidades {yoyData.prevYear} vs {yoyData.currYear}
                </p>
                {yoyData.totals.unitsGrowthPct !== null && (
                  <span className={`inline-flex items-center gap-0.5 text-[11px] font-black px-2.5 py-0.5 rounded-full tabular-nums ${
                    yoyData.totals.unitsGrowthPct >= 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {yoyData.totals.unitsGrowthPct >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                    {yoyData.totals.unitsGrowthPct >= 0 ? '+' : ''}{yoyData.totals.unitsGrowthPct.toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-3xl font-black text-slate-800 tabular-nums">
                {yoyData.totals.currUnits.toLocaleString('es-AR')} <span className="text-base font-bold text-slate-400">u</span>
              </p>
              <p className="text-xs font-bold text-slate-400 mt-1.5 tabular-nums">
                {yoyData.prevYear}: <span className="text-slate-600">{yoyData.totals.prevUnits.toLocaleString('es-AR')} u</span>
              </p>
            </div>

            {/* YoY Conversión s/ PAX */}
            <div className="bg-white rounded-[2rem] p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Conversión s/ PAX ({yoyCompany === 'all' ? 'Global' : yoyCompany})
                </p>
                <span className={`inline-flex items-center gap-0.5 text-[11px] font-black px-2.5 py-0.5 rounded-full tabular-nums ${
                  yoyData.totals.convDiffPp >= 0
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {yoyData.totals.convDiffPp >= 0 ? '+' : ''}{yoyData.totals.convDiffPp.toFixed(1)} pp
                </span>
              </div>
              <p className="text-3xl font-black text-slate-800 tabular-nums">{yoyData.totals.currConvPct.toFixed(1)}%</p>
              <p className="text-xs font-bold text-slate-400 mt-1.5 tabular-nums">
                {yoyData.prevYear}: <span className="text-slate-600">{yoyData.totals.prevConvPct.toFixed(1)}%</span>
              </p>
            </div>
          </div>

          {/* YoY CHART 1: FACTURACIÓN */}
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <DollarSign size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                    Facturación Interanual {yoyCurveMode === 'accumulated' ? 'Acumulada (YTD)' : 'Mes a Mes'} ($)
                  </h2>
                  <p className="text-sm text-slate-400 font-bold uppercase">
                    {yoyData.prevYear} vs {yoyData.currYear} — {yoyCompany === 'all' ? 'Todas las Empresas' : yoyCompany}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-[460px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {yoyCurveMode === 'accumulated' ? (
                  <AreaChart data={yoyData.series} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <defs>
                      <linearGradient id="gradCurrRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gradPrevRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 800, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }} tickFormatter={(val) => `$${(val / 1000000).toFixed(1)}M`} />
                    <Tooltip
                      formatter={(val: any) => formatCurrency(Number(val))}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px' }} />
                    <Area type="monotone" dataKey="prevRevenueAcc" name={`${yoyData.prevYear} Acumulado ($)`} stroke="#94a3b8" strokeWidth={2.5} fill="url(#gradPrevRev)" />
                    <Area type="monotone" dataKey="currRevenueAcc" name={`${yoyData.currYear} Acumulado ($)`} stroke="#10b981" strokeWidth={3} fill="url(#gradCurrRev)" />
                  </AreaChart>
                ) : (
                  <BarChart data={yoyData.series} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 800, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }} tickFormatter={(val) => `$${(val / 1000000).toFixed(1)}M`} />
                    <Tooltip
                      formatter={(val: any) => formatCurrency(Number(val))}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px' }} />
                    <Bar dataKey="prevRevenue" name={`${yoyData.prevYear} ($)`} fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={28} />
                    <Bar dataKey="currRevenue" name={`${yoyData.currYear} ($)`} fill="#10b981" radius={[6, 6, 0, 0]} barSize={28} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>

          {/* YoY CHART 2: UNIDADES */}
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                  <Package size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                    Unidades Interanual {yoyCurveMode === 'accumulated' ? 'Acumuladas (YTD)' : 'Mes a Mes'}
                  </h2>
                  <p className="text-sm text-slate-400 font-bold uppercase">
                    {yoyData.prevYear} vs {yoyData.currYear} — {yoyCompany === 'all' ? 'Todas las Empresas' : yoyCompany}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-[460px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {yoyCurveMode === 'accumulated' ? (
                  <AreaChart data={yoyData.series} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <defs>
                      <linearGradient id="gradCurrU" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gradPrevU" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 800, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }} />
                    <Tooltip
                      formatter={(val: any) => `${Number(val).toLocaleString('es-AR')} u`}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px' }} />
                    <Area type="monotone" dataKey="prevUnitsAcc" name={`${yoyData.prevYear} Acumulado (u)`} stroke="#94a3b8" strokeWidth={2.5} fill="url(#gradPrevU)" />
                    <Area type="monotone" dataKey="currUnitsAcc" name={`${yoyData.currYear} Acumulado (u)`} stroke="#4f46e5" strokeWidth={3} fill="url(#gradCurrU)" />
                  </AreaChart>
                ) : (
                  <BarChart data={yoyData.series} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 800, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }} />
                    <Tooltip
                      formatter={(val: any) => `${Number(val).toLocaleString('es-AR')} u`}
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                      itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                    />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '20px' }} />
                    <Bar dataKey="prevUnits" name={`${yoyData.prevYear} (u)`} fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={28} />
                    <Bar dataKey="currUnits" name={`${yoyData.currYear} (u)`} fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={28} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>

          {/* YoY TABLE BY COMPANY */}
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            <div className="mb-6">
              <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                Comparativa Interanual por Empresa ({yoyData.prevYear} vs {yoyData.currYear})
              </h2>
              <p className="text-xs text-slate-400 font-bold uppercase mt-1">
                Hacé clic en una empresa para filtrar los gráficos de arriba
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Empresa</th>
                    <th className="py-3 px-3 text-right">Unid. {yoyData.prevYear}</th>
                    <th className="py-3 px-3 text-right">Unid. {yoyData.currYear}</th>
                    <th className="py-3 px-3 text-right">Var. Unid.</th>
                    <th className="py-3 px-3 text-right">Fact. {yoyData.prevYear}</th>
                    <th className="py-3 px-3 text-right">Fact. {yoyData.currYear}</th>
                    <th className="py-3 px-3 text-right">Var. Fact.</th>
                    <th className="py-3 pl-3 text-right">Conv. {yoyData.prevYear} → {yoyData.currYear}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {yoyData.byCompany.map((row) => {
                    const isSelected = yoyCompany === row.empresa
                    return (
                      <tr
                        key={row.empresa}
                        onClick={() => setYoyCompany(isSelected ? 'all' : row.empresa)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3.5 pr-4 font-black text-slate-800 uppercase">{row.empresa}</td>
                        <td className="py-3.5 px-3 text-right font-bold text-slate-500 tabular-nums">{row.prevUnits.toLocaleString('es-AR')} u</td>
                        <td className="py-3.5 px-3 text-right font-black text-slate-800 tabular-nums">{row.currUnits.toLocaleString('es-AR')} u</td>
                        <td className="py-3.5 px-3 text-right tabular-nums">
                          {row.unitsGrowth !== null ? (
                            <span className={`font-black px-2 py-0.5 rounded-full text-[10px] ${
                              row.unitsGrowth >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {row.unitsGrowth >= 0 ? '+' : ''}{row.unitsGrowth.toFixed(0)}%
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-indigo-500 uppercase">Nueva</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-bold text-slate-500 tabular-nums">{formatCurrency(row.prevRevenue)}</td>
                        <td className="py-3.5 px-3 text-right font-black text-slate-800 tabular-nums">{formatCurrency(row.currRevenue)}</td>
                        <td className="py-3.5 px-3 text-right tabular-nums">
                          {row.revGrowth !== null ? (
                            <span className={`font-black px-2 py-0.5 rounded-full text-[10px] ${
                              row.revGrowth >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {row.revGrowth >= 0 ? '+' : ''}{row.revGrowth.toFixed(0)}%
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-indigo-500 uppercase">Nueva</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 text-right font-bold text-slate-600 tabular-nums">
                          {row.prevConv !== null ? `${row.prevConv.toFixed(1)}%` : '—'} → <span className="font-black text-indigo-700">{row.currConv !== null ? `${row.currConv.toFixed(1)}%` : '—'}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : chartData.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[2rem] p-20 text-center">
          <BarChart3 className="mx-auto text-slate-200 mb-4" size={64} />
          <p className="text-slate-400 font-bold uppercase tracking-widest">Sin datos para {selectedMonth === -1 ? "Todo el Año" : months[selectedMonth]} {selectedYear}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-12">
          
          {/* CHART 1: UNIDADES */}
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                  <Package size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Comparativa en Unidades</h2>
                  <p className="text-sm text-slate-400 font-bold uppercase">PAX Proyectado vs Sandwiches Vendidos</p>
                </div>
              </div>
            </div>

            <div className="h-[500px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    angle={viewMode === 'weekly' ? 0 : -90} 
                    textAnchor={viewMode === 'weekly' ? 'middle' : 'end'} 
                    interval={0} 
                    height={viewMode === 'weekly' ? 50 : 150}
                    tick={{ fontSize: 10, fontWeight: 800, fill: '#64748b' }}
                  />
                  <YAxis tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    align="right" 
                    iconType="circle"
                    wrapperStyle={{ paddingTop: '0', paddingBottom: '30px' }}
                  />
                  <Bar dataKey="proyectado" name="Proyectado" fill="#94a3b8" radius={[6, 6, 0, 0]} barSize={viewMode === 'weekly' ? 40 : 20} />
                  <Bar dataKey="vendido" name="Vendido" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={viewMode === 'weekly' ? 40 : 20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* CHART 2: PESOS */}
          <section className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <DollarSign size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Comparativa en Facturación ($)</h2>
                  <p className="text-sm text-slate-400 font-bold uppercase">Proyectado Estimado vs Realidad</p>
                </div>
              </div>
            </div>

            <div className="h-[500px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    angle={viewMode === 'weekly' ? 0 : -90} 
                    textAnchor={viewMode === 'weekly' ? 'middle' : 'end'} 
                    interval={0} 
                    height={viewMode === 'weekly' ? 50 : 150}
                    tick={{ fontSize: 10, fontWeight: 800, fill: '#64748b' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fontWeight: 600, fill: '#94a3b8' }}
                    tickFormatter={(val) => `$${val/1000}k`}
                  />
                  <Tooltip 
                    formatter={(val: any) => formatCurrency(Number(val))}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    itemStyle={{ fontWeight: 800, fontSize: '13px' }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    align="right" 
                    iconType="circle"
                    wrapperStyle={{ paddingTop: '0', paddingBottom: '30px' }}
                  />
                  <Bar dataKey="proyectado_pesos" name="Proyectado ($)" fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={viewMode === 'weekly' ? 40 : 20} />
                  <Bar dataKey="vendido_pesos" name="Vendido ($)" fill="#10b981" radius={[6, 6, 0, 0]} barSize={viewMode === 'weekly' ? 40 : 20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
