-- SiteLab-only rate protection. No Nesti tables or existing client records are modified.
create or replace function public.sitelab_request_gate(scope text,fingerprint text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare slot bigint:=floor(extract(epoch from now())/600); ceiling int; n int;
begin
 ceiling:=case scope when 'status' then 120 when 'portal' then 600 when 'chat' then 1500 when 'chat_send' then 60 when 'content' then 600 else 0 end;
 if ceiling=0 or fingerprint is null or fingerprint !~ '^[a-f0-9]{64}$' then return false;end if;
 delete from public.sitelab_limits where bucket<slot-1;
 insert into public.sitelab_limits(bucket,token) values(slot,'guard:'||scope||':'||fingerprint)
 on conflict(bucket,token) do update set hits=least(public.sitelab_limits.hits+1,1501) returning hits into n;
 return n<=ceiling;
end $$;
revoke all on function public.sitelab_request_gate(text,text) from public,anon,authenticated;
grant execute on function public.sitelab_request_gate(text,text) to service_role;
