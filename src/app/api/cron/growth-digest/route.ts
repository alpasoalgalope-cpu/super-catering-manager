import { NextRequest, NextResponse } from "next/server"
import { sendGrowthDigestEmail } from "@/lib/growth-digest"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  return handleRequest(request)
}

export async function POST(request: NextRequest) {
  return handleRequest(request)
}

async function handleRequest(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dryRun = searchParams.get("dryRun") === "true"
    const previewHtml = searchParams.get("previewHtml") === "true"
    const force = searchParams.get("force") === "true"
    const forceComms = searchParams.get("forceComms") === "true"
    const skipAi = searchParams.get("skipAi") === "true"

    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET
    const isDevLocal = process.env.NODE_ENV !== "production"

    // En producción siempre exigir CRON_SECRET o header de cron de plataforma.
    // En desarrollo local se permite probar directo desde el navegador / curl.
    if (!isDevLocal && cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const isCronHeader = request.headers.get("x-vercel-cron") === "1"
      if (!isCronHeader) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    // Seguridad extra: previewHtml solo permitido en modo dryRun (nunca envía mail)
    const effectiveDryRun = dryRun || previewHtml

    const result = await sendGrowthDigestEmail({
      dryRun: effectiveDryRun,
      force,
      forceComms,
      skipAi,
    })

    if (previewHtml && result.success && "html" in result && typeof result.html === "string") {
      return new NextResponse(result.html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      })
    }

    // Evitar devolver HTML gigante en JSON si dryRun=true sin previewHtml
    if ("html" in result && !previewHtml) {
      const { html: _omit, ...cleanResult } = result as any
      return NextResponse.json({ ...cleanResult, htmlLength: _omit?.length || 0 })
    }

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[Cron Growth Digest Error]", err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
