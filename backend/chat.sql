-- Additive, SiteLab only. Existing messages remain in sitelab_items.
begin;
create table if not exists public.sitelab_chat_reads (
 reader uuid not null references public.sitelab_accounts(id) on delete cascade,
 owner uuid not null references public.sitelab_accounts(id) on delete cascade,
 read_at timestamptz not null, read_id uuid not null,
 primary key(reader,owner)
);
alter table public.sitelab_chat_reads enable row level security;
revoke all on public.sitelab_chat_reads from public,anon,authenticated;
grant select,insert,update,delete on public.sitelab_chat_reads to service_role;
create policy sitelab_chat_server on public.sitelab_chat_reads for all to service_role using(true) with check(true);
create index if not exists sitelab_chat_thread_idx on public.sitelab_items(owner,created_at desc,id desc)
 where kind='message' and visible and not archived;
create or replace function public.sitelab_chat_overview(actor uuid)
returns table(owner uuid,label text,client_number text,active boolean,last_id uuid,last_body text,last_at timestamptz,last_author uuid,unread bigint)
language sql stable security invoker set search_path='' as $$
 select c.id,c.label,c.client_number,c.active,m.id,
   case when m.id is null then null when m.body='' then coalesce(m.meta->>'file',m.title) else left(m.body,160) end,
   m.created_at,m.author,
   (select count(*) from public.sitelab_items i
     where i.owner=c.id and i.kind='message' and i.visible and not i.archived
       and (case when a.role='admin' then i.author=c.id else i.author is distinct from c.id end)
       and (r.read_at is null or (i.created_at,i.id)>(r.read_at,r.read_id)))
 from public.sitelab_accounts a
 join public.sitelab_accounts c on c.role='client' and (a.role='admin' or c.id=a.id)
 left join public.sitelab_chat_reads r on r.reader=a.id and r.owner=c.id
 left join lateral (select i.id,i.body,i.title,i.meta,i.created_at,i.author from public.sitelab_items i
   where i.owner=c.id and i.kind='message' and i.visible and not i.archived
   order by i.created_at desc,i.id desc limit 1) m on true
 where a.id=actor and a.active
 order by m.created_at desc nulls last,c.label,c.id
$$;
revoke all on function public.sitelab_chat_overview(uuid) from public,anon,authenticated;
grant execute on function public.sitelab_chat_overview(uuid) to service_role;
create or replace function public.sitelab_chat_mark(actor uuid,client uuid,message_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare stamp timestamptz;
begin
 select i.created_at into stamp from public.sitelab_items i
 join public.sitelab_accounts c on c.id=i.owner and c.role='client'
 join public.sitelab_accounts a on a.id=actor and a.active and (a.role='admin' or a.id=c.id)
 where i.id=message_id and i.owner=client and i.kind='message' and i.visible and not i.archived;
 if not found then return false; end if;
 insert into public.sitelab_chat_reads(reader,owner,read_at,read_id) values(actor,client,stamp,message_id)
 on conflict(reader,owner) do update set read_at=excluded.read_at,read_id=excluded.read_id
 where (public.sitelab_chat_reads.read_at,public.sitelab_chat_reads.read_id)<(excluded.read_at,excluded.read_id);
 return true;
end $$;
revoke all on function public.sitelab_chat_mark(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.sitelab_chat_mark(uuid,uuid,uuid) to service_role;
commit;
