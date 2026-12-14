-- Run only in a dedicated WebStudio Supabase project.
-- Review before deployment. No credentials or real user data are included.
begin;
create table public.studio_records (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid references auth.users(id) on delete set null,
 kind text not null check (kind in ('client','project','ticket','message','payment','subscription','domain','hosting','document','stats','health','lead','offer','notification','expense')),
 title text not null check (char_length(title) between 1 and 160),
 body text not null default '' check (char_length(body)<=4000),
 status text not null default 'new' check (status in ('new','active','pending','done','overdue')),
 amount numeric(12,2) check(amount>=0),
 due_on date,
 file_path text check(file_path is null or char_length(file_path)<=250),
 client_visible boolean not null default false,
 created_at timestamptz not null default now()
);
create index studio_records_owner_idx on public.studio_records(owner_id,kind);
alter table public.studio_records enable row level security;
revoke all on public.studio_records from anon, authenticated;
grant select,insert,update on public.studio_records to authenticated;
grant all on public.studio_records to service_role;
create policy studio_admin_select on public.studio_records for select to authenticated using ((select auth.jwt()->'app_metadata'->>'studio_role')='admin');
create policy studio_admin_insert on public.studio_records for insert to authenticated with check ((select auth.jwt()->'app_metadata'->>'studio_role')='admin');
create policy studio_admin_update on public.studio_records for update to authenticated using ((select auth.jwt()->'app_metadata'->>'studio_role')='admin') with check ((select auth.jwt()->'app_metadata'->>'studio_role')='admin');
create policy studio_client_select on public.studio_records for select to authenticated using ((select auth.uid())=owner_id and client_visible and kind in ('project','ticket','message','payment','subscription','domain','hosting','document','stats','health','notification','offer'));
create policy studio_client_insert on public.studio_records for insert to authenticated with check ((select auth.uid())=owner_id and client_visible and status='new' and amount is null and due_on is null and ((kind in ('ticket','message') and file_path is null) or (kind='document' and split_part(file_path,'/',1)=(select auth.uid())::text)));
create table public.studio_inquiries (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 kind text not null check(kind in ('site','demo','audit')),
 name text not null check(char_length(name) between 1 and 120),
 email text not null check(char_length(email) between 3 and 150),
 phone text not null default '' check(char_length(phone)<=40),
 package text not null check(package in ('start','business','catalog','support','other')),
 support text not null check(support in ('0','9.9','19.9')),
 message text not null check(char_length(message) between 1 and 4000),
 status text not null default 'new' check(status in ('new','done'))
);
alter table public.studio_inquiries enable row level security;
revoke all on public.studio_inquiries from anon,authenticated;
grant select,update(status) on public.studio_inquiries to authenticated;
grant all on public.studio_inquiries to service_role;
create policy studio_inquiry_admin_read on public.studio_inquiries for select to authenticated using ((select auth.jwt()->'app_metadata'->>'studio_role')='admin');
create policy studio_inquiry_admin_update on public.studio_inquiries for update to authenticated using ((select auth.jwt()->'app_metadata'->>'studio_role')='admin') with check ((select auth.jwt()->'app_metadata'->>'studio_role')='admin');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('studio-docs','studio-docs',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf','text/plain']);
create policy studio_files_read on storage.objects for select to authenticated using (bucket_id='studio-docs' and ((storage.foldername(name))[1]=(select auth.uid())::text or (select auth.jwt()->'app_metadata'->>'studio_role')='admin' or exists (select 1 from public.studio_records r where r.file_path=name and r.owner_id=(select auth.uid()) and r.client_visible and r.kind='document')));
create policy studio_files_insert on storage.objects for insert to authenticated with check (bucket_id='studio-docs' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy studio_files_cleanup on storage.objects for delete to authenticated using (bucket_id='studio-docs' and (storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.studio_records r where r.file_path=name));
commit;