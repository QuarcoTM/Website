-- SiteLab. Run in SQL Editor. Totals exclude visitors who declined analytics.
select source, variant,
 sum(hits) filter (where event='view' and page='home') as home_views,
 sum(hits) filter (where event='main') as button_clicks,
 sum(hits) filter (where event='start') as configurator_views,
 sum(hits) filter (where event='form') as forms_started,
 sum(hits) filter (where event='received') as received,
 sum(hits) filter (where event='error') as unconfirmed
from public.sitelab_daily where day>=current_date-29 group by source,variant order by source,variant;
-- Includes all inquiries. Add statuses and actual revenue in the dashboard.
select coalesce(source,'unknown') as channel, count(*) as inquiries,
 count(*) filter(where status in ('qualified','offer','won')) as qualified,
 count(*) filter(where status='won') as won,
 sum(revenue_eur) filter(where status='won') as revenue
from public.sitelab_inquiries where created_at>=now()-interval '30 days' group by 1;
