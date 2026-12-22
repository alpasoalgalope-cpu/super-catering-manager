"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import * as XLSX from "xlsx"
import {
  Wallet, Loader2, Download, ClipboardCopy, CheckCircle2, Search, AlertTriangle,
  CalendarCheck, Users, BadgeDollarSign, Clock
} from "lucide-react"
import {
  getRVCommissionLiquidationAction,
  setCommissionPaymentsAction,
  setCommissionPaxOverrideAction,
  updateCoordinatorAliasAction,
  CommissionRow
} from "@/app/actions/commissions"

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
]

const formatCurrency = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n)

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-")
  return `${d}/${m}/${y}`
}

const todayArg = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date())

type StatusFilter = "all" | "pending" | "paid"

export default function CommissionLiquidator() {
  const [rows, setRows] = useState<CommissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [aliasAvailable, setAliasAvailable] = useState(true)
  const [paymentsAvailable, setPaymentsAvailable] = useState(true)
  const [meta, setMeta] = useState({ commissionPerUnit: 1000, bonusThresholdPct: 70, bonusAmount: 10000 })

  const [year, setYear] = useState<number>(new Date().getFullYear())
  const [month, setMonth] = useState<number>(-1)
  const [status, setStatus] = useState<StatusFilter>("all")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkDate, setBulkDate] = useState<string>(todayArg())
  const [toast, setToast] = useState<{ type: "ok" | "error"; text: string } | null>(null)
  const [showSummary, setShowSummary] = useState(true)

  const notify = (type: "ok" | "error", text: string) => {
    setToast({ type, text })
    setTimeout(() => setToast(null), 3500)
  }

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getRVCommissionLiquidationAction()
    if (!res.success) {
      setError(res.error || "Error al cargar la liquidación")
    } else {
      setError(null)
      setRows(res.rows)
      setAliasAvailable(res.aliasAvailable)
      setPaymentsAvailable(res.paymentsAvailable)
      setMeta({
        commissionPerUnit: res.commissionPerUnit,
        bonusThresholdPct: res.bonusThresholdPct,
        bonusAmount: res.bonusAmount
      })
      // Si no hay datos para el año actual, saltar al último año con datos
      const years = Array.from(new Set(res.rows.map((r) => Number(r.fecha.slice(0, 4)))))
      if (years.length > 0 && !years.includes(new Date().getFullYear())) {
        setYear(Math.max(...years))
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const availableYears = useMemo(() => {
    const ys = Array.from(new Set(rows.map((r) => Number(r.fecha.slice(0, 4)))))
    if (!ys.includes(year)) ys.push(year)
    return ys.sort((a, b) => b - a)
  }, [rows, year])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      const y = Number(r.fecha.slice(0, 4))
      const m = Number(r.fecha.slice(5, 7)) - 1
      if (y !== year) return false
      if (month !== -1 && m !== month) return false
      if (status === "pending" && r.isPaid) return false
      if (status === "paid" && !r.isPaid) return false
      if (q) {
        const hay = `${r.referente} ${r.alias} ${r.recital} ${r.venue}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [rows, year, month, status, search])

  const totals = useMemo(() => {
    const total = filtered.reduce((a, r) => a + r.total, 0)
    const paid = filtered.filter((r) => r.isPaid).reduce((a, r) => a + r.total, 0)
    return {
      total,
      paid,
      pending: total - paid,
      units: filtered.reduce((a, r) => a + r.vendidos, 0),
      count: filtered.length
    }
  }, [filtered])

  const summaryByReferente = useMemo(() => {
    const map = new Map<string, {
      referente: string; alias: string; viajes: number; vendidos: number
      comisiones: number; adicional: number; total: number; pendiente: number
    }>()
    filtered.forEach((r) => {
      const k = r.referente
      if (!map.has(k)) {
        map.set(k, { referente: r.referente, alias: r.alias, viajes: 0, vendidos: 0, comisiones: 0, adicional: 0, total: 0, pendiente: 0 })
      }
      const s = map.get(k)!
      if (!s.alias && r.alias) s.alias = r.alias
      s.viajes += 1
      s.vendidos += r.vendidos
      s.comisiones += r.comisiones
      s.adicional += r.comisionAd
      s.total += r.total
      if (!r.isPaid) s.pendiente += r.total
    })
    return Array.from(map.values()).sort((a, b) => b.pendiente - a.pendiente || b.total - a.total)
  }, [filtered])

  // ---------- Mutations ----------
  const applyPaid = async (targets: CommissionRow[], isPaid: boolean, paidAt: string) => {
    if (targets.length === 0) return
    const keys = new Set(targets.map((t) => t.key))
    const prev = rows
    setRows((rs) => rs.map((r) => (keys.has(r.key) ? { ...r, isPaid, paidAt: isPaid ? paidAt : null } : r)))
    const res = await setCommissionPaymentsAction(
      targets.map((t) => ({
        eventMasterId: t.eventMasterId,
        coordinatorKey: t.coordinatorKey,
        coordinatorId: t.coordinatorId,
        isPaid,
        paidAt: isPaid ? paidAt : null,
        paidAmount: t.total
      }))
    )
    if (!res.success) {
      setRows(prev)
      if (res.missingTable) setPaymentsAvailable(false)
      notify("error", res.error || "No se pudo guardar el pago")
    } else {
      notify("ok", isPaid ? `${targets.length} comisión(es) marcada(s) como pagada(s)` : "Pago desmarcado")
    }
  }

  const togglePaid = (r: CommissionRow) => applyPaid([r], !r.isPaid, r.paidAt || bulkDate || todayArg())

  const changePaidDate = (r: CommissionRow, date: string) => {
    if (!date) return
    applyPaid([r], true, date)
  }

  const markSelectedPaid = async () => {
    const targets = filtered.filter((r) => selected.has(r.key) && !r.isPaid)
    if (targets.length === 0) {
      notify("error", "No hay comisiones pendientes seleccionadas")
      return
    }
    await applyPaid(targets, true, bulkDate || todayArg())
    setSelected(new Set())
  }

  const savePax = async (r: CommissionRow, raw: string) => {
    const trimmed = raw.trim()
    const value = trimmed === "" ? null : Math.max(0, Math.round(Number(trimmed)))
    if (value !== null && Number.isNaN(value)) return
    if (value === r.pax && r.paxOverride !== null) return
    if (value === null && r.paxOverride === null) return
    const res = await setCommissionPaxOverrideAction({
      eventMasterId: r.eventMasterId,
      coordinatorKey: r.coordinatorKey,
      coordinatorId: r.coordinatorId,
      pax: value
    })
    if (!res.success) {
      if (res.missingTable) setPaymentsAvailable(false)
      notify("error", res.error || "No se pudo guardar el PAX")
      return
    }
    await load()
    notify("ok", "PAX actualizado")
  }

  const saveAlias = async (r: CommissionRow, value: string) => {
    if (!r.coordinatorId) return
    if (value.trim() === r.alias) return
    const res = await updateCoordinatorAliasAction(r.coordinatorId, value)
    if (!res.success) {
      if (res.missingColumn) setAliasAvailable(false)
      notify("error", res.error || "No se pudo guardar el alias")
      return
    }
    setRows((rs) => rs.map((x) => (x.coordinatorId === r.coordinatorId ? { ...x, alias: value.trim() } : x)))
    notify("ok", `Alias de ${r.referente} actualizado`)
  }

  // ---------- Selection ----------
  const allVisibleSelected = filtered.length > 0 && filtered.every((r) => selected.has(r.key))
  const toggleAllVisible = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) filtered.forEach((r) => next.delete(r.key))
      else filtered.forEach((r) => next.add(r.key))
      return next
    })
  }
  const toggleOne = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  // ---------- Export ----------
  const exportHeaders = ["Fecha", "Referente", "Recital", "Venue", "PAX", "Proyección", "Vendidos", "Ratio", "Comisión", "Comisiones", "Comision Ad", "Alias"]

  const exportMatrix = (): (string | number)[][] =>
    filtered.map((r) => [
      formatDate(r.fecha),
      r.referente,
      r.recital,
      r.venue,
      r.pax,
      r.proyeccion,
      r.vendidos,
      `${Math.round(r.ratio)}%`,
      r.comisionUnit,
      r.comisiones,
      r.comisionAd,
      r.alias
    ])

  const copyForExcel = async () => {
    const lines = [exportHeaders.join("\t"), ...exportMatrix().map((l) => l.join("\t"))]
    try {
      await navigator.clipboard.writeText(lines.join("\n"))
      notify("ok", `${filtered.length} filas copiadas — pegalas directo en tu Excel`)
    } catch {
      notify("error", "No se pudo copiar al portapapeles")
    }
  }

  const downloadXlsx = () => {
    const wb = XLSX.utils.book_new()

    const detail = [
      exportHeaders,
      ...filtered.map((r) => [
        formatDate(r.fecha), r.referente, r.recital, r.venue, r.pax, r.proyeccion, r.vendidos,
        r.ratio / 100, r.comisionUnit, r.comisiones, r.comisionAd, r.alias
      ])
    ]
    const ws1 = XLSX.utils.aoa_to_sheet(detail)
    for (let i = 1; i < detail.length; i++) {
      const ratioCell = ws1[XLSX.utils.encode_cell({ r: i, c: 7 })]
      if (ratioCell) ratioCell.z = "0%"
      ;[8, 9, 10].forEach((c) => {
        const cell = ws1[XLSX.utils.encode_cell({ r: i, c })]
        if (cell) cell.z = '"$" #,##0'
      })
    }
    ws1["!cols"] = [{ wch: 12 }, { wch: 20 }, { wch: 30 }, { wch: 22 }, { wch: 6 }, { wch: 11 }, { wch: 9 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 24 }]
    XLSX.utils.book_append_sheet(wb, ws1, "Liquidación")

    const summary = [
      ["Referente", "Alias", "Viajes", "Vendidos", "Comisiones", "Adicional", "Total", "Pendiente de pago"],
      ...summaryByReferente.map((s) => [s.referente, s.alias, s.viajes, s.vendidos, s.comisiones, s.adicional, s.total, s.pendiente])
    ]
    const ws2 = XLSX.utils.aoa_to_sheet(summary)
    for (let i = 1; i < summary.length; i++) {
      ;[4, 5, 6, 7].forEach((c) => {
        const cell = ws2[XLSX.utils.encode_cell({ r: i, c })]
        if (cell) cell.z = '"$" #,##0'
      })
    }
    ws2["!cols"] = [{ wch: 22 }, { wch: 26 }, { wch: 8 }, { wch: 10 }, { wch: 13 }, { wch: 12 }, { wch: 13 }, { wch: 18 }]
    XLSX.utils.book_append_sheet(wb, ws2, "Resumen por referente")

    const label = month === -1 ? `${year}` : `${year}-${String(month + 1).padStart(2, "0")}`
    XLSX.writeFile(wb, `Liquidacion_Comisiones_RV_${label}.xlsx`)
  }

  // ---------- Render ----------
  return (
    <div className="bg-white rounded-3xl sm:rounded-[3rem] p-4 sm:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase italic flex items-center gap-2">
            <Wallet className="text-emerald-600" size={26} /> Liquidador de Comisiones
          </h2>
          <p className="text-slate-500 font-medium text-sm mt-1 max-w-3xl">
            Una fila por referente y evento. Comisión de {formatCurrency(meta.commissionPerUnit)} por vianda vendida
            + adicional de {formatCurrency(meta.bonusAmount)} cuando el ratio (vendidos / PAX) llega al {meta.bonusThresholdPct}%.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={copyForExcel}
            disabled={filtered.length === 0}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition disabled:opacity-40 cursor-pointer"
          >
            <ClipboardCopy size={14} /> Copiar para Excel
          </button>
          <button
            onClick={downloadXlsx}
            disabled={filtered.length === 0}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition disabled:opacity-40 cursor-pointer"
          >
            <Download size={14} /> Descargar .xlsx
          </button>
        </div>
      </div>

      {/* Migration warnings */}
      {(!paymentsAvailable || !aliasAvailable) && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div>
            Falta ejecutar la migración <code className="bg-amber-100 px-1.5 py-0.5 rounded">036_coordinator_alias_and_rv_commissions.sql</code> en el SQL Editor de Supabase
            {!paymentsAvailable && " para poder registrar pagos y PAX declarados"}
            {!paymentsAvailable && !aliasAvailable && " y"}
            {!aliasAvailable && " para habilitar los alias de coordinadores"}.
            Mientras tanto la tabla se puede ver y exportar.
          </div>
        </div>
      )}

      {error && <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-xs font-bold">{error}</div>}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><BadgeDollarSign size={12} /> Total a liquidar</p>
          <p className="text-2xl font-black text-slate-800 tabular-nums mt-1">{formatCurrency(totals.total)}</p>
          <p className="text-[11px] font-bold text-slate-400 mt-0.5">{totals.count} filas · {totals.units.toLocaleString("es-AR")} vendidos</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-1"><Clock size={12} /> Pendiente de pago</p>
          <p className="text-2xl font-black text-amber-700 tabular-nums mt-1">{formatCurrency(totals.pending)}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1"><CheckCircle2 size={12} /> Ya pagado</p>
          <p className="text-2xl font-black text-emerald-700 tabular-nums mt-1">{formatCurrency(totals.paid)}</p>
        </div>
        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4">
          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1"><Users size={12} /> Referentes</p>
          <p className="text-2xl font-black text-indigo-700 tabular-nums mt-1">{summaryByReferente.length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-700 cursor-pointer">
          {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-700 cursor-pointer">
          <option value={-1}>Todos los meses</option>
          {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
        </select>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {([["all", "Todos"], ["pending", "Pendientes"], ["paid", "Pagados"]] as [StatusFilter, string][]).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setStatus(v)}
              className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition cursor-pointer ${status === v ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={13} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar referente, alias, recital o venue..."
            className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-400"
          />
        </div>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 p-3 pl-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
          <span className="text-xs font-black text-indigo-700">{selected.size} seleccionada(s)</span>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
            Fecha de pago
            <input type="date" value={bulkDate} onChange={(e) => setBulkDate(e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white" />
          </label>
          <button onClick={markSelectedPaid} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer">
            <CalendarCheck size={13} /> Marcar como pagadas
          </button>
          <button onClick={() => setSelected(new Set())} className="text-[11px] font-black text-slate-400 hover:text-slate-600 uppercase cursor-pointer">Limpiar</button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
          <Loader2 className="animate-spin mb-2" size={30} />
          <p className="text-xs font-bold uppercase tracking-wider">Calculando comisiones...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50 text-slate-400 text-xs font-black uppercase tracking-widest">
          Sin comisiones para este filtro
        </div>
      ) : (
        <div className="border border-slate-200 rounded-[2rem] overflow-hidden">
          <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3 pl-4 pr-2">
                    <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} className="cursor-pointer" />
                  </th>
                  <th className="py-3 px-3">Fecha</th>
                  <th className="py-3 px-3">Referente</th>
                  <th className="py-3 px-3">Alias</th>
                  <th className="py-3 px-3">Recital</th>
                  <th className="py-3 px-3">Venue</th>
                  <th className="py-3 px-3 text-right">PAX</th>
                  <th className="py-3 px-3 text-right">Proyec.</th>
                  <th className="py-3 px-3 text-right">Vendidos</th>
                  <th className="py-3 px-3 text-right">Ratio</th>
                  <th className="py-3 px-3 text-right">Comisión</th>
                  <th className="py-3 px-3 text-right">Comisiones</th>
                  <th className="py-3 px-3 text-right">Comisión Ad</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3 text-center">Pagado</th>
                  <th className="py-3 pl-3 pr-4">Fecha pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.key} className={`transition ${r.isPaid ? "bg-emerald-50/40" : "hover:bg-slate-50/60"}`}>
                    <td className="py-2.5 pl-4 pr-2">
                      <input type="checkbox" checked={selected.has(r.key)} onChange={() => toggleOne(r.key)} className="cursor-pointer" />
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-600 tabular-nums whitespace-nowrap">{formatDate(r.fecha)}</td>
                    <td className="py-2.5 px-3 font-black text-slate-800 whitespace-nowrap">{r.referente}</td>
                    <td className="py-2.5 px-3">
                      {r.coordinatorId ? (
                        <input
                          defaultValue={r.alias}
                          key={`${r.coordinatorId}-${r.alias}`}
                          onBlur={(e) => saveAlias(r, e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
                          placeholder="—"
                          title="Editá el alias y presioná Enter"
                          className="w-36 bg-transparent border-b border-dashed border-slate-300 focus:border-indigo-400 outline-none text-[11px] font-bold text-indigo-700 placeholder:text-slate-300"
                        />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-700 max-w-[190px] truncate" title={r.recital}>{r.recital}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-500 whitespace-nowrap">{r.venue}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {r.paxIsEstimated && <span title="PAX repartido automáticamente entre los referentes del evento. Editalo si declararon otro número." className="text-amber-500 font-black">~</span>}
                        <input
                          type="number"
                          min={0}
                          defaultValue={r.pax}
                          key={`${r.key}-${r.pax}`}
                          onBlur={(e) => savePax(r, e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }}
                          className={`w-14 text-right bg-transparent border-b border-dashed outline-none font-black tabular-nums focus:border-indigo-400 ${r.paxOverride !== null ? "border-indigo-300 text-indigo-700" : "border-slate-200 text-slate-700"}`}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-500 tabular-nums">{r.proyeccion}</td>
                    <td className="py-2.5 px-3 text-right font-black text-slate-800 tabular-nums">{r.vendidos}</td>
                    <td className={`py-2.5 px-3 text-right font-black tabular-nums ${r.comisionAd > 0 ? "text-emerald-600" : "text-slate-600"}`}>{Math.round(r.ratio)}%</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-500 tabular-nums">{formatCurrency(r.comisionUnit)}</td>
                    <td className="py-2.5 px-3 text-right font-black text-slate-800 tabular-nums">{formatCurrency(r.comisiones)}</td>
                    <td className="py-2.5 px-3 text-right font-black tabular-nums text-emerald-600">{r.comisionAd > 0 ? formatCurrency(r.comisionAd) : <span className="text-slate-300">$ -</span>}</td>
                    <td className="py-2.5 px-3 text-right font-black text-slate-900 tabular-nums">{formatCurrency(r.total)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => togglePaid(r)}
                        title={r.isPaid ? "Marcar como pendiente" : "Marcar como pagada"}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition cursor-pointer ${r.isPaid ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 hover:border-emerald-400 text-transparent"}`}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                    </td>
                    <td className="py-2.5 pl-3 pr-4">
                      {r.isPaid ? (
                        <input
                          type="date"
                          value={r.paidAt || ""}
                          onChange={(e) => changePaidDate(r, e.target.value)}
                          className="border border-emerald-200 bg-white rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-700"
                        />
                      ) : (
                        <span className="text-slate-300 text-[11px] font-bold">Pendiente</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200 font-black text-slate-700">
                  <td colSpan={8} className="py-3 pl-4 text-[10px] uppercase tracking-wider text-slate-400">Totales del filtro</td>
                  <td className="py-3 px-3 text-right tabular-nums">{totals.units.toLocaleString("es-AR")}</td>
                  <td colSpan={2}></td>
                  <td className="py-3 px-3 text-right tabular-nums">{formatCurrency(filtered.reduce((a, r) => a + r.comisiones, 0))}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-emerald-600">{formatCurrency(filtered.reduce((a, r) => a + r.comisionAd, 0))}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-900">{formatCurrency(totals.total)}</td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Summary by referente */}
      {!loading && summaryByReferente.length > 0 && (
        <div className="space-y-3">
          <button
            onClick={() => setShowSummary((s) => !s)}
            className="text-[11px] font-black uppercase tracking-widest text-indigo-600 hover:underline cursor-pointer"
          >
            {showSummary ? "Ocultar" : "Ver"} resumen por referente (para transferir)
          </button>
          {showSummary && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-200">
                    <th className="py-2.5 pl-4 text-left">Referente</th>
                    <th className="py-2.5 px-3 text-left">Alias</th>
                    <th className="py-2.5 px-3 text-right">Viajes</th>
                    <th className="py-2.5 px-3 text-right">Vendidos</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 pr-4 pl-3 text-right">Pendiente de pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaryByReferente.map((s) => (
                    <tr key={s.referente}>
                      <td className="py-2.5 pl-4 font-black text-slate-800">{s.referente}</td>
                      <td className="py-2.5 px-3 font-bold text-indigo-700">{s.alias || <span className="text-slate-300">—</span>}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-600 tabular-nums">{s.viajes}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-600 tabular-nums">{s.vendidos}</td>
                      <td className="py-2.5 px-3 text-right font-black text-slate-800 tabular-nums">{formatCurrency(s.total)}</td>
                      <td className={`py-2.5 pr-4 pl-3 text-right font-black tabular-nums ${s.pendiente > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                        {s.pendiente > 0 ? formatCurrency(s.pendiente) : "Al día"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl text-xs font-black flex items-center gap-2 ${toast.type === "ok" ? "bg-slate-900 text-white" : "bg-rose-600 text-white"}`}>
          {toast.type === "ok" ? <CheckCircle2 size={15} className="text-emerald-400" /> : <AlertTriangle size={15} />}
          {toast.text}
        </div>
      )}
    </div>
  )
}
