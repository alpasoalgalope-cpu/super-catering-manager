import { createClient } from '@/lib/supabase/server'
import OnlineSalesDashboard from '@/components/online-sales/OnlineSalesDashboard'
import { autoSyncStoresForConfirmedEventsAction } from '@/app/actions/online-sales'

export const dynamic = 'force-dynamic'

export default async function VentasOnlinePage() {
  // Auto-sync stores for any confirmed events from today onwards
  await autoSyncStoresForConfirmedEventsAction()

  const supabase = await createClient()
  const today = new Date().toISOString().split('T')[0]

  const [
    { data: stores },
    { data: upcomingEvents },
    { data: allEvents },
    { data: orders },
    { data: rules },
    catalogRes,
  ] = await Promise.all([
    supabase
      .from('online_store_events')
      .select('*, events_master(id, event_date, show_name, status, venues(name))')
      .order('created_at', { ascending: false }),
    supabase
      .from('events_master')
      .select('id, event_date, show_name, status, venues(name), event_projections(id, company_name, projected_pax)')
      .gte('event_date', today)
      .order('event_date', { ascending: true })
      .limit(100),
    supabase
      .from('events_master')
      .select('id, event_date, show_name, status, venues(name), event_projections(id, company_name, projected_pax)')
      .order('event_date', { ascending: true })
      .limit(100),
    supabase
      .from('online_orders')
      .select('*, online_customers(*), online_store_events(title, slug, event_master_id, events_master(show_name, event_date))')
      .order('created_at', { ascending: false })
      .limit(2500),
    supabase
      .from('commercial_rules')
      .select('*'),
    supabase
      .from('store_catalog_products')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
  ])

  // Prefer upcoming events; fallback to all events if none upcoming
  const finalEvents = (upcomingEvents && upcomingEvents.length > 0) ? upcomingEvents : (allEvents || [])
  const catalogProducts = catalogRes?.error ? [] : (catalogRes?.data || [])

  return (
    <div className="max-w-[1600px] mx-auto">
      <OnlineSalesDashboard
        initialStores={stores || []}
        initialOrders={orders || []}
        initialEvents={finalEvents}
        rules={rules || []}
        initialCatalogProducts={catalogProducts}
      />
    </div>
  )
}
