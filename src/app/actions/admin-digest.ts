"use server"

import { createClient } from "@/lib/supabase/server"
import { updateProductStockAction } from "@/app/actions/inventory"
import {
  WeeklyAdminDigest,
  WaterStockForecast,
  buildWeeklyAdminDigest,
  computeWaterStockForecast,
  sendWeeklyAdminDigestEmail,
} from "@/lib/admin-digest"

export interface AdminDigestDashboardState {
  digest: WeeklyAdminDigest
  lastSent: {
    sentAt: string
    recipient: string
    resendId: string | null
  } | null
}

export async function getWaterStockForecastAction(): Promise<{
  success: boolean
  data?: WaterStockForecast
  error?: string
}> {
  try {
    const data = await computeWaterStockForecast(7)
    return { success: true, data }
  } catch (err: any) {
    return { success: false, error: err.message || "Error al calcular stock de aguas" }
  }
}

export async function quickAdjustWaterStockAction(deltaBottles: number): Promise<{
  success: boolean
  newStock?: number
  error?: string
}> {
  try {
    const forecast = await computeWaterStockForecast(7)
    const nextStock = Math.max(0, forecast.currentStock + deltaBottles)
    const res = await updateProductStockAction(forecast.productId, nextStock, 0)
    if (!res.success) return { success: false, error: res.error }
    return { success: true, newStock: nextStock }
  } catch (err: any) {
    return { success: false, error: err.message || "No se pudo actualizar el stock de aguas" }
  }
}

export async function getAdminDigestDashboardAction(): Promise<{
  success: boolean
  data?: AdminDigestDashboardState
  error?: string
}> {
  try {
    const supabase = createClient()
    const [digest, lastRes] = await Promise.all([
      buildWeeklyAdminDigest(),
      supabase
        .from("settings")
        .select("value")
        .eq("key", "admin_weekly_digest_last_sent")
        .maybeSingle(),
    ])

    let lastSent: AdminDigestDashboardState["lastSent"] = null
    if (lastRes.data?.value) {
      try {
        lastSent = JSON.parse(lastRes.data.value)
      } catch {}
    }

    return { success: true, data: { digest, lastSent } }
  } catch (err: any) {
    return { success: false, error: err.message || "Error al cargar cierre semanal" }
  }
}

export async function triggerWeeklyAdminDigestNowAction() {
  try {
    return await sendWeeklyAdminDigestEmail({ force: true })
  } catch (err: any) {
    return { success: false, error: err.message || "Error al enviar correo" }
  }
}
