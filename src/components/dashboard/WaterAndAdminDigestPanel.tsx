"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  Mail,
  Send,
  CalendarCheck,
  Wallet,
  Smile,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
} from "lucide-react"
import {
  getAdminDigestDashboardAction,
  quickAdjustWaterStockAction,
  triggerWeeklyAdminDigestNowAction,
  AdminDigestDashboardState,
} from "@/app/actions/admin-digest"

const formatCurrency = (n: number) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(Math.round(n || 0))

export default function WaterAndAdminDigestPanel() {
  const [state, setState] = useState<AdminDigestDashboardState | null>(null)
  const [loading, setLoading] = useState(true)
  const [adjusting, setAdjusting] = useState(false)
  const [customPacks, setCustomPacks] = useState("")
  const [showWaterShows, setShowWaterShows] = useState(false)
  const [sendingDigest, setSendingDigest] = useState(false)
  const [feedback, setFeedback] = useState<{ scope: "water" | "digest"; type: "ok" | "error"; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminDigestDashboardAction()
      if (res.success && res.data) {
        setState(res.data)
      }
    } catch (err) {
      console.error("Error loading Water & Admin Digest panel:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleQuickAddPacks = async (packs: number) => {
    if (!state || packs === 0) return
    const deltaBottles = packs * state.digest.water.packSize
    setAdjusting(true)
    setFeedback(null)
    const res = await quickAdjustWaterStockAction(deltaBottles)
    setAdjusting(false)
    if (res.success) {
      setCustomPacks("")
      setFeedback({
        scope: "water",
        type: "ok",
        text: `Stock actualizado: ${packs > 0 ? `+${packs}` : packs} pack(s) (${deltaBottles > 0 ? `+${deltaBottles}` : deltaBottles} bot.) → ${res.newStock} u.`,
      })
      await load()
    } else {
      setFeedback({ scope: "water", type: "error", text: res.error || "Error al actualizar stock" })
    }
  }

  const handleSendDigestNow = async () => {
    if (!window.confirm("¿Enviar ahora el correo de Cierre Semanal Administrativo a fschottenfeld@gmail.com?")) return
    setSendingDigest(true)
    setFeedback(null)
    const res = await triggerWeeklyAdminDigestNowAction()
    setSendingDigest(false)
    if (res.success) {
      setFeedback({
        scope: "digest",
        type: "ok",
        text: "¡Resumen semanal enviado a fschottenfeld@gmail.com!",
      })
      await load()
    } else {
      setFeedback({
        scope: "digest",
        type: "error",
        text: res.error || "Error al enviar correo",
      })
    }
  }

  const water = state?.digest.water
  const digest = state?.digest

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* CARD 1: STOCK DE BEBIDAS (AGUAS) + ALERTA PRÓXIMOS 7 DÍAS */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
                  water?.status === "CRITICAL"
                    ? "bg-rose-50 text-rose-600 border-rose-200"
                    : water?.status === "LOW"
                    ? "bg-amber-50 text-amber-600 border-amber-200"
                    : "bg-sky-50 text-sky-600 border-sky-200"
                }`}
              >
                <Droplets size={22} />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 block">
                  Stock de Bebidas en Vivo
                </span>
                <h3 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                  {water?.productName || "Agua sin Gas"}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                href="/inventario/stock"
                className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 px-2.5 py-1.5 rounded-xl transition"
              >
                Ver Stock
              </Link>
              <button
                type="button"
                onClick={load}
                disabled={loading || adjusting}
                title="Refrescar stock"
                className="p-1.5 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 transition cursor-pointer"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* 3 Main Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Stock Actual</span>
              <p className="text-2xl font-black text-slate-900 tabular-nums mt-0.5">
                {water ? water.currentStock.toLocaleString("es-AR") : "—"}
              </p>
              <span className="text-[10px] font-bold text-slate-500">
                {water
                  ? `${water.currentPacksFull} packs x${water.packSize}${water.currentBottlesRemainder > 0 ? ` +${water.currentBottlesRemainder}` : ""}`
                  : "..."}
              </span>
            </div>

            <div className="bg-sky-50/70 border border-sky-200/80 rounded-2xl p-3">
              <span className="text-[9px] font-black uppercase text-sky-600 tracking-wider block">Próx. 7 Días</span>
              <p className="text-2xl font-black text-sky-900 tabular-nums mt-0.5">
                ~{water ? water.pendingDemandBottles.toLocaleString("es-AR") : "—"}
              </p>
              <span className="text-[10px] font-bold text-sky-700/80">
                {water && water.alreadyDeductedBottles > 0
                  ? `+${water.alreadyDeductedBottles} ya desc.`
                  : "Pend. de descontar"}
              </span>
            </div>

            <div
              className={`rounded-2xl p-3 border ${
                water?.status === "CRITICAL"
                  ? "bg-rose-50 border-rose-200"
                  : water?.status === "LOW"
                  ? "bg-amber-50 border-amber-200"
                  : "bg-emerald-50 border-emerald-200"
              }`}
            >
              <span
                className={`text-[9px] font-black uppercase tracking-wider block ${
                  water?.status === "CRITICAL"
                    ? "text-rose-600"
                    : water?.status === "LOW"
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                {water?.status === "CRITICAL" ? "Faltan Comprar" : "Saldo 7 Días"}
              </span>
              <p
                className={`text-2xl font-black tabular-nums mt-0.5 ${
                  water?.status === "CRITICAL"
                    ? "text-rose-700"
                    : water?.status === "LOW"
                    ? "text-amber-800"
                    : "text-emerald-700"
                }`}
              >
                {water
                  ? water.status === "CRITICAL"
                    ? `${water.packsToBuy} pk`
                    : `${water.projectedBalance > 0 ? "+" : ""}${water.projectedBalance}`
                  : "—"}
              </p>
              <span
                className={`text-[10px] font-bold ${
                  water?.status === "CRITICAL"
                    ? "text-rose-600"
                    : water?.status === "LOW"
                    ? "text-amber-700"
                    : "text-emerald-700/80"
                }`}
              >
                {water?.status === "CRITICAL"
                  ? `${water.missingBottles} bot. faltantes`
                  : water?.status === "LOW"
                  ? "Stock justo"
                  : "Cobertura OK"}
              </span>
            </div>
          </div>

          {/* Traffic Light Banner */}
          {water && (
            <div
              className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                water.status === "CRITICAL"
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : water.status === "LOW"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {water.status === "OK" ? (
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle
                  size={16}
                  className={`shrink-0 ${water.status === "CRITICAL" ? "text-rose-600" : "text-amber-600"}`}
                />
              )}
              <span>
                {water.status === "CRITICAL"
                  ? `Pedí al menos ${water.packsToBuy} pack(s) de ${water.packSize} (${water.missingBottles} bot.) antes del finde.`
                  : water.status === "LOW"
                  ? `Alcanza justo: te quedarían ${water.projectedBalance} botellas de margen tras los próximos 7 días.`
                  : `Stock cubierto para los próximos 7 días (sobran ${water.projectedBalance} botellas).`}
              </span>
            </div>
          )}

          {/* Expandable upcoming 7-day water demand */}
          {water && water.upcomingShows.length > 0 && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowWaterShows((v) => !v)}
                className="w-full px-3.5 py-2 flex items-center justify-between text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <span>Ver detalle por show ({water.upcomingShows.length} próximos 7 días)</span>
                {showWaterShows ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showWaterShows && (
                <div className="border-t border-slate-200/70 divide-y divide-slate-200/50 max-h-40 overflow-y-auto px-3.5 py-1">
                  {water.upcomingShows.map((s) => (
                    <div key={s.eventId} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0">
                        <span className="font-black text-slate-800">{s.eventDate.slice(8, 10)}/{s.eventDate.slice(5, 7)}</span>{" "}
                        <span className="font-bold text-slate-700">{s.showName}</span>
                        <span className="text-slate-400"> · {s.companiesLabel}</span>
                      </div>
                      <span className="font-black text-sky-700 shrink-0">
                        {s.pendingWater > 0 ? `~${s.pendingWater} u.` : `${s.alreadyDeductedWater} desc.`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Add Packs Bar right on Dashboard */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
              Sumar compra rápida:
            </span>
            {[1, 5, 10].map((pk) => (
              <button
                key={pk}
                type="button"
                disabled={adjusting || loading}
                onClick={() => handleQuickAddPacks(pk)}
                className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 text-[11px] font-black transition cursor-pointer disabled:opacity-50"
              >
                +{pk} pk ({pk * (water?.packSize || 12)})
              </button>
            ))}
            <div className="flex items-center gap-1 ml-auto">
              <input
                type="text"
                inputMode="numeric"
                placeholder="Packs"
                value={customPacks}
                onChange={(e) => setCustomPacks(e.target.value.replace(/\D/g, ""))}
                className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center outline-none focus:border-sky-400"
              />
              <button
                type="button"
                disabled={adjusting || !Number(customPacks)}
                onClick={() => handleQuickAddPacks(Number(customPacks))}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer disabled:opacity-40"
                title="Sumar packs ingresados"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {feedback?.scope === "water" && (
            <p className={`text-[11px] font-bold ${feedback.type === "ok" ? "text-emerald-600" : "text-rose-600"}`}>
              {feedback.text}
            </p>
          )}
        </div>
      </div>

      {/* CARD 2: CIERRE SEMANAL ADMINISTRATIVO (LUNES 10:00 HS) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center shrink-0">
                <Mail size={20} />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 block">
                  Resumen Automático · Lunes 10:00 hs
                </span>
                <h3 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                  Cierre Semanal Administrativo
                </h3>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black uppercase shrink-0">
              <Clock size={11} /> Lun 10 hs
            </span>
          </div>

          {/* 3 Actionable Weekly Checklist Items */}
          <div className="space-y-2.5">
            <Link
              href="/settings/eventos"
              className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-200 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-amber-100/80 text-amber-700 shrink-0">
                  <CalendarCheck size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-800 truncate">Shows pasados sin pasar a &ldquo;Ejecutado&rdquo;</p>
                  <p className="text-[10px] font-semibold text-slate-400">Últimos 21 días pendientes de cierre</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-black ${
                    (digest?.pendingToExecute.length || 0) > 0
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {digest ? digest.pendingToExecute.length : "—"}
                </span>
                <ArrowRight size={14} className="text-slate-300 group-hover:text-indigo-500 transition" />
              </div>
            </Link>

            <Link
              href="/informes/rv-traslados"
              className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-200 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-emerald-100/80 text-emerald-700 shrink-0">
                  <Wallet size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-800 truncate">Comisiones RV pendientes de transferir</p>
                  <p className="text-[10px] font-semibold text-slate-400">
                    {digest
                      ? `${digest.pendingCommissions.byCoordinator.length} referente(s) · ${digest.pendingCommissions.pendingRowsCount} fila(s)`
                      : "Calculando..."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-black tabular-nums ${
                    (digest?.pendingCommissions.totalPendingAmount || 0) > 0
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {digest ? formatCurrency(digest.pendingCommissions.totalPendingAmount) : "—"}
                </span>
                <ArrowRight size={14} className="text-slate-300 group-hover:text-indigo-500 transition" />
              </div>
            </Link>

            <Link
              href="/informes/satisfaccion"
              className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-200 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-violet-100/80 text-violet-700 shrink-0">
                  <Smile size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-800 truncate">Encuestas de satisfacción sin cargar</p>
                  <p className="text-[10px] font-semibold text-slate-400">Shows ejecutados en los últimos 30 días</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-black ${
                    (digest?.pendingSatisfaction.length || 0) > 0
                      ? "bg-violet-100 text-violet-800"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {digest ? digest.pendingSatisfaction.length : "—"}
                </span>
                <ArrowRight size={14} className="text-slate-300 group-hover:text-indigo-500 transition" />
              </div>
            </Link>
          </div>
        </div>

        {/* Footer + Send Now Button */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-[11px] text-slate-500">
            {state?.lastSent ? (
              <span>
                Último envío:{" "}
                <strong className="text-slate-700">
                  {new Date(state.lastSent.sentAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })} hs
                </strong>
              </span>
            ) : (
              <span>Destinatario: <strong className="text-slate-700">fschottenfeld@gmail.com</strong></span>
            )}
            {feedback?.scope === "digest" && (
              <p className={`font-bold mt-0.5 ${feedback.type === "ok" ? "text-emerald-600" : "text-rose-600"}`}>
                {feedback.text}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleSendDigestNow}
            disabled={loading || sendingDigest}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send size={13} />
            {sendingDigest ? "Enviando..." : "Enviar Resumen Ahora"}
          </button>
        </div>
      </div>
    </div>
  )
}
