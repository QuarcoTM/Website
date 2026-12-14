-- SiteLab-only access. No changes to the host app's users or policies.
create table public.sitelab_accounts (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 label text not null, role text not null check(role in ('admin','client')),
 token_hash text unique check(length(token_hash)=64), activation_code text,
 active boolean not null default true
);
insert into public.sitelab_accounts(label,role,activation_code) values('SiteLab','admin',gen_random_uuid()::text||gen_random_uuid()::text);
create table public.sitelab_items (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 owner uuid references public.sitelab_accounts(id), author uuid references public.sitelab_accounts(id),
 kind text not null, title text not null check(length(title) between 1 and 180),
 body text not null default '',state text not null default 'new',
 due date, amount numeric(12,2), minutes int, meta jsonb not null default '{}',
 visible boolean not null default false, published boolean not null default false, archived boolean not null default false,
 attachment text
);
create index sitelab_item_client on public.sitelab_items(owner,kind);
create index sitelab_item_actor on public.sitelab_items(author);
create index sitelab_item_updated on public.sitelab_items(updated_at desc);
create table public.sitelab_history (
 seq bigint generated always as identity primary key,
 stamp timestamptz not null default now(), entity text not null, action text not null,
 record_id uuid not null, previous jsonb, summary text
);
create index sitelab_history_record on public.sitelab_history(record_id,seq desc);
create table public.sitelab_attachments(
 id uuid primary key default gen_random_uuid(), inquiry uuid not null references public.sitelab_inquiries(id) on delete cascade,
 label text not null, content text not null, unique(inquiry,label)
);
create table public.sitelab_options(key text primary key, value text not null);
insert into public.sitelab_options values ('turnstile_public',''),('turnstile_private','');
alter table public.sitelab_inquiries add column tracking text unique, add column service text, add column extras jsonb not null default '[]', add column reason text, add column account uuid references public.sitelab_accounts(id);
create index sitelab_inquiry_client on public.sitelab_inquiries(account);
do $role$
declare tab text;
begin
 foreach tab in array array['sitelab_accounts','sitelab_items','sitelab_attachments','sitelab_history','sitelab_options'] loop
  execute format('alter table public.%I enable row level security',tab);
  execute format('revoke all on public.%I from public,anon,authenticated',tab);
  execute format('grant select,insert,update,delete on public.%I to service_role',tab);
  execute format('create policy sitelab_server on public.%I for all to service_role using(true) with check(true)',tab);
 end loop;
end $role$;
create function public.sitelab_record_history() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_table_name='sitelab_items' then new.updated_at=clock_timestamp();end if;
 insert into public.sitelab_history(entity,action,record_id,previous,summary)
 values(tg_table_name,tg_op,new.id,case when tg_op='UPDATE' then to_jsonb(old)-array['attachment','token_hash','activation_code','tracking'] end,
 coalesce(to_jsonb(new)->>'kind','')||' '||coalesce(to_jsonb(new)->>'title',to_jsonb(new)->>'label',to_jsonb(new)->>'status',''));
 return new;
end $$;
revoke all on function public.sitelab_record_history() from public,anon,authenticated;
create trigger sitelab_item_log before insert or update on public.sitelab_items for each row execute function public.sitelab_record_history();
create trigger sitelab_account_log before insert or update on public.sitelab_accounts for each row execute function public.sitelab_record_history();
create trigger sitelab_inbox_log before insert or update on public.sitelab_inquiries for each row execute function public.sitelab_record_history();
create function public.sitelab_submit(payload jsonb, fingerprint text, attachments jsonb) returns text language plpgsql security invoker set search_path='' as $$
declare outcome text; f jsonb; uid uuid:=(payload->>'id')::uuid;
begin
 if payload->>'event'<>'send' or length(payload->>'tracking')<>64 then return 'invalid';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 if exists(select from public.sitelab_inquiries where id=uid) then
  if exists(select from public.sitelab_inquiries where id=uid and tracking=payload->>'tracking') then return 'ok'; end if;
  return 'invalid';
 end if;
 outcome:=public.sitelab_receive(payload,fingerprint);
 if outcome<>'ok' then return outcome; end if;
 update public.sitelab_inquiries set tracking=payload->>'tracking', service=payload->>'service',extras=payload->'extras' where id=uid;
 for f in select * from jsonb_array_elements(attachments) loop
  insert into public.sitelab_attachments(inquiry,label,content) values(uid,f->>'name',f->>'content');
 end loop;
 return 'ok';
end $$;
revoke all on function public.sitelab_submit(jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.sitelab_submit(jsonb,text,jsonb) to service_role;
