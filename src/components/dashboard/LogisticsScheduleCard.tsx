"use client"

import React, { useState, useEffect, useCallback } from "react"
import {
  Truck,
  Calendar,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Mail,
  Pencil,
  Save,
  X,
  Package,
  MapPin,
  FlaskConical,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import {
  getLogisticsScheduleStatusAction,
  updateLogisticsRecipientEmailAction,
  sendLogisticsScheduleManualAction,
  LogisticsScheduleStatusData,
} from "@/app/actions/logistics-schedule"
import type { LogisticsScheduleType } from "@/lib/logistics-email"

export default function LogisticsScheduleCard() {
  const [data, setData] = useState<LogisticsScheduleStatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<LogisticsScheduleType>("weekly")
  const [showPreviewList, setShowPreviewList] = useState(false)
  const [executing, setExecuting] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null)

  // Inline recipient email editing
  const [editingEmail, setEditingEmail] = useState(false)
  const [emailDraft, setEmailDraft] = useState("")
  const [savingEmail, setSavingEmail] = useState(false)

  const loadStatus = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getLogisticsScheduleStatusAction()
      if (res.success && res.data) {
        setData(res.data)
        setEmailDraft(res.data.recipientEmail)
      }
    } catch (err) {
      console.error("Error cargando estado de agenda logística:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const handleSaveEmail = async () => {
    setSavingEmail(true)
    setFeedback(null)
    const res = await updateLogisticsRecipientEmailAction(emailDraft)
    setSavingEmail(false)
    if (res.success) {
      setEditingEmail(false)
      setFeedback({ type: "success", message: `Destinatario actualizado a ${emailDraft.trim()}` })
      await loadStatus()
    } else {
      setFeedback({ type: "error", message: res.error || "No se pudo guardar el correo." })
    }
  }

  const handleManualSend = async (type: LogisticsScheduleType, testToAdminOnly: boolean) => {
    if (!data) return
    const preview = type === "weekly" ? data.weeklyPreview : data.monthlyPreview
    const label = type === "weekly" ? "PROYECCIÓN SEMANAL" : "CALENDARIO MENSUAL"

    const confirmMsg = testToAdminOnly
      ? `¿Enviar una PRUEBA de ${label} (${preview.periodLabel}) solo a tu correo (${data.ccEmail})?`
      : `¿Confirmás el envío de ${label} (${preview.periodLabel}) a Sergio (${data.recipientEmail}) con copia a ${data.ccEmail}?`

    if (!window.confirm(confirmMsg)) return

    setExecuting(testToAdminOnly ? `test-${type}` : `send-${type}`)
    setFeedback(null)
    try {
      const res = await sendLogisticsScheduleManualAction({
        type,
        testToAdminOnly,
        force: true,
      })

      if (res.success) {
        setFeedback({
          type: "success",
          message: testToAdminOnly
            ? `¡Correo de prueba (${label}) enviado a ${data.ccEmail}! (${preview.totalEvents} shows · ~${preview.totalEffectiveViandas} u.)`
            : `¡${label} enviado a ${data.recipientEmail} (CC: ${data.ccEmail})! (${preview.totalEvents} shows · ~${preview.totalEffectiveViandas} u.)`,
        })
        await loadStatus()
      } else {
        setFeedback({
          type: "error",
          message: `Error al enviar: ${res.error || "Resend rechazó el envío"}`,
        })
      }
    } catch (err: any) {
      setFeedback({ type: "error", message: err.message || "Error inesperado" })
    } finally {
      setExecuting(null)
    }
  }

  const activePreview = data ? (activeTab === "weekly" ? data.weeklyPreview : data.monthlyPreview) : null
  const activeLog = data ? (activeTab === "weekly" ? data.lastWeeklyLog : data.lastMonthlyLog) : null

  const isAlreadySentForCurrentPeriod = Boolean(
    activeLog &&
      activePreview &&
      activeLog.status === "SUCCESS" &&
      activeLog.period_start === activePreview.periodStart
  )

  return (
    <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl p-5 sm:p-8 shadow-xl relative overflow-hidden">
      {/* Subtle ambient glow */}
      <div className="absolute top-0 right-0 -mr-24 -mt-24 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-5 mb-5 relative z-10">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
            <Truck size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white flex flex-wrap items-center gap-2">
              Agenda Logística Automática (Sergio)
            </h3>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
              {!editingEmail ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    <Mail size={12} className="text-sky-400" />
                    Para: <strong className="text-slate-200">{data?.recipientEmail || "trasladosergio@hotmail.com"}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailDraft(data?.recipientEmail || "")
                      setEditingEmail(true)
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-400 hover:text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20 cursor-pointer"
                  >
                    <Pencil size={10} /> Editar
                  </button>
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="email"
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="bg-slate-800 border border-sky-500/40 rounded-lg px-2.5 py-1 text-xs text-white outline-none focus:border-sky-400 w-56"
                  />
                  <button
                    type="button"
                    onClick={handleSaveEmail}
                    disabled={savingEmail}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-black uppercase cursor-pointer disabled:opacity-50"
                  >
                    <Save size={11} /> Guardar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingEmail(false)}
                    className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
              <span className="text-slate-600">•</span>
              <span>
                CC: <strong className="text-slate-300">{data?.ccEmail || "fschottenfeld@gmail.com"}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls: Tab Switcher + Refresh */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-slate-800/90 border border-slate-700/70 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("weekly")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                activeTab === "weekly"
                  ? "bg-sky-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Semanal (Dom 18 hs)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("monthly")}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                activeTab === "monthly"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Mensual (Fin de mes 20 hs)
            </button>
          </div>

          <button
            type="button"
            onClick={loadStatus}
            disabled={loading || executing !== null}
            title="Refrescar proyección"
            className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="relative z-10 space-y-5">
        {/* Period & Status Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-800/60 border border-slate-700/60 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Calendar size={15} className="text-sky-400 shrink-0" />
            <div>
              <span className="text-slate-400">Período próximo envío: </span>
              <strong className="text-white">{activePreview?.periodLabel || "Calculando..."}</strong>
              {activePreview && (
                <span className="text-slate-500 ml-1.5 text-[11px]">
                  ({activePreview.periodStart} → {activePreview.periodEnd})
                </span>
              )}
            </div>
          </div>

          {isAlreadySentForCurrentPeriod ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-bold uppercase tracking-wider shrink-0">
              <CheckCircle2 size={13} /> Enviado para este período
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-bold uppercase tracking-wider shrink-0">
              <Clock size={13} />
              {activeTab === "weekly" ? "Programado Dom 18:00 hs" : "Programado último día 20:00 hs"}
            </span>
          )}
        </div>

        {/* Last Log Info */}
        {activeLog && (
          <div
            className={`px-4 py-3 rounded-2xl text-xs flex flex-wrap items-center justify-between gap-2 border ${
              activeLog.status === "SUCCESS"
                ? "bg-emerald-950/25 border-emerald-500/20 text-emerald-300"
                : "bg-rose-950/25 border-rose-500/20 text-rose-300"
            }`}
          >
            <div className="flex items-center gap-2">
              {activeLog.status === "SUCCESS" ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
              <span>
                <strong>Último envío ({activeLog.schedule_type === "WEEKLY" ? "Semanal" : "Mensual"}):</strong>{" "}
                {new Date(activeLog.triggered_at).toLocaleString("es-AR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}{" "}
                hs → <strong>{activeLog.recipient}</strong> ({activeLog.events_count} shows · ~{activeLog.estimated_viandas} u.)
              </span>
            </div>
            {activeLog.resend_email_id && (
              <span className="text-[10px] opacity-75 font-mono">ID: {activeLog.resend_email_id}</span>
            )}
            {activeLog.error_message && (
              <span className="text-rose-300 font-semibold">Error: {activeLog.error_message}</span>
            )}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Días Operativos</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{activePreview?.operatingDays ?? 0}</span>
              {(activePreview?.multiVenueDaysCount ?? 0) > 0 && (
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/30">
                  {activePreview?.multiVenueDaysCount} múltiple(s)
                </span>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
            <span className="text-[10px] font-bold uppercase text-emerald-300 tracking-wider block">Shows en Agenda</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-200">{activePreview?.totalEvents ?? 0}</span>
              <span className="text-[10px] font-semibold text-slate-400">
                ({activePreview?.confirmedCount ?? 0} conf. · {activePreview?.pendingCount ?? 0} a conf.)
              </span>
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
            <span className="text-[10px] font-bold uppercase text-sky-300 tracking-wider block">Pedidos Posibles</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-sky-200">~{activePreview?.totalEffectiveViandas ?? 0}</span>
              <span className="text-[10px] font-bold text-sky-300/70">u.</span>
              {(activePreview?.totalRealSold ?? 0) > 0 && (
                <span className="text-[10px] font-semibold text-emerald-300">
                  ({activePreview?.totalRealSold} vend.)
                </span>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5">
            <span className="text-[10px] font-bold uppercase text-violet-300 tracking-wider block">Bultos Estimados</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-violet-200">{activePreview?.totalEstimatedBoxes ?? 0}</span>
              <span className="text-[10px] font-bold text-violet-300/70">cajas (x10 u.)</span>
            </div>
          </div>
        </div>

        {/* Collapsible Live Shows Preview */}
        {activePreview && (
          <div className="bg-slate-950/50 border border-slate-800 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPreviewList((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Package size={14} className="text-sky-400" />
                Vista previa de shows incluidos ({activePreview.totalEvents})
              </span>
              {showPreviewList ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showPreviewList && (
              <div className="border-t border-slate-800 divide-y divide-slate-800/70 max-h-80 overflow-y-auto">
                {activePreview.days.length === 0 ? (
                  <p className="p-4 text-xs text-slate-400 italic text-center">
                    No hay eventos cargados en Gestión de Eventos para este período.
                  </p>
                ) : (
                  activePreview.days.map((day) => (
                    <div key={day.date} className="p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-sky-300 uppercase tracking-wider">
                          {day.dayShortLabel}
                        </span>
                        {day.isMultiVenueDay && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30">
                            ⚠️ Jornada múltiple ({day.distinctVenuesCount} venues)
                          </span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {day.events.map((ev) => (
                          <div
                            key={ev.id}
                            className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-black text-white uppercase">{ev.showName}</span>
                                <span
                                  className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                                    ev.isConfirmed
                                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                      : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                  }`}
                                >
                                  {ev.statusLabel}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                <MapPin size={11} className="text-slate-500 shrink-0" />
                                <span className="truncate">
                                  {ev.venueName}
                                  {ev.venueAddress ? ` — ${ev.venueAddress}` : ""}
                                </span>
                              </div>
                              <div className="text-[11px] text-indigo-300 font-semibold">
                                {ev.companiesSummaryText}
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                              <span className="font-black text-sky-200">
                                ~{ev.projectedViandas} u.
                                {ev.realSold > 0 && (
                                  <span className="text-emerald-400 font-bold text-[10px] ml-1">
                                    ({ev.realSold} vend.)
                                  </span>
                                )}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/25">
                                {ev.estimatedBoxes > 0 ? `${ev.estimatedBoxes} bulto(s)` : "A definir"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Feedback alert */}
        {feedback && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
              feedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            {feedback.type === "success" ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-400">
            {data?.logsTableAvailable === false
              ? "⚠️ Pendiente correr migración 041_logistics_schedule_logs.sql en Supabase para guardar historial."
              : "Los envíos automáticos corren vía Netlify Scheduled Functions + Resend."}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleManualSend(activeTab, true)}
              disabled={loading || executing !== null}
              className="flex-1 sm:flex-none justify-center px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <FlaskConical size={14} className="text-amber-400" />
              {executing === `test-${activeTab}` ? "Enviando..." : "Prueba a mi mail"}
            </button>

            <button
              type="button"
              onClick={() => handleManualSend(activeTab, false)}
              disabled={loading || executing !== null}
              className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-sky-900/30 transition cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              {executing === `send-${activeTab}`
                ? "Enviando..."
                : activeTab === "weekly"
                ? "Enviar Semanal a Sergio"
                : "Enviar Mensual a Sergio"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
