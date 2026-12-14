-- Version uploaded files only on replacement. Ordinary edits reuse the existing bytes.
create table public.sitelab_file_versions(
 seq bigint primary key references public.sitelab_history(seq) on delete cascade, content text
);
alter table public.sitelab_file_versions enable row level security;
revoke all on public.sitelab_file_versions from public,anon,authenticated;
grant select,insert,delete on public.sitelab_file_versions to service_role;
create policy sitelab_version_server on public.sitelab_file_versions for all to service_role using(true) with check(true);
create or replace function public.sitelab_record_history() returns trigger language plpgsql security invoker set search_path='' as $$
declare version_no bigint;
begin
 if tg_table_name='sitelab_items' then new.updated_at=clock_timestamp();end if;
 insert into public.sitelab_history(entity,action,record_id,previous,summary)
 values(tg_table_name,tg_op,new.id,case when tg_op='UPDATE' then to_jsonb(old)-array['attachment','token_hash','activation_code','tracking'] end,
 coalesce(to_jsonb(new)->>'kind','')||' '||coalesce(to_jsonb(new)->>'title',to_jsonb(new)->>'label',to_jsonb(new)->>'status',''))
 returning seq into version_no;
 if tg_table_name='sitelab_items' and tg_op='UPDATE' then
  if old.attachment is distinct from new.attachment then
   insert into public.sitelab_file_versions(seq,content) values (version_no,old.attachment);
  end if;
 end if;
 return new;
end $$;
create function public.sitelab_previous_file(version_no bigint) returns table(content text)
 language sql stable security invoker set search_path='' as $$
 select v.content from public.sitelab_history target
 join public.sitelab_history subsequent on subsequent.record_id=target.record_id and subsequent.seq>=target.seq
 join public.sitelab_file_versions v on v.seq=subsequent.seq
 where target.seq=version_no and target.entity='sitelab_items' order by subsequent.seq limit 1
$$;
revoke all on function public.sitelab_previous_file(bigint) from public,anon,authenticated;
grant execute on function public.sitelab_previous_file(bigint) to service_role;
