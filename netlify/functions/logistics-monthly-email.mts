export default async (_req: Request) => {
  const siteUrl = process.env.URL || "https://alpasoalgalope.netlify.app"
  const endpoint = `${siteUrl}/api/cron/logistics-schedule?type=monthly`
  console.log(`[Netlify Scheduled Function] Verificando/disparando calendario mensual logística (Sergio) a: ${endpoint}`)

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
    console.log("[Netlify Scheduled Function Monthly Logistics Result]", data)
    return new Response(JSON.stringify(data), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (err: any) {
    console.error("[Netlify Scheduled Function Monthly Logistics Error]", err)
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

export const config = {
  // 23:00 UTC = 20:00 hs Argentina del mismo día. Corre días 28..31 y el endpoint
  // valida con America/Argentina/Buenos_Aires si mañana es día 1 (último día real del mes).
  schedule: "0 23 28-31 * *",
}
