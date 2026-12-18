'use strict';
(()=>{
 const {get,save,api,attribution,count,names,sectorNames}=window.siteLab;
 const form=$('request'),button=form.querySelector('button[type=submit]'),result=$('result'),delivery=$('delivery');
 const params=new URLSearchParams(location.search),privacy=params.get('privacy')==='1',ids=['name','tel','email','message'],configured=!privacy&&!$('request-config-summary').hidden;
 const label=id=>$(id).selectedOptions[0]?.textContent.trim()||'';
 const safe=(obj,key)=>Object.hasOwn(obj,key)?obj[key]:null;
 const project=safe(names,params.get('project')),branch=safe(sectorNames,params.get('bransh'));
 const service=safe({redesign:'Редизайн',logo:'Самостоятелно лого',shop:'Онлайн магазин'},params.get('service'));
 const context=[project?'По пример на „'+project+'“':'',branch?'Бранш: '+branch:'',service||'',safe(SL.goals,params.get('goal')),safe(SL.styles,params.get('style'))].filter(Boolean).join(' · ');
 if(context){const hint=document.createElement('p');hint.textContent=context;hint.className='context';form.querySelector('.notice').after(hint)}
 const kind=$('request-kind');
 const scope=privacy?'site':configured?'site':params.get('vid')==='demo'?'demo':params.get('paket')==='support'?'support':['logo','redesign','shop','support'].includes(params.get('service'))?params.get('service'):'site';
 kind.value=scope;
 const plain=scope!=='site';
 const copy={
  logo:['Запитване за лого','Посочете името, цветовете и къде ще използвате логото.'],
  support:['Поддръжка на сайт','Посочете адреса на сайта и опишете проблема или желаните промени.'],
  redesign:['Редизайн на сайт','Изпратете адреса на сайта и опишете какво искате да променим.'],
  shop:['Оферта за онлайн магазин','Опишете продуктите, начина на плащане и доставката. Ще подготвим индивидуална оферта.'],
  demo:['Безплатна предварителна визия','Опишете бизнеса си и предпочитания стил. Ще подготвим визията до 3 работни дни след получаване на материалите.']
 };
 if(plain){
  document.querySelector('main h1').textContent=copy[scope][0];
  document.title=copy[scope][0]+' | SiteLab';
  $('request-intro').textContent=copy[scope][1];
  const aside=document.querySelector('.request-flow aside');
  aside.querySelector('h2').textContent='След изпращане';
  aside.querySelector('p').textContent='Ще видите номер на запитването и лична връзка за проследяване. Запазете я, за да проверите статуса по-късно.';
  aside.querySelector('a').remove();
  document.querySelector('[for=uploads]').textContent=scope==='support'?'Снимки на проблема или документи':'Снимки, примери или задание';
 }
 const prompt={demo:'Бизнес и предпочитан стил',logo:'Име за изписване в логото',redesign:'Адрес на сегашния сайт',support:'Сайт за поддръжка',shop:'Какво ще продавате?',site:'Сфера на дейност'};
 $('brief').innerHTML='<label for="subject">'+prompt[scope]+'</label><input id="subject" maxlength="240">';
 ids.push('subject');
 if(plain){
  $('request-package-fields').hidden=scope!=='support';
  if(scope==='support')$('chosen').add(new Option('Поддръжка на съществуващ сайт','support'));
  $('chosen').value=scope==='support'?'support':'other';
  $('chosen').hidden=true;document.querySelector('[for=chosen]').hidden=true;
  if(scope!=='support')$('support').value='0';
  if(scope==='support')document.querySelector('[for=support]').textContent='План за поддръжка';
  document.querySelector('[for=message]').textContent={logo:'Цветове и идея за логото',demo:'Какво да включим във визията?',redesign:'Какво искате да променим?',support:'Каква помощ ви е нужна?',shop:'Доставка, плащания и нужни функции'}[scope]+' *';
 }
 kind.addEventListener('change',()=>{
  const opt=kind.value;
  location.assign(location.pathname+(opt==='site'?'':opt==='demo'?'?vid=demo':'?service='+opt))
 });
 const logo=configured&&scope==='site'?SL.logo():'';
 if(logo)$('files-list').innerHTML='<label class="inline-label"><input id="attach-logo" type="checkbox" checked> Приложи логото от конфигуратора</label>';
 const extraIds=configured?(params.get('extras')||'').split(',').filter(k=>SL.extras.includes(k)||k==='business'):[];
 const key='draft-v2-'+(privacy?'privacy':scope)+'-'+(project||'')+'-'+(branch||'');
 const previousKey=configured?key+location.search:null;
 const pending='retry-'+key;
 let challenge='';
 window.addEventListener('DOMContentLoaded',()=>SL.ready.then(({siteKey})=>{
  if(!siteKey)return;
  const js=document.createElement('script');js.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  js.onload=()=>window.turnstile.render('#shield',{sitekey:siteKey,action:'studio_inquiry',size:'flexible',callback:value=>challenge=value,'expired-callback':()=>challenge=''});
  js.onerror=()=>delivery.textContent='Неуспешна проверка. Презаредете страницата.';document.head.append(js);
 }));

 const fields=()=>Object.fromEntries([...ids,'chosen','support','request-kind'].map(id=>[id,$(id).value]));
 if(privacy){
  document.querySelector('main h1').textContent='Искане за лични данни';
  document.title='Искане за лични данни | SiteLab';
  $('request-intro').textContent='Опишете искането си за достъп, поправка, изтриване или друго право. Не прикачвайте документ за самоличност, освен ако не е поискан по сигурен канал.';
  $('request-package-fields').hidden=true;$('chosen').value='other';$('support').value='0';
  $('request-kind-field').hidden=true;$('request-config-summary').hidden=true;
  $('brief').hidden=true;document.querySelector('[for=message]').textContent='Вашето искане *';
  document.querySelector('[for=uploads]').textContent='Приложения, ако са необходими';
  button.textContent='Изпрати искане';
  form.querySelector('.notice').textContent='Искането ще бъде разгледано по реда на GDPR.';
  const aside=document.querySelector('.request-flow aside');if(aside){aside.hidden=true;}
  $('request-config-link').hidden=true;
 }
 const stored=()=>{try{return JSON.parse(get(key))||{}}catch{return {}}};
 const draft=stored();
 if(previousKey&&get(previousKey)){
  try{if(!get(key))Object.assign(draft,JSON.parse(get(previousKey)));save(key,JSON.stringify(draft));save(previousKey,null);save('retry-'+previousKey,null)}catch{}
 }
 for(const id of ids)if(typeof draft[id]==='string')$(id).value=draft[id];
 if(!privacy&&!configured&&!plain&&!location.search)for(const id of ['chosen','support'])if(draft[id]&&[...$(id).options].some(o=>o.value===draft[id]))$(id).value=draft[id];
 if(!configured&&$('request-kind').value==='demo'&&!$('chosen').value)$('chosen').value='other';
 if(!configured){
  $('support').dispatchEvent(new Event('change'));
  const configLink=$('request-config-link');
  function bind(){
   const u=new URL(configLink.href);
   if($('request-kind').value==='demo')u.searchParams.set('vid','demo');else u.searchParams.delete('vid');
   configLink.href=u.href;
   configLink.hidden=privacy||plain||['support','other'].includes($('chosen').value)&&$('request-kind').value!=='demo';
   if($('request-kind').value==='demo'&&!$('chosen').value)$('chosen').value='other';
  }
  for(const id of ['support','chosen','request-kind'])$(id).addEventListener('change',bind);
  bind();
 }
 const message=()=>[privacy?'ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)':'',privacy?'':context,!privacy&&$('subject').value.trim()?prompt[scope]+': '+$('subject').value.trim():'',privacy?'':$('request-config-text').textContent.trim(),$('message').value.trim()].filter(Boolean).join('\n\n');
 function currentText(){
  return [privacy?'Искане за лични данни':scope==='demo'?'Заявка за предварителна визия':'Запитване до SiteLab · '+label('request-kind'),'Име / Фирма: '+$('name').value.trim(),'Имейл: '+$('email').value.trim(),'Телефон: '+$('tel').value.trim(),...(plain||privacy?[]:['Пакет: '+label('chosen')]),...(!privacy&&(!plain||scope==='support')?['Поддръжка: '+label('support')]:[]),message()].join('\n')
 }
 let initialized=false,dirty=false;
 const persist=()=>{
  if(!initialized)return;
  const data=fields();save(key,JSON.stringify(data));dirty=true;
  if(!result.hidden)$('draft').value=currentText();
 };
 form.addEventListener('input',()=>{persist();delivery.textContent='';});
 form.addEventListener('change',persist);
 for(const id of ['request-config-edit','request-config-link'])$(id).addEventListener('click',persist);
 window.addEventListener('pagehide',()=>{if(dirty&&!sent)persist()});
 function clear(){
  for(const id of ids)$(id).value='';
  $('confirm').checked=false;result.hidden=true;$('draft').value='';delivery.textContent='';
  for(const k of [key,pending])save(k,null);$('uploads').value='';dirty=false;
 }
 $('clear-draft').onclick=()=>{clear();$('name').focus()};
 $('preview').onclick=()=>{result.hidden=false;$('draft').value=currentText();$('draft').focus();$('status').textContent='Черновата не е изпратена.';count('draft')};
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('draft').value);$('status').textContent='Копирано.'}catch{$('draft').select();$('status').textContent='Копирайте маркирания текст.'}};
 $('download').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([currentText()],{type:'text/plain;charset=utf-8'}));a.download='sitelab-zapitvane.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 let sent=false;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(button.disabled||sent)return;
  if(!$('name').value.trim()||!$('message').value.trim()||!/^\S+@\S+\.\S+$/.test($('email').value.trim())){
   delivery.textContent='Проверете името, имейла и описанието.';delivery.focus();return
  }
  persist();
  const data={event:'send',...attribution(),...(privacy?{source:null,variant:null,page:'contact'}:{}),service:scope,extras:extraIds,kind:scope==='demo'?'demo':'site',name:$('name').value.trim(),email:$('email').value.trim(),phone:$('tel').value.trim(),package:$('chosen').value,support:$('support').value,message:message(),website:$('website').value,confirm:$('confirm').checked};
  const files=Array.from($('uploads').files);
  const brand=$('attach-logo')?.checked?logo:'';
  if(files.length+Number(!!brand)>3||files.reduce((s,f)=>s+f.size,brand.length*.75)>3145728||files.some(f=>!['image/png','image/jpeg','image/webp','application/pdf'].includes(f.type))){
   delivery.textContent='До 3 файла JPG, PNG, WebP или PDF, общо до 3 MB с логото.';delivery.focus();return
  }
  const signature=JSON.stringify({...data,variant:null,source:null,files:files.map(f=>[f.name,f.lastModified,f.size]),logo:brand.length});let last;try{last=JSON.parse(get(pending))}catch{}
  const same=last?.signature===signature;
  data.id=same?last.id:crypto.randomUUID();data.token=same?last.token:SL.token();save(pending,JSON.stringify({signature,id:data.id,token:data.token}));
  if(!privacy)count('form_submit');
  button.disabled=true;delivery.textContent='Изпращане…';
  const lock=Array.from(form.elements).filter(el=>!el.disabled);lock.forEach(el=>el.disabled=true);
  try{
   data.files=await Promise.all(files.map(async f=>({name:f.name,content:await SL.read(f)})));
   if(brand)data.files.push({name:'logo.'+brand.split(/[;/]/)[1],content:brand});
   const response=await SL.call('submit',{...data,captcha:challenge});
   if(!response.ok)throw Error();
   sent=true;clear();if(configured){save('config',null,true);save('brand',null)}
   save('receipt',JSON.stringify({token:data.token,reference:response.reference}));
   location.replace('../polucheno/#'+data.token);
  }catch(err){
   window.turnstile?.reset();challenge='';
   delivery.textContent=err.message==='403'?'Завършете проверката за сигурност.':err.message==='400'?'Проверете данните и формата на файловете.':err.message==='429'?'Има много опити. Опитайте след 10 минути.':'Няма потвърждение за получаване. Опитайте отново или изтеглете черновата.';
   button.disabled=false;delivery.focus();count('error');
  }finally{lock.forEach(el=>el.disabled=false)}
 });
 form.addEventListener('focusin',()=>count('form'),{once:true});
 window.addEventListener('pageshow',e=>{
  if(!e.persisted||sent)return;
  if(!get(key)){clear();return}
  const latest=stored();
  for(const id of ids)if(typeof latest[id]==='string')$(id).value=latest[id];
  dirty=false;
  if(!result.hidden)$('draft').value=currentText();
 });
 initialized=true;form.inert=false;form.removeAttribute('aria-busy');form.dataset.ready='true';button.disabled=false;
})();
