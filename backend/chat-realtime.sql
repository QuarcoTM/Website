-- SiteLab-only opaque Realtime wake-up signals. No conversation data is broadcast.
create table public.sitelab_chat_channels (
 account uuid primary key references public.sitelab_accounts(id) on delete cascade,
 topic text not null unique default ('sitelab-chat:'||replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''))
);
alter table public.sitelab_chat_channels enable row level security;
revoke all on public.sitelab_chat_channels from public,anon,authenticated;
grant select,insert,update,delete on public.sitelab_chat_channels to service_role;
grant select(topic) on public.sitelab_chat_channels to anon;
create policy sitelab_chat_channels_server on public.sitelab_chat_channels for all to service_role using(true) with check(true);
-- Realtime sets this transaction-local topic during channel authorization.
-- An ordinary REST request has no realtime.topic(), so it cannot enumerate topics.
create policy sitelab_chat_channels_capability on public.sitelab_chat_channels for select to anon using(topic=(select realtime.topic()));
create policy sitelab_chat_receive_signal on realtime.messages for select to anon
 using(extension='broadcast' and (select realtime.topic()) like 'sitelab-chat:%'
 and exists(select 1 from public.sitelab_chat_channels c where c.topic=(select realtime.topic())));
insert into public.sitelab_chat_channels(account) select id from public.sitelab_accounts where active;
create function public.sitelab_chat_rotate_channel() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if old.active is not distinct from new.active and old.token_hash is not distinct from new.token_hash
   and old.activation_code is not distinct from new.activation_code and old.role is not distinct from new.role then return new; end if;
 end if;
 if not new.active then
  delete from public.sitelab_chat_channels where account=new.id;
 else
  insert into public.sitelab_chat_channels(account) values(new.id)
  on conflict(account) do update set topic=excluded.topic;
 end if;
 return new;
end $$;
revoke all on function public.sitelab_chat_rotate_channel() from public,anon,authenticated;
grant execute on function public.sitelab_chat_rotate_channel() to service_role;
create trigger sitelab_chat_channel_account after insert or update of active,token_hash,activation_code,role
 on public.sitelab_accounts for each row execute function public.sitelab_chat_rotate_channel();
create function public.sitelab_chat_wakeup() returns trigger
 language plpgsql security invoker set search_path='' as $$
declare who uuid; channel text;
begin
 if tg_op='DELETE' then
  if old.kind<>'message' or not old.visible or old.archived then return old; end if;
  who:=old.owner;
 else
  if new.kind<>'message' then return new; end if;
  if tg_op='INSERT' then
   if not new.visible or new.archived then return new; end if;
  elsif not (new.visible and not new.archived) and not (old.visible and not old.archived) then return new;
  end if;
  who:=new.owner;
 end if;
 for channel in select c.topic from public.sitelab_chat_channels c join public.sitelab_accounts a on a.id=c.account
   where a.active and (a.role='admin' or a.id=who)
 loop
  begin
   perform realtime.send('{}'::jsonb,'changed',channel,true);
  exception when others then
   -- Keep durable messages even if the notification service is unavailable.
   null;
  end;
 end loop;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function public.sitelab_chat_wakeup() from public,anon,authenticated;
grant execute on function public.sitelab_chat_wakeup() to service_role;
create trigger sitelab_chat_wakeup_item after insert or update or delete on public.sitelab_items
 for each row execute function public.sitelab_chat_wakeup();

-- Final delivery transport: HTTP broadcast after committed insert, not WAL-trigger broadcast.
drop trigger if exists sitelab_chat_wakeup_item on public.sitelab_items;
drop function if exists public.sitelab_chat_wakeup();
create or replace function public.sitelab_chat_recipients(client uuid)
returns table(topic text) language sql stable security invoker set search_path='' as $$
 select c.topic from public.sitelab_chat_channels c join public.sitelab_accounts a on a.id=c.account
 where a.active and (a.role='admin' or (a.role='client' and a.id=client))
$$;
revoke all on function public.sitelab_chat_recipients(uuid) from public,anon,authenticated;
grant execute on function public.sitelab_chat_recipients(uuid) to service_role;

alter policy sitelab_chat_receive_signal on realtime.messages using(extension='broadcast' and topic=(select realtime.topic()) and (select realtime.topic()) like 'sitelab-chat:%' and exists(select 1 from public.sitelab_chat_channels c where c.topic=(select realtime.topic())));
