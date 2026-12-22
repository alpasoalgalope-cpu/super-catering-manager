import { NextRequest, NextResponse } from "next/server"
import { sendWeeklyAdminDigestEmail } from "@/lib/admin-digest"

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
    const targetEmail = searchParams.get("targetEmail") || undefined
    const dryRun = searchParams.get("dryRun") === "true"
    const force = searchParams.get("force") === "true"

    const result = await sendWeeklyAdminDigestEmail({ targetEmail, dryRun, force })
    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[Cron Weekly Admin Digest Error]", err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
