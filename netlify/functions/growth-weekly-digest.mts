export default async (_req: Request) => {
  const siteUrl = process.env.URL || "https://alpasoalgalope.netlify.app"
  const endpoint = `${siteUrl}/api/cron/growth-digest`
  console.log(`[Netlify Scheduled Function] Disparando Radar Comercial Semanal (Martes 10:00 ARG) a: ${endpoint}`)

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    const headers: Record<string, string> = {
      "x-vercel-cron": "1",
    }
    if (process.env.CRON_SECRET) {
      headers["authorization"] = `Bearer ${process.env.CRON_SECRET}`
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: controller.signal,
    })
    clearTimeout(timeout)
    const data = await res.json()
    console.log("[Netlify Scheduled Function Growth Weekly Digest Result]", data)
    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (err: any) {
    console.error("[Netlify Scheduled Function Growth Weekly Digest Error]", err)
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export const config = {
  schedule: "0 13 * * 2", // Martes 13:00 UTC = Martes 10:00 hs Argentina (UTC-3)
}
