create or replace function public.sitelab_client_feedback(actor uuid,target uuid,rating int,comment text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare project public.sitelab_items%rowtype; entry uuid;
begin
 if rating is null or rating not between 1 and 5 or length(coalesce(comment,''))>3000 then return false;end if;
 if not exists(select from public.sitelab_accounts where id=actor and role='client' and active) then return false;end if;
 select * into project from public.sitelab_items where id=target and owner=actor and kind='project' and state in ('approved','done') and visible and not archived for update;
 if not found then return false;end if;
 select id into entry from public.sitelab_items where owner=actor and author=actor and kind='feedback' and meta->>'ref'=target::text order by created_at limit 1;
 if found then
  update public.sitelab_items set body=coalesce(comment,''),meta=jsonb_build_object('ref',target,'project',project.title,'rating',rating),archived=false where id=entry;
 else
  insert into public.sitelab_items(owner,author,kind,title,body,state,visible,meta)
  values(actor,actor,'feedback',left('Оценка · '||project.title,180),coalesce(comment,''),'done',true,jsonb_build_object('ref',target,'project',project.title,'rating',rating));
 end if;
 return true;
end $$;
revoke all on function public.sitelab_client_feedback(uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function public.sitelab_client_feedback(uuid,uuid,int,text) to service_role;
