-- SiteLab-only client decisions and automatic project material checklist.
create or replace function public.sitelab_client_decide(actor uuid, target uuid, version_stamp timestamptz, decision text, explanation text default '')
returns text language plpgsql security invoker set search_path='' as $$
declare item public.sitelab_items%rowtype; new_state text; title_prefix text;
begin
 if not exists(select 1 from public.sitelab_accounts where id=actor and role='client' and active) then return 'denied';end if;
 select * into item from public.sitelab_items where id=target and owner=actor and visible and not archived for update;
 if not found then return 'denied';end if;
 if item.kind='offer' and decision='accept' then
  new_state:='approved';title_prefix:='Приета оферта · ';
 elsif item.kind='preview' and decision in ('approve','revision') then
  new_state:=case when decision='approve' then 'approved' else 'revision' end;
  title_prefix:=case when decision='approve' then 'Одобрена визия · ' else 'Искане за корекция · ' end;
 elsif item.kind='project' and decision='approve' then
  new_state:='approved';title_prefix:='Одобрен сайт · ';
 elsif item.kind='task' and item.meta->>'category'='materials' and decision='complete' then
  new_state:='done';title_prefix:='Предадени материали · ';
 else return 'denied';end if;
 if exists(select from public.sitelab_items where owner=actor and author=actor and kind='approval' and not archived
   and meta->>'ref'=target::text and meta->>'decision'=decision and meta->'decision_version'=to_jsonb(version_stamp)) then return 'ok';end if;
 if version_stamp is null or item.updated_at is distinct from version_stamp then return 'stale';end if;
 if item.state in ('closed','done','approved','paid') then return 'stale';end if;
 if item.kind='preview' and item.state='revision' then return 'stale';end if;
 if item.kind='project' and item.state<>'check' then return 'stale';end if;
 if item.kind='offer' and (item.state='revision' or item.due is not null and item.due<(now() at time zone 'Europe/Sofia')::date) then return 'stale';end if;
 if decision='revision' and nullif(btrim(coalesce(explanation,'')),'') is null then return 'invalid';end if;
 update public.sitelab_items set state=new_state,updated_at=now() where id=target;
 insert into public.sitelab_items(owner,author,kind,title,body,state,visible,meta)
 values(actor,actor,'approval',left(title_prefix||item.title,180),left(coalesce(explanation,''),3000),new_state,true,
 jsonb_build_object('ref',target,'project',coalesce(item.meta->>'project',''),'decision',decision,'decision_version',version_stamp));
 return 'ok';
end $$;
revoke all on function public.sitelab_client_decide(uuid,uuid,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.sitelab_client_decide(uuid,uuid,timestamptz,text,text) to service_role;
create or replace function public.sitelab_project_materials() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 if new.kind<>'project' or new.owner is null or not new.visible or new.archived or new.state in ('done','closed') then return new;end if;
 if not exists(select from public.sitelab_accounts where id=new.owner and role='client' and active) then return new;end if;
 insert into public.sitelab_items(owner,author,kind,title,body,state,visible,meta)
 select new.owner,new.author,'task',v.title,v.body,'new',true,jsonb_build_object('ref',new.id,'project',new.title,'category','materials')
 from (values
 ('Лого и визуална идентичност','Изпратете наличното лого, цветовете и предпочитанията си. Ако нямате лого, уточнете с екипа.'),
 ('Текстове и контакти','Изпратете описание на бизнеса, услуги, работно време и контакти, които да публикуваме.'),
 ('Снимки и съдържание','Изпратете снимките и другите материали, за които имате права за използване.'),
 ('Домейн и хостинг','Уточнете желан домейн и хостинг. Не изпращайте пароли в чата.')
 ) as v(title,body);
 return new;
end $$;
revoke all on function public.sitelab_project_materials() from public,anon,authenticated;
grant execute on function public.sitelab_project_materials() to service_role;
create trigger sitelab_project_materials_insert after insert on public.sitelab_items
 for each row when (new.kind='project') execute function public.sitelab_project_materials();
