import { NextRequest, NextResponse } from "next/server"
import {
  LogisticsScheduleType,
  sendLogisticsScheduleEmail,
} from "@/lib/logistics-email"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  return handleRequest(request)
}

export async function POST(request: NextRequest) {
  return handleRequest(request)
}

async function handleRequest(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const isCronHeader = request.headers.get("x-vercel-cron") === "1"
      if (!isCronHeader) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    const { searchParams } = new URL(request.url)
    const rawType = (searchParams.get("type") || "weekly").toLowerCase()
    const type: LogisticsScheduleType = rawType === "monthly" ? "monthly" : "weekly"
    const targetEmail = searchParams.get("targetEmail") || undefined
    const ccEmailParam = searchParams.get("ccEmail")
    const ccEmail = ccEmailParam === "none" ? null : ccEmailParam || undefined
    const dryRun = searchParams.get("dryRun") === "true"
    const force = searchParams.get("force") === "true"
    const startDate = searchParams.get("startDate") || undefined
    const endDate = searchParams.get("endDate") || undefined
    const targetMonth = searchParams.get("targetMonth") || undefined

    const result = await sendLogisticsScheduleEmail({
      type,
      targetEmail,
      ccEmail,
      dryRun,
      force,
      startDate,
      endDate,
      targetMonth,
    })

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[Cron Logistics Schedule Error]", err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
