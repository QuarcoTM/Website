-- Reports are opt-in per paid extended subscription and bound to its client.
create or replace function public.sitelab_report_claim(subscription_id uuid, report_period date, expected_property text, expected_email text, report_body text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare sub public.sitelab_items%rowtype; out_id uuid; day date:=(now() at time zone 'Europe/Sofia')::date;
begin
 if report_period is distinct from (date_trunc('month',day)-interval '1 month')::date or extract(day from day)<>7 then return null;end if;
 select * into sub from public.sitelab_items where id=subscription_id and kind='subscription' and not archived and state='active' and visible for update;
 if not found or sub.owner is null or not exists(select 1 from public.sitelab_accounts where id=sub.owner and role='client' and active) then return null;end if;
 if sub.meta->>'category' is distinct from 'extended' or sub.meta->>'report_enabled' is distinct from 'yes'
 or coalesce(sub.meta->>'expires','') !~ '^\d{4}-\d{2}-\d{2}$' or sub.meta->>'expires'<day::text
 or sub.meta->>'ga_property' is distinct from expected_property or sub.meta->>'report_email' is distinct from expected_email
 or coalesce(expected_property,'') !~ '^[0-9]{6,20}$' or coalesce(expected_email,'') !~ '^[^[:space:]@,;<>]+@[^[:space:]@,;<>]+\.[^[:space:]@,;<>]+$'
 or nullif(btrim(coalesce(report_body,'')),'') is null or length(report_body)>10000 then return null;end if;
 if exists(select from public.sitelab_items where kind='stats' and meta->>'category'='monthly-auto' and meta->>'ref'=subscription_id::text and meta->>'period'=report_period::text) then return null;end if;
 insert into public.sitelab_items(owner,author,kind,title,body,state,visible,meta)
 values(sub.owner,sub.author,'stats','Месечен отчет · '||to_char(report_period,'MM.YYYY'),report_body,'done',true,
 jsonb_build_object('project',coalesce(sub.meta->>'project',''),'category','monthly-auto','ref',subscription_id,'period',report_period,'mail_state','pending'))
 returning id into out_id;
 return out_id;
end $$;
revoke all on function public.sitelab_report_claim(uuid,date,text,text,text) from public,anon,authenticated;
grant execute on function public.sitelab_report_claim(uuid,date,text,text,text) to service_role;
create or replace function public.sitelab_report_finish(report_id uuid, result text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if result not in ('sent','failed','unknown') then return false;end if;
 update public.sitelab_items set meta=jsonb_set(meta,'{mail_state}',to_jsonb(result))
 where id=report_id and kind='stats' and meta->>'category'='monthly-auto' and meta->>'mail_state'='pending';
 return found;
end $$;
revoke all on function public.sitelab_report_finish(uuid,text) from public,anon,authenticated;
grant execute on function public.sitelab_report_finish(uuid,text) to service_role;
