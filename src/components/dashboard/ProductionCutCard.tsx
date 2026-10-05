"use client"

import React, { useState, useEffect } from "react"
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle, 
  Zap, 
  RefreshCw, 
  Mail, 
  Utensils, 
  Droplet, 
  Wheat, 
  Calendar,
  AlertCircle
} from "lucide-react"
import { 
  getTomorrowProductionCutStatusAction, 
  sendDailyProductionCutAction,
  ProductionCutStatusData 
} from "@/app/actions/online-sales"

export default function ProductionCutCard() {
  const [data, setData] = useState<ProductionCutStatusData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [executing, setExecuting] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const loadStatus = async () => {
    setLoading(true)
    try {
      const res = await getTomorrowProductionCutStatusAction()
      if (res.success && res.data) {
        setData(res.data)
      } else {
        console.error("Error cargando estado de corte:", res.error)
      }
    } catch (err) {
      console.error("Error llamando getTomorrowProductionCutStatusAction:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  const handleForceSend = async () => {
    if (!data) return

    const confirmMsg = `¿Confirmas el envío FORZADO del corte de producción para mañana (${data.targetDateFormatted}) a Graciela (graciel.ch@gmail.com)?`
    if (!window.confirm(confirmMsg)) return

    setExecuting(true)
    setFeedback(null)

    try {
      const res = await sendDailyProductionCutAction({
        targetDate: data.targetDate,
        force: true
      })

      if (res.success) {
        const viandasSent = (res as any)?.summary?.grandTotal ?? data.preview.grandTotal
        setFeedback({
          type: 'success',
          message: `¡Corte enviado exitosamente a Graciela! (${viandasSent} viandas consolidadas)`
        })
        await loadStatus()
      } else {
        setFeedback({
          type: 'error',
          message: `Error al enviar corte: ${res.error || 'Resend rechazó la solicitud'}`
        })
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: `Excepción inesperada: ${err.message}`
      })
    } finally {
      setExecuting(false)
    }
  }

  const renderBadge = () => {
    if (!data) return null

    switch (data.status) {
      case 'SENT_OK':
        return (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-xs uppercase tracking-wider">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <CheckCircle2 size={14} className="text-emerald-400" />
            <span>Enviado OK</span>
          </div>
        )
      case 'PENDING':
        return (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold text-xs uppercase tracking-wider">
            <Clock size={14} className="text-amber-400 animate-pulse" />
            <span>Pendiente de ejecución (23:15 hs)</span>
          </div>
        )
      case 'OVERDUE_NOT_RUN':
      case 'FAILED':
      default:
        return (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold text-xs uppercase tracking-wider">
            <AlertCircle size={14} className="text-rose-400" />
            <span>Fallido / No ejecutado</span>
          </div>
        )
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
      {/* Decorative gradient overlay */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5 mb-6 relative z-10">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Mail size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Estado de Corte de Producción (Mañana)
              </h3>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Calendar size={13} className="text-indigo-400" />
                <span>
                  Objetivo: <strong className="text-slate-200 capitalize">{data?.targetDateFormatted || "Cargando..."}</strong>
                </span>
                <span className="text-slate-600">•</span>
                <span>Hora Arg actual: <strong className="text-slate-200">{data?.currentTimeArg || "--:--"} hs</strong></span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {renderBadge()}

          <button
            onClick={loadStatus}
            disabled={loading || executing}
            title="Refrescar estado"
            className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="relative z-10 space-y-6">
        {/* Execution details if already sent or failed */}
        {data?.lastLog && (
          <div className={`p-4 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 border ${
            data.status === 'SENT_OK' 
              ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-300' 
              : 'bg-rose-950/20 border-rose-500/20 text-rose-300'
          }`}>
            <div className="flex items-center gap-2">
              {data.status === 'SENT_OK' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              <span>
                <strong>Último registro:</strong> {new Date(data.lastLog.triggered_at || '').toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} hs — Destinatario: <strong>{data.lastLog.recipient || 'graciel.ch@gmail.com'}</strong>
              </span>
            </div>
            {data.lastLog.resend_email_id && (
              <span className="text-[11px] opacity-75 font-mono">
                Resend ID: {data.lastLog.resend_email_id}
              </span>
            )}
            {data.lastLog.error_message && (
              <span className="text-rose-400 font-medium">
                Motivo: {data.lastLog.error_message}
              </span>
            )}
          </div>
        )}

        {/* Preliminary Breakdown Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Utensils size={14} className="text-indigo-400" />
              <span>Desglose Preliminar para Mañana</span>
            </h4>
            {data?.preview?.shows && (
              <span className="text-xs font-semibold text-slate-300 truncate max-w-xs sm:max-w-md">
                {data.preview.shows} {data.preview.venues !== '—' && `(${data.preview.venues})`}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Total Viandas */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Total Viandas</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white">{data?.preview?.grandTotal ?? 0}</span>
                <span className="text-[10px] font-bold text-slate-400">u.</span>
              </div>
            </div>

            {/* Ciabattas */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-amber-300 tracking-wider">🥖 Ciabatta</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-amber-200">{data?.preview?.tradCiabatta ?? 0}</span>
                <span className="text-[10px] font-bold text-amber-300/70">u.</span>
              </div>
            </div>

            {/* Pebetes */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-orange-300 tracking-wider">🥯 Pebete (PBT)</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-orange-200">{data?.preview?.tradPbt ?? 0}</span>
                <span className="text-[10px] font-bold text-orange-300/70">u.</span>
              </div>
            </div>

            {/* Veggies */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-emerald-300 tracking-wider">🥑 Vegetariano</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-emerald-200">{data?.preview?.grandVeg ?? 0}</span>
                <span className="text-[10px] font-bold text-emerald-300/70">u.</span>
              </div>
            </div>

            {/* Sin TACC */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-sky-300 tracking-wider">🌾 Sin TACC</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-sky-200">{data?.preview?.grandSintacc ?? 0}</span>
                <span className="text-[10px] font-bold text-sky-300/70">u.</span>
              </div>
            </div>

            {/* Aguas */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-blue-300 tracking-wider">💧 Aguas 500ml</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-blue-200">{data?.preview?.grandWater ?? 0}</span>
                <span className="text-[10px] font-bold text-blue-300/70">u.</span>
              </div>
            </div>
          </div>

          {!data?.preview?.hasEvents && (
            <p className="text-xs text-slate-400 mt-2.5 italic">
              ℹ️ No hay eventos con producción asignada para mañana. En el corte de las 23:15 hs se enviará la notificación formal a Graciela indicando que no hay producción programada.
            </p>
          )}
        </div>

        {/* Feedback message banner */}
        {feedback && (
          <div className={`p-4 rounded-2xl text-xs flex items-center gap-2.5 font-medium ${
            feedback.type === 'success' 
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-300' 
              : 'bg-rose-500/10 border border-rose-500/20 text-rose-300'
          }`}>
            {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-800/80">
          <div className="text-xs text-slate-400">
            <span>Envío automático programado diariamente a las <strong>23:15 hs</strong> a <strong>graciel.ch@gmail.com</strong> (con copia de control a administración).</span>
          </div>

          <button
            onClick={handleForceSend}
            disabled={executing || loading}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition active:scale-95 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {executing ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Enviando Corte...</span>
              </>
            ) : (
              <>
                <Zap size={14} className="fill-current" />
                <span>Disparar Corte Ahora (Forzar Envío)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
