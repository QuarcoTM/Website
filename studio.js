'use strict';
(()=>{
const by=id=>document.getElementById(id),one=s=>document.querySelector(s),many=s=>[...document.querySelectorAll(s)];
const names={terasata:'Терасата',uredi:'Уреди за дома','za-usmivka':'За усмивка','den-i-nosht':'Ден и Нощ'};
const sectorNames={restoranti:'Ресторанти',saloni:'Салони за красота',avtoservizi:'Автосервизи',stroitelstvo:'Строителни фирми',magazini:'Магазини','mestni-uslugi':'Местни услуги'};
const q=new URLSearchParams(location.search),section=document.body.dataset.section||'';
const root=new URL('./',document.currentScript.src),link=path=>new URL(path,root).href;
const get=(key,local=false)=>{try{return (local?localStorage:sessionStorage).getItem('sitelab:'+key)}catch{return null}};
const save=(key,value,local=false)=>{try{const store=local?localStorage:sessionStorage;value==null?store.removeItem('sitelab:'+key):store.setItem('sitelab:'+key,value)}catch{}};
const api='https://ufppcglkodrrgsiwcekh.supabase.co/functions/v1/sitelab-intake';
const page=({home:'home',uslugi:'services',portfolio:'cases',ceni:'prices',konfigurator:'config',kontakti:'contact',branshove:'sector',pomoshnik:'guide',polezno:'article','demo-zayavka':'demo','demo-panel':'demo'})[section.split('/')[0]]||'other';
// Increment policy version when adding a new purpose or materially changing providers.
const consentMax=180*86400000,policyVersion=1;
const categories=Object.freeze({necessary:true,preferences:false,analytics:true,marketing:false});
function choice(){
 try{
  const p=JSON.parse(get('stats-v2',true));
  if(!['yes','no'].includes(p?.value)||!Number.isFinite(p.time)||p.time>Date.now()||Date.now()-p.time>=consentMax||(p.version??1)!==policyVersion)return null;
  return {version:policyVersion,time:p.time,value:p.value,preferences:categories.preferences&&p.preferences===true,marketing:categories.marketing&&p.marketing===true};
 }catch{return null}
}
let viewed=false,sessionConsent=null;
const effective=()=>choice()||(sessionConsent&&Date.now()-sessionConsent.time<consentMax?sessionConsent:null);
const can=category=>category==='necessary'||(categories[category]===true&&(category==='analytics'?effective()?.value==='yes':effective()?.[category]===true));
const permitted=()=>can('analytics');
window.siteLabConsent=Object.freeze({can,get:()=>({necessary:true,preferences:can('preferences'),analytics:can('analytics'),marketing:can('marketing')}),categories,version:policyVersion});
function notifyConsent(){window.dispatchEvent(new CustomEvent('sitelab:consentchange',{detail:window.siteLabConsent.get()}))}
function attribution(){
 if(!permitted())return {source:null,variant:null,page};
 let source=get('source'),variant=get('variant');
 if(!source){
  const tag=q.get('utm_source')?.toLowerCase();
  const host=document.referrer?new URL(document.referrer).hostname:'';
  source=['facebook','instagram','google'].find(s=>tag===s||host===s+'.com'||host.endsWith('.'+s+'.com'))||(tag||host&&host!==location.hostname?'other':'direct');
  save('source',source);
 }
 if(!variant&&page==='home'){variant=Math.random()<.5?'A':'B';save('variant',variant)}
 return {page,source,variant:variant||'none'};
}
function count(event){
 if(permitted()&&q.get('privacy')!=='1')fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,...attribution()}),keepalive:true,credentials:'omit'}).catch(()=>{});
}
window.siteLab={get,save,api,attribution,count,names,sectorNames};
function refresh(){
 if(by('preference'))by('preference').textContent=effective()?'Предпочитанията са запазени.':'Все още няма запазен избор.';
 for(const category of ['preferences','analytics','marketing']){
  const input=one('[data-cookie-category="'+category+'"]');
  if(input){input.disabled=!categories[category];input.checked=can(category)}
 }
 if(one('[data-main-action]'))one('[data-main-action]').textContent=attribution().variant==='B'?'Конфигурирай сайт':'Изчисли цена';
}
function viewOnce(){if(permitted()&&!viewed){viewed=true;count('view')}}
function preference(v){
 if(!['yes','no','custom'].includes(v))return;
 const allow=category=>categories[category]===true&&(v==='yes'||(v==='custom'&&one('[data-cookie-category="'+category+'"]')?.checked===true));
 const value={version:policyVersion,value:allow('analytics')?'yes':'no',preferences:allow('preferences'),marketing:allow('marketing'),time:Date.now()};
 save('stats-v2',JSON.stringify(value),true);sessionConsent=choice()?null:value;save('stats',null,true);
 if(!permitted()){save('source',null);save('variant',null)}
 one('.consent')?.remove();refresh();notifyConsent();viewOnce();
}
function renderConsent(){
 if(effective()||section==='poveritelnost'){one('.consent')?.remove();return}
 if(one('.consent'))return;
 const box=document.createElement('aside');box.className='consent';box.setAttribute('aria-label','Настройки за бисквитки');
 box.innerHTML='<span>Използваме бисквитки и сходни технологии за функционирането на сайта. Управлявайте съгласието си за аналитични, функционални и рекламни цели. <a class="textlink">Настройки на бисквитките</a></span><button type="button" data-stats="no">Само необходими</button><button type="button" data-stats="yes">Приемам всички</button>';
 box.querySelector('a').href=link('poveritelnost/#cookies');
 box.querySelectorAll('button').forEach(b=>b.onclick=()=>preference(b.dataset.stats));
 document.body.append(box);
}
if(!permitted()){save('source',null);save('variant',null)}
many('[data-stats]').forEach(b=>b.onclick=()=>preference(b.dataset.stats));
renderConsent();refresh();notifyConsent();viewOnce();
window.addEventListener('storage',e=>{if(e.key==='sitelab:stats-v2'||e.key===null){sessionConsent=null;if(!permitted()){save('source',null);save('variant',null)}renderConsent();refresh();notifyConsent();viewOnce()}});
window.addEventListener('pageshow',()=>{if(choice())sessionConsent=null;if(!permitted()){save('source',null);save('variant',null)}renderConsent();refresh();notifyConsent();viewOnce()});
one('[data-main-action]')?.addEventListener('click',()=>count('main'));
const cached=get('config',true);
 if(cached){try{if(Date.now()-JSON.parse(cached).time>=2592000000)save('config',null,true)}catch{save('config',null,true)}}
const current=by('current-project');
if(current){
 const stage=one('.product-view'),keys=Object.keys(names);
 const first=[...stage.querySelectorAll('picture')];
 const templates=first.map(pic=>pic.outerHTML);
 const pairs=new Map([[0,first]]);
 let visible=0,target=0,request=0;
 const wrap=i=>(i+keys.length)%keys.length;
 function prepare(i,priority){
  if(!pairs.has(i)){
   const pair=templates.map((html,n)=>{
    const template=document.createElement('template');
    template.innerHTML=html.replaceAll('terasata-',keys[i]+'-');
    const picture=document.importNode(template.content.firstElementChild,true);
    const img=picture.querySelector('img');
    img.alt=names[keys[i]]+(n?' на телефон':' на компютър');
    img.fetchPriority=priority;
    return picture;
   });
   pairs.set(i,pair);
  }
  const pair=pairs.get(i);
  return Promise.all(pair.map(async picture=>{
   const img=picture.querySelector('img');
   if(priority==='high')img.fetchPriority='high';
   if(img.decode)await img.decode();
   else if(!img.complete)await new Promise((ok,fail)=>{
    img.addEventListener('load',ok,{once:true});
    img.addEventListener('error',fail,{once:true});
   });
   if(!img.naturalWidth)throw Error('Image unavailable');
  })).then(()=>pair).catch(err=>{
   if(i!==visible&&pairs.get(i)===pair)pairs.delete(i);
   throw err;
  });
 }
 function preload(){
  if(navigator.connection?.saveData)return;
  for(const delta of [1,-1]){
   const i=wrap(visible+delta);
   if(!pairs.has(i))prepare(i,'low').catch(()=>{});
  }
 }
 prepare(0,'high').then(preload,preload);
 many('[data-shift]').forEach(button=>button.onclick=async()=>{
  const id=++request,i=target=wrap(target+Number(button.dataset.shift));
  stage.setAttribute('aria-busy','true');
  try{
   if(i===visible)return;
   const pair=await prepare(i,'high');
   if(id!==request)return;
   // Commit both screens, caption and destination in the same frame.
   if(stage.querySelector('.shifted'))one('.scroll-shot')?.click();
   stage.querySelectorAll('picture').forEach((pic,n)=>pic.replaceWith(pair[n]));
   visible=i;
   stage.href=link('portfolio/'+keys[i]+'/');
   current.textContent=names[keys[i]];
   window.SLMotion?.play(current,[{opacity:.25,transform:'translate3d(0,7px,0)'},{opacity:1,transform:'none'}],420,false);
   preload();
  }catch{
   if(id===request)target=visible;
  }finally{
   if(id===request)stage.removeAttribute('aria-busy');
  }
 });
}
const shots=many('.enlarge');
if(shots.length){
 const dlg=document.createElement('dialog');dlg.className='zoom';dlg.setAttribute('aria-label','Галерия');
 dlg.innerHTML='<div class="zoom-controls"><button aria-label="Предишна снимка">‹</button><span aria-live="polite"></span><button aria-label="Следваща снимка">›</button><button aria-label="Затвори">×</button><button aria-label="Приближи" aria-pressed="false">+</button></div><div class="zoom-viewport"><img alt=""></div>';
 const image=dlg.querySelector('img'),viewport=dlg.querySelector('.zoom-viewport'),[prev,next,close,magnify]=dlg.querySelectorAll('button');
 let i=0,target=0,request=0,zoomed=false;
 function zoom(on,animate=true){
  const before=image.getBoundingClientRect();window.SLMotion?.stop(image);
  zoomed=on;viewport.classList.toggle('is-magnified',on);magnify.setAttribute('aria-pressed',String(on));magnify.setAttribute('aria-label',on?'Отдалечи':'Приближи');magnify.textContent=on?'−':'+';
  if(on){viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;viewport.scrollTop=0}else{viewport.scrollLeft=0;viewport.scrollTop=0}
  const after=image.getBoundingClientRect();
  if(animate&&before.width&&before.height&&after.width&&after.height)window.SLMotion?.play(image,[{transform:'translate3d('+(before.left-after.left)+'px,'+(before.top-after.top)+'px,0) scale('+before.width/after.width+','+before.height/after.height+')'},{transform:'none'}],260,false);
 }
 function caption(img,k){image.alt=img.alt;dlg.querySelector('span').textContent=img.alt+' · '+(k+1)+' / '+shots.length}
 async function show(n){
  const id=++request,k=target=(n+shots.length)%shots.length,img=shots[k].querySelector('img');
  const src=img.src,preview=img.currentSrc||src;
  // Open immediately using the available thumbnail; fetch the full image only on request.
  const opening=!dlg.open;
  if(opening){i=k;zoom(false,false);image.src=preview;caption(img,k);document.body.append(dlg);dlg.showModal()}
  const decoded=new Image();decoded.src=src;dlg.setAttribute('aria-busy','true');
  let full=src;try{if(decoded.decode)await decoded.decode()}catch{full=preview}
  if(id!==request||!dlg.open)return;
  i=k;zoom(false,false);image.src=full;caption(img,k);
  if(!opening)window.SLMotion?.play(image,[{opacity:.3,transform:'translate3d(6px,0,0)'},{opacity:1,transform:'none'}],260,false);
  dlg.removeAttribute('aria-busy');
 }
 shots.forEach((s,j)=>s.onclick=()=>show(j));prev.onclick=()=>show(target-1);next.onclick=()=>show(target+1);close.onclick=()=>{request++;dlg.close()};
 magnify.onclick=()=>zoom(!zoomed);image.onclick=()=>zoom(!zoomed);
 dlg.addEventListener('close',()=>{request++;zoom(false,false);dlg.removeAttribute('aria-busy')});
 dlg.onkeydown=e=>{if(e.key==='ArrowRight'&&!zoomed)next.click();if(e.key==='ArrowLeft'&&!zoomed)prev.click()};
 dlg.onclick=e=>{if(e.target===dlg)close.click()};
}
if(by('match')){
 const form=by('match'),rec=by('recommendation');
 function recommend(){
  const sector=by('sector').value,goal=by('goal').value,self=by('self').value;
  const pack=goal==='products'?'catalog':goal==='many'?'business':'start';
  const extras=many('#match input:checked').map(el=>el.value);
  if(self==='me'&&pack==='start')extras.push('admin');
  const support=self==='team'?'19.9':'0';
  const params=new URLSearchParams({paket:goal==='shop'?'other':pack,bransh:sector,extras:extras.join(','),support});
  const price=SL.r[pack]+extras.reduce((v,k)=>v+SL.r[k],0);
  const title={start:'Старт',business:'Бизнес',catalog:'Каталог'}[pack];
  const why={start:'Една страница за представяне, услуги и контакти.',business:'Отделни страници, форма и включен административен панел.',catalog:'Категории, филтри, управление и въвеждане на 20 продукта.'}[pack];
  rec.innerHTML=goal==='shop'?'<h2>Индивидуална оферта</h2><p>Кошницата, доставката и онлайн плащанията изискват отделна оценка.</p><a class="btn">Поискай оферта</a>':'<h2>'+title+'</h2><p>'+why+'</p><p>'+extras.map(k=>SL.labels[k]+' +'+SL.r[k]+' €').join('<br>')+'</p><strong>От '+price+' €</strong><p>'+(support==='0'?'Без абонамент':'Разширена поддръжка '+money(SL.r.extended)+'/месец')+'</p><a class="btn">Виж конфигурацията</a>';
  if(goal==='shop')params.set('service','shop');
  rec.querySelector('a').href=link((goal==='shop'?'zapitvane/':'konfigurator/')+'?'+params);
  rec.querySelector('a').onclick=()=>count('recommend');
 }
 by('sector').onchange=()=>{
  const s=by('sector').value;
  by('goal').value=s==='magazini'?'products':!s||['saloni','avtoservizi','restoranti','mestni-uslugi'].includes(s)?'basic':'many';
  one('[value=lang]').checked=s==='restoranti';one('[value=booking]').checked=['saloni','avtoservizi'].includes(s);
 };
 window.addEventListener('rates',recommend);form.onchange=recommend;form.onsubmit=e=>e.preventDefault();recommend();
}
if(by('catalog-lab')) document.addEventListener('catalog-saved',()=>count('example'));
if(by('site-config')){
 const form=by('site-config'),bar=one('.mobile-total');
 function update(){
  const total=by('cfg-total'),monthly=by('cfg-month');
  by('quick-price').textContent=total.textContent;by('quick-month').textContent=monthly.textContent+' / месец';
  if(by('cfg-request').hasAttribute('href'))save('config',JSON.stringify({time:Date.now(),query:location.search}),true);
 }
 bar.hidden=false;new IntersectionObserver(([entry])=>bar.hidden=entry.isIntersecting).observe(by('summary'));
 let optionRecorded=false,continueRecorded=false;
 form.addEventListener('input',update);form.addEventListener('change',()=>{update();count('change');if(!optionRecorded&&permitted()){optionRecorded=true;count('config_options')}});
 document.addEventListener('click',e=>{const el=e.target.closest('#cfg-request,.mobile-total a');if(el&&by('cfg-request').hasAttribute('href')&&!continueRecorded&&permitted()){continueRecorded=true;count('config_continue')}});
 window.addEventListener('pageshow',update);update();count('start');
 const discard=by('discard-config')||document.createElement('button');discard.type='button';discard.className='quiet';discard.textContent='Изчисти конфигурацията';
 discard.onclick=()=>{save('config',null,true);save('brand',null);location.replace(link('konfigurator/?paket=start'))};if(!discard.isConnected)form.append(discard);
}
})();
