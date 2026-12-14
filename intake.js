'use strict';
(()=>{
 const {get,save,api,attribution,count,names,sectorNames}=window.siteLab;
 const form=$('request'),button=form.querySelector('button[type=submit]'),result=$('result'),delivery=$('delivery');
 const params=new URLSearchParams(location.search),ids=['name','tel','email','message'],configured=!$('request-config-summary').hidden;
 const label=id=>$(id).selectedOptions[0]?.textContent.trim()||'';
 const safe=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:null;
 const project=safe(names,params.get('project')),branch=safe(sectorNames,params.get('bransh'));
 const service=safe({redesign:'Редизайн',logo:'Самостоятелно лого',shop:'Онлайн магазин'},params.get('service'));
 const context=[project?'По пример на „'+project+'“':'',branch?'Бранш: '+branch:'',service||''].filter(Boolean).join(' · ');
 if(context){const hint=document.createElement('p');hint.textContent=context;hint.className='context';form.querySelector('.notice').after(hint)}
 const scope=params.get('vid')==='demo'?'demo':'site';
 const key='draft-'+scope;
 const fields=()=>Object.fromEntries([...ids,'chosen','support','request-kind'].map(id=>[id,$(id).value]));
 const stored=()=>{try{return JSON.parse(get(key))||{}}catch{return {}}};
 const draft=stored();
 for(const id of ids)if(typeof draft[id]==='string')$(id).value=draft[id];
 if(!configured&&!location.search)for(const id of ['chosen','support','request-kind'])if(draft[id])$(id).value=draft[id];
 if(!configured&&$('request-kind').value==='demo'&&!$('chosen').value)$('chosen').value='other';
 if(!configured){
  $('support').dispatchEvent(new Event('change'));
  const configLink=$('request-config-link');
  function bind(){
   const u=new URL(configLink.href);
   if($('request-kind').value==='demo')u.searchParams.set('vid','demo');else u.searchParams.delete('vid');
   configLink.href=u.href;
   configLink.hidden=['support','other'].includes($('chosen').value)&&$('request-kind').value!=='demo';
   if($('request-kind').value==='demo'&&!$('chosen').value)$('chosen').value='other';
  }
  for(const id of ['support','chosen','request-kind'])$(id).addEventListener('change',bind);
  bind();
 }
 const message=()=>[context,$('request-config-text').textContent.trim(),$('message').value.trim()].filter(Boolean).join('\n\n');
 function currentText(){
  return [$('request-kind').value==='demo'?'Заявка за предварителна визия':'Запитване до SiteLab','Име / Фирма: '+$('name').value.trim(),'Имейл: '+$('email').value.trim(),'Телефон: '+$('tel').value.trim(),'Пакет: '+label('chosen'),'Поддръжка: '+label('support'),message()].join('\n')
 }
 const persist=()=>{
  const data=fields();save(key,JSON.stringify(data));save('draft-'+$('request-kind').value,JSON.stringify(data));
  if(!result.hidden)$('draft').value=currentText();
 };
 form.addEventListener('input',()=>{persist();delivery.textContent='';});
 form.addEventListener('change',persist);
 function clear(){
  for(const id of ids)$(id).value='';
  $('confirm').checked=false;result.hidden=true;$('draft').value='';delivery.textContent='';
  for(const k of ['draft-site','draft-demo','pending-id'])save(k,null);
 }
 $('clear-draft').onclick=()=>{clear();$('name').focus()};
 $('preview').onclick=()=>{result.hidden=false;$('draft').value=currentText();$('draft').focus();$('status').textContent='Черновата не е изпратена.';count('draft')};
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('draft').value);$('status').textContent='Копирано.'}catch{$('draft').select();$('status').textContent='Копирайте маркирания текст.'}};
 $('download').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([currentText()],{type:'text/plain;charset=utf-8'}));a.download='sitelab-zapitvane.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 button.disabled=false;
 let sent=false;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(button.disabled||sent)return;
  if(!$('name').value.trim()||!$('message').value.trim()||!/^\S+@\S+\.\S+$/.test($('email').value.trim())){
   delivery.textContent='Проверете името, имейла и описанието.';delivery.focus();return
  }
  persist();
  const data={event:'send',...attribution(),kind:$('request-kind').value,name:$('name').value.trim(),email:$('email').value.trim(),phone:$('tel').value.trim(),package:$('chosen').value,support:$('support').value,message:message(),website:$('website').value,confirm:$('confirm').checked};
  const signature=JSON.stringify({...data,variant:null,source:null});let last;try{last=JSON.parse(get('pending-id'))}catch{}
  data.id=last?.signature===signature?last.id:crypto.randomUUID();save('pending-id',JSON.stringify({signature,id:data.id}));
  button.disabled=true;delivery.textContent='Изпращане…';
  const lock=Array.from(form.elements).filter(el=>!el.disabled);lock.forEach(el=>el.disabled=true);
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),16000);
  try{
   const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',signal:ctrl.signal});
   if(!r.ok||!(await r.json()).ok)throw new Error(String(r.status));
   sent=true;clear();save('config',null,true);
   const ok=document.createElement('section');ok.className='proposal';ok.tabIndex=-1;ok.setAttribute('role','status');
   ok.innerHTML='<h2>Получихме запитването ви.</h2><p>Ще използваме посочените данни за връзка.</p><a class="textlink" href="../">Към началната страница</a>';
   form.replaceWith(ok);ok.focus();$('request-intro').hidden=true
  }catch(err){
   delivery.textContent=err.message==='429'?'Има много опити. Опитайте след 10 минути.':'Няма потвърждение за получаване. Данните са запазени в раздела. Опитайте отново или изтеглете черновата.';
   button.disabled=false;delivery.focus();count('error');
  }finally{clearTimeout(timeout);lock.forEach(el=>el.disabled=false)}
 });
 form.addEventListener('focusin',()=>count('form'),{once:true});
 window.addEventListener('pageshow',e=>{if(e.persisted&&!get(key)&&!sent)clear()});
})();
