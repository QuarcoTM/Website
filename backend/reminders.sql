-- Optional, after schema.sql is deployed and verified. Do not execute against other projects.
begin;
alter table public.studio_records add column source_record_id uuid references public.studio_records(id) on delete set null;
create unique index studio_notification_once on public.studio_records(source_record_id,due_on) where kind='notification' and source_record_id is not null;
create schema if not exists studio_private;
revoke all on schema studio_private from public, anon, authenticated;
create or replace function studio_private.queue_due_reminders() returns integer
language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.studio_records(owner_id,kind,title,body,status,due_on,client_visible,source_record_id)
 select owner_id,'notification','Предстоящо подновяване: '||left(title,130),'Проверете срока и условията на доставчика. Не е извършено плащане.','new',due_on,true,id
 from public.studio_records
 where kind in ('domain','hosting','subscription') and owner_id is not null and client_visible
 and status in ('new','active','pending','overdue') and due_on between current_date and current_date+14
 on conflict (source_record_id,due_on) where kind='notification' and source_record_id is not null do nothing;
 get diagnostics n = row_count;
 return n;
end;
$$;
revoke all on function studio_private.queue_due_reminders() from public,anon,authenticated;
commit;
-- After validating with test users, enable pg_cron through Supabase and schedule
-- as a trusted DB owner: select cron.schedule('studio-due-reminders','0 8 * * *','select studio_private.queue_due_reminders();');
