-- Only the portal service may convert an inquiry. Lock it before creating any records.
create sequence public.sitelab_client_numbers start 101000711 maxvalue 999999999;
revoke all on sequence public.sitelab_client_numbers from public, anon, authenticated;
grant usage on sequence public.sitelab_client_numbers to service_role;
alter table public.sitelab_accounts add column client_number text unique;
alter table public.sitelab_inquiries
 add column advance_eur numeric(12,2),
 add column welcome_state text check(welcome_state in ('pending','sent','failed','unconfigured'));

create function public.sitelab_advance(inquiry_id uuid, actor_id uuid, paid numeric, total numeric,
 access_hash text, project_name text, services text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 lead public.sitelab_inquiries%rowtype;
 client public.sitelab_accounts%rowtype;
 info jsonb;
begin
 if not exists(select from public.sitelab_accounts where id=actor_id and role='admin' and active)
 then return null; end if;
 select * into lead from public.sitelab_inquiries where id=inquiry_id for update;
 if not found then return null; end if;
 if lead.advance_eur is null then
  if lead.account is not null or paid is null or total is null or paid<=0 or paid>total or total>9999999999.99
    or round(paid,2)<>paid or round(total,2)<>total or access_hash is null or access_hash !~ '^[0-9a-f]{64}$'
    or nullif(trim(project_name),'') is null then return null; end if;
  insert into public.sitelab_accounts(label,role,token_hash,client_number)
   values(lead.name,'client',access_hash,'SL-'||nextval('public.sitelab_client_numbers')) returning * into client;
  info:=jsonb_build_object('project',project_name,'ref',lead.id);
  insert into public.sitelab_items(owner,author,kind,title,state,amount,body,meta,visible) values
   (client.id,actor_id,'project',project_name,'active',null,services,info,true),
   (client.id,actor_id,'contract','Договорена цена','active',total,'',info,true),
   (client.id,actor_id,'payment','Получен аванс','advance',paid,'',info,true);
  update public.sitelab_items set owner=client.id
   where kind='offer' and meta->>'ref'=lead.id::text and owner is null and not archived;
  update public.sitelab_inquiries set account=client.id,status='won',revenue_eur=total,
   advance_eur=paid,welcome_state='pending',reason=null where id=inquiry_id returning * into lead;
 else
  if paid is not null and (paid is distinct from lead.advance_eur or total is distinct from lead.revenue_eur)
   then return null; end if;
  select * into client from public.sitelab_accounts where id=lead.account and role='client' and active and token_hash=access_hash;
  if not found then return null; end if;
 end if;
 return jsonb_build_object('number',client.client_number,'email',lead.email,'state',lead.welcome_state,
  'paid',lead.advance_eur,'total',lead.revenue_eur);
end $$;
revoke all on function public.sitelab_advance(uuid,uuid,numeric,numeric,text,text,text) from public,anon,authenticated;
grant execute on function public.sitelab_advance(uuid,uuid,numeric,numeric,text,text,text) to service_role;
