export default async (_req: Request) => {
  const siteUrl = process.env.URL || "https://alpasoalgalope.netlify.app"
  const endpoint = `${siteUrl}/api/cron/logistics-schedule?type=weekly`
  console.log(`[Netlify Scheduled Function] Disparando proyección semanal logística (Sergio) a: ${endpoint}`)

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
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
    console.log("[Netlify Scheduled Function Weekly Logistics Result]", data)
    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (err: any) {
    console.error("[Netlify Scheduled Function Weekly Logistics Error]", err)
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export const config = {
  schedule: "0 21 * * 0", // Domingos 21:00 UTC = Domingos 18:00 hs Argentina (UTC-3)
}
