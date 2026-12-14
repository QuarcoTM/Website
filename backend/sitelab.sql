-- SiteLab is independent of the host application's accounts and tables.
create table public.sitelab_inquiries (
 id uuid primary key, created_at timestamptz not null default now(),
 name text not null check(length(name) between 1 and 120),
 email text not null check(length(email) between 3 and 150),
 phone text not null check(length(phone)<=40),
 kind text not null check(kind in ('site','demo')),
 package text not null check(package in ('start','business','catalog','support','other')),
 support text not null check(support in ('0','9.9','19.9')),
 message text not null check(length(message) between 1 and 4500),
 status text not null default 'new' check(status in ('new','qualified','offer','won','lost')),
 source text, variant text, revenue_eur numeric(12,2) check(revenue_eur>=0)
);
create index sitelab_latest on public.sitelab_inquiries(created_at desc);
create table public.sitelab_daily (
 day date not null default (now() at time zone 'Europe/Sofia')::date,
 event text not null, page text not null, source text not null, variant text not null,
 hits int not null default 1, primary key(day,event,page,source,variant)
);
create table public.sitelab_limits (
 bucket bigint not null, token text not null, hits int not null default 1, primary key(bucket,token)
);
alter table public.sitelab_inquiries enable row level security;
alter table public.sitelab_daily enable row level security;
alter table public.sitelab_limits enable row level security;
revoke all on public.sitelab_inquiries, public.sitelab_daily, public.sitelab_limits from public,anon,authenticated;
grant select,insert,update,delete on public.sitelab_inquiries,public.sitelab_limits,public.sitelab_daily to service_role;
create policy sitelab_server_inbox on public.sitelab_inquiries for all to service_role using(true) with check(true);
create policy sitelab_server_daily on public.sitelab_daily for all to service_role using(true) with check(true);
create policy sitelab_server_limit on public.sitelab_limits for all to service_role using(true) with check(true);
create function public.sitelab_receive(payload jsonb, fingerprint text) returns text
language plpgsql security invoker set search_path='' as $$
declare
 slot bigint:=floor(extract(epoch from now())/600);
 ev text:=payload->>'event';
 n int;
 saved int;
begin
 if length(fingerprint)<>64 then return 'invalid';end if;
 delete from public.sitelab_limits where bucket<slot-1;
 insert into public.sitelab_limits(bucket,token) values(slot,(case when ev='send' then 'contact' else 'event' end)||fingerprint)
 on conflict(bucket,token) do update set hits=public.sitelab_limits.hits+1 returning hits into n;
 if n>(case when ev='send' then 6 else 200 end) then return 'limit';end if;
 if ev='send' then
  insert into public.sitelab_inquiries(id,name,email,phone,kind,package,support,message,source,variant)
  values((payload->>'id')::uuid,payload->>'name',payload->>'email',payload->>'phone',payload->>'kind',payload->>'package',payload->>'support',payload->>'message',payload->>'source',payload->>'variant') on conflict(id) do nothing;
  get diagnostics saved = row_count;
  if saved=0 or payload->>'variant' is null then return 'ok'; end if;
  ev:='received';
 end if;
 insert into public.sitelab_daily(event,page,source,variant) values(ev,payload->>'page',payload->>'source',payload->>'variant')
 on conflict(day,event,page,source,variant) do update set hits=public.sitelab_daily.hits+1;
 return 'ok';
end $$;
revoke all on function public.sitelab_receive(jsonb,text) from public,anon,authenticated;
grant execute on function public.sitelab_receive(jsonb,text) to service_role;
