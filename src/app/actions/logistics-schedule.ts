"use server"

import { createClient } from "@/lib/supabase/server"
import {
  DEFAULT_LOGISTICS_CC,
  LOGISTICS_EMAIL_SETTING_KEY,
  LogisticsSchedulePreview,
  LogisticsScheduleType,
  buildLogisticsSchedulePreview,
  getConfiguredLogisticsRecipient,
  sendLogisticsScheduleEmail,
} from "@/lib/logistics-email"

export interface LogisticsScheduleLogEntry {
  id: string
  schedule_type: "WEEKLY" | "MONTHLY"
  period_start: string
  period_end: string
  triggered_at: string
  status: string
  events_count: number
  estimated_viandas: number
  estimated_boxes: number
  recipient: string
  cc_recipient: string | null
  resend_email_id: string | null
  error_message: string | null
}

export interface LogisticsScheduleStatusData {
  recipientEmail: string
  ccEmail: string
  currentTimeArg: string
  logsTableAvailable: boolean
  weeklyPreview: LogisticsSchedulePreview
  monthlyPreview: LogisticsSchedulePreview
  lastWeeklyLog: LogisticsScheduleLogEntry | null
  lastMonthlyLog: LogisticsScheduleLogEntry | null
}

export async function getLogisticsScheduleStatusAction(): Promise<{
  success: boolean
  data?: LogisticsScheduleStatusData
  error?: string
}> {
  try {
    const supabase = createClient()
    const [recipientEmail, weeklyPreview, monthlyPreview] = await Promise.all([
      getConfiguredLogisticsRecipient(),
      buildLogisticsSchedulePreview({ type: "weekly" }),
      buildLogisticsSchedulePreview({ type: "monthly" }),
    ])

    let logsTableAvailable = true
    let lastWeeklyLog: LogisticsScheduleLogEntry | null = null
    let lastMonthlyLog: LogisticsScheduleLogEntry | null = null

    try {
      const [wRes, mRes] = await Promise.all([
        supabase
          .from("logistics_schedule_logs")
          .select("*")
          .eq("schedule_type", "WEEKLY")
          .order("triggered_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("logistics_schedule_logs")
          .select("*")
          .eq("schedule_type", "MONTHLY")
          .order("triggered_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      if (wRes.error && (wRes.error.code === "PGRST205" || wRes.error.code === "42P01" || wRes.error.message?.includes("logistics_schedule_logs"))) {
        logsTableAvailable = false
      } else {
        if (wRes.data) lastWeeklyLog = wRes.data as LogisticsScheduleLogEntry
        if (mRes.data) lastMonthlyLog = mRes.data as LogisticsScheduleLogEntry
      }
    } catch {
      logsTableAvailable = false
    }

    return {
      success: true,
      data: {
        recipientEmail,
        ccEmail: DEFAULT_LOGISTICS_CC,
        currentTimeArg: weeklyPreview.currentTimeArg,
        logsTableAvailable,
        weeklyPreview,
        monthlyPreview,
        lastWeeklyLog,
        lastMonthlyLog,
      },
    }
  } catch (err: any) {
    console.error("[getLogisticsScheduleStatusAction Error]", err)
    return { success: false, error: err.message || "Error al cargar estado de agenda logística" }
  }
}

export async function updateLogisticsRecipientEmailAction(
  email: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const clean = (email || "").trim()
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      return { success: false, error: "Ingresá un correo electrónico válido." }
    }

    const supabase = createClient()
    const { error } = await supabase.from("settings").upsert({
      key: LOGISTICS_EMAIL_SETTING_KEY,
      value: clean,
      updated_at: new Date().toISOString(),
    })

    if (error) throw error
    return { success: true }
  } catch (err: any) {
    console.error("[updateLogisticsRecipientEmailAction Error]", err)
    return { success: false, error: err.message || "No se pudo actualizar el destinatario" }
  }
}

export async function sendLogisticsScheduleManualAction(params: {
  type: LogisticsScheduleType
  testToAdminOnly?: boolean
  force?: boolean
}) {
  try {
    const targetEmail = params.testToAdminOnly ? DEFAULT_LOGISTICS_CC : undefined
    const ccEmail = params.testToAdminOnly ? null : DEFAULT_LOGISTICS_CC

    return await sendLogisticsScheduleEmail({
      type: params.type,
      targetEmail,
      ccEmail,
      force: params.force ?? true,
    })
  } catch (err: any) {
    console.error("[sendLogisticsScheduleManualAction Error]", err)
    return { success: false, error: err.message || "Error al disparar envío manual" }
  }
}
