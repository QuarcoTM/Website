'use strict';
(()=>{
 const all=s=>Array.from(document.querySelectorAll(s)),one=s=>document.querySelector(s),section=document.body.dataset.section;
 const safe=url=>/^https:\/\//i.test(url||'');
 const create=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
 const {get,save}=siteLab;
 if($('tracking')){
  const host=$('tracking'),token=location.hash.slice(1);
  let receipt;try{receipt=JSON.parse(get('receipt'))}catch{}
  const key=token||receipt?.token;
  const received=section==='polucheno';
  const heading=one('main h1');
  function help(invalid){
   heading.textContent='Проследяване на запитване';
   host.replaceChildren(create('h2',invalid?'Връзката е невалидна':'Отворете личната връзка за проследяване'));
   host.append(create('p','Ще я намерите на страницата за потвърждение, която се отваря веднага след изпращане на запитването. За проследяване не е нужен клиентски профил.'));
   const contact=create('a','Поискай връзка за проследяване','btn');contact.href='../dostap/?type=link';
   host.append(create('p','Ако сте изгубили връзката, поискайте помощ с имейла от запитването.'),contact);
  }
  if(!/^[a-f0-9]{64}$/.test(key||''))help(Boolean(token));
  else{
   const a=create('a','Проследи запитването','textlink');a.href='../status/#'+key;
   const copy=create('button','Копирай връзката за проследяване','btn');
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(a.href);copy.textContent='Връзката е копирана'}catch{const t=create('input');t.value=a.href;t.readOnly=true;t.setAttribute('aria-label','Връзка за проследяване');host.append(t);t.select()}};
   const status=create('p','Проверяваме статуса…');host.append(status);
   function links(reference){
    if(copy.isConnected)return;
    host.append(create('p','Запазете личната връзка, за да проверите статуса по-късно. Не я споделяйте с други хора.'),copy);
    if(received){
     const download=create('button','Изтегли потвърждение','btn outline');
     download.type='button';
     download.onclick=()=>{
      const text=['SiteLab','Получено запитване № '+reference,'Срок за отговор: до 1 работен ден.','Лична връзка за проследяване:',a.href,'Не споделяйте връзката с други хора.'].join('\n');
      const file=create('a','');file.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));file.download='SiteLab-confirmation.txt';file.click();setTimeout(()=>URL.revokeObjectURL(file.href),2000);
     };
     const line=create('p');line.append(a);
     host.append(document.createTextNode(' '),download,line);
     host.prepend(create('p','Ще ви отговорим до 1 работен ден. Потвърждението е достъпно тук. Не се изпраща автоматичен имейл.'));
    }
   }
   if(receipt?.token===key){status.textContent='Запитване № '+receipt.reference;links(receipt.reference)}
   SL.call('status',{token:key}).then(s=>{
    status.textContent='Запитване № '+s.reference+' · '+({new:'Получено',qualified:'Обработва се',offer:'Подготвена оферта',won:'Прието',lost:'Приключено'}[s.status]||'В процес на обработка');
    links(s.reference)
   }).catch(err=>{
    if(!copy.isConnected&&['400','403','404'].includes(err.message)){help(true);return}
    if(!copy.isConnected)heading.textContent='Проследяване на запитване';
    status.textContent=(copy.isConnected?'Запитване № '+receipt.reference+' · ':'')+'Не успяхме да проверим статуса. Опитайте отново след малко.';
   })
  }
 }
 if($('diff')&&window.ResizeObserver)new ResizeObserver(([e])=>document.documentElement.style.setProperty('--header-height',e.target.offsetHeight+'px')).observe(one('header'));
 if($('diff'))$('diff').onchange=()=>{
  for(const body of all('.comparison tbody')){
   let count=0;for(const row of body.rows){if(row.cells.length<2)continue;
    row.hidden=$('diff').checked&&new Set(Array.from(row.cells).slice(1).map(c=>c.textContent.trim())).size===1;
    if(!row.hidden)count++
   }body.hidden=!count
  }
 };
 const narrow=matchMedia('(max-width:760px)');
 for(const ul of all('.price ul.checks')){
  const b=create('button','Какво включва','fold');b.type='button';ul.before(b);
  function toggle(open){b.setAttribute('aria-expanded',open);ul.hidden=!open;b.textContent=open?'Скрий подробностите':'Какво включва'}
  b.onclick=()=>toggle(ul.hidden);toggle(!narrow.matches);narrow.addEventListener('change',()=>toggle(!narrow.matches))
 }
 const up=create('button','↑','back-top');up.setAttribute('aria-label','Към началото');document.body.append(up);
 const show=()=>up.hidden=scrollY<850;show();addEventListener('scroll',show,{passive:true});
 up.onclick=()=>{one('header a')?.focus({preventScroll:true});scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})};
 let start,block=false;
 document.addEventListener('touchstart',e=>{
  const stage=e.target.closest('.product-view,dialog.zoom');start=stage&&e.touches.length===1?[stage,e.touches[0].clientX,e.touches[0].clientY]:null;block=false
 },{passive:true});
 document.addEventListener('touchend',e=>{
  if(!start)return;const [stage,x,y]=start,t=e.changedTouches[0];start=null;
  if(Math.abs(x-t.clientX)<44||Math.abs(x-t.clientX)<1.5*Math.abs(y-t.clientY))return;
  block=true;(stage.matches('dialog')?stage.querySelectorAll('button')[x>t.clientX?1:0]:one('[data-shift="'+(x>t.clientX?1:-1)+'"]'))?.click()
 },{passive:true});
 document.addEventListener('click',e=>{if(block&&e.target.closest('.product-view')){e.preventDefault();block=false}},true);
 if(one('.product-view')){
  const b=create('button','Детайл','scroll-shot'),screen=one('.laptop'),detail=create('img');
  detail.alt='';detail.src=screen.querySelector('img').src.replace('-wide.jpg','-detail.jpg');detail.loading='lazy';b.setAttribute('aria-pressed','false');one('.gallery-controls span').after(b); 
  const layer=create('div',null,'detail-layer');layer.append(detail);screen.append(layer);
  b.onclick=()=>{const open=!screen.classList.contains('shifted');if(open)detail.src=screen.querySelector('img').src.replace('-wide.jpg','-detail.jpg');
   b.setAttribute('aria-pressed',String(open));b.textContent=open?'Начало':'Детайл';screen.classList.toggle('shifted',open)};
  all('[data-shift]').forEach(a=>a.addEventListener('click',()=>{if(screen.classList.contains('shifted'))b.click()}))
 }
 for(const i of all('main picture img')){if(!i.complete){i.classList.add('loading-shot');i.onload=i.onerror=()=>i.classList.remove('loading-shot')}}
 const form=$('match')||$('site-config');
 if(form){
  form.insertAdjacentHTML('beforeend','<div class="budget"><label for="budget">Бюджет за изработка (€)</label><input id="budget" inputmode="decimal" type="number" min="0" step=".01" placeholder="По избор"><p id="balance" role="status"></p></div>');
  const budget=()=>{
   const base=one('input[name=base]:checked')?.value||({many:'business',products:'catalog',basic:'start'}[$('goal')?.value]);
   const price=base&&SL.r[base]+all('#site-config input[name=extra]:checked:not(:disabled),#match input:checked').reduce((n,x)=>n+SL.r[x.value==='business'?'google':x.value]*(x.value==='page'?+$('cfg-page-count').value:1),0)+(base==='start'&&$('self')?.value==='me'?SL.r.admin:0);
   const max=+$('budget').value;
   $('balance').textContent=!max?'':!base?'Магазинът изисква индивидуална оферта.':(price<=max?'Остават '+money(max-price):'Над бюджета с '+money(price-max))+' · '+(max<SL.r.start?'Базовата цена е '+money(SL.r.start):'В бюджета влизат базовите пакети '+['start','business','catalog'].filter(k=>SL.r[k]<=max).map(k=>SL.labels[k]).join(', ')+'.')
  };
  form.addEventListener('input',budget);form.addEventListener('change',budget);window.addEventListener('rates',budget);
 }
 function apply(rates){
  for(const k of Object.keys(SL.r))if(typeof rates[k]==='number')SL.r[k]=rates[k];
  const r=SL.r;
  const walk=document.createTreeWalker(one('main'),NodeFilter.SHOW_TEXT);let n;
  while(n=walk.nextNode()){
   if(!n.nodeValue.includes('€')||n.parentElement.closest('#summary,#request-config-summary,#mock,.budget,#recommendation,.demo-view'))continue;
   const label=n.parentElement.closest('label, tr, article,li,details')||n.parentElement.parentElement;
   const k=label.querySelector('[name=extra]')?.value;
   const match=k==='business'?'google':k||(/панел/i.test(label.innerText)?'admin':/Google Business/i.test(label.innerText)?'google':/статистика|Analytics/i.test(label.innerText)?'analytics':/калкулатор/i.test(label.innerText)?'calculator':/блог/i.test(label.innerText)?'blog':null);
   n.nodeValue=n.nodeValue.replace(/(^|[^\d.,])(299|199|99|224|214|124|114|19,90|9,90|25|15|10|5)(?=\s*€)/g,(_,pre,v)=>pre+new Intl.NumberFormat('bg-BG').format(({'299':r.catalog,'199':r.business,'99':r.start,'224':r.business+r.booking,'214':r.business+r.lang,'124':r.start+r.booking,'114':r.start+r.lang,'19,90':r.extended,'9,90':r.tech,'25':r.booking,'15':r[match]??r.lang,'10':r[match]??r.logo,'5':r.page})[v]))
  }
  for(const ld of all('script[type="application/ld+json"]')){
   try{const data=JSON.parse(ld.textContent);data.mainEntity?.itemListElement?.forEach((item,i)=>{if(item.priceSpecification)item.priceSpecification.minPrice=r[['start','business','catalog'][i]]});ld.textContent=JSON.stringify(data)}catch{}
  }
  window.dispatchEvent(new Event('rates'));$('site-config')?.dispatchEvent(new Event('input'));
 }
 function publish(rows){
  const kinds={portfolio:'work',polezno:'article',uslugi:'service',home:'review'};
  const list=rows.filter(x=>x.kind===kinds[section]);
  if(!list.length)return;
  const block=create('section',null,'wrap section posted');block.append(create('h2',{portfolio:'Още проекти',polezno:'Нови статии',uslugi:'Още услуги',home:'Отзиви от клиенти'}[section]));
  for(const row of list){
   const el=create('article');el.append(create('h3',row.title));
   if(row.kind==='work'&&safe(row.meta.image)){const img=create('img');img.src=row.meta.image;img.alt=row.title;img.loading='lazy';el.append(img)}
   if(row.meta.project)el.append(create('b',row.meta.project));
   el.append(create('p',row.body));
   if(safe(row.meta.link)){const a=create('a',row.kind==='review'?'Източник на отзива':'Виж повече','textlink');a.href=row.meta.link;a.rel='noopener noreferrer';el.append(a)}
   block.append(el)
  }
  (one('main .endline')||one('main').appendChild(create('div'))).before(block)
 }
 SL.ready=SL.call('content').then(data=>{
  const rates=data.rows.find(x=>x.kind==='prices')?.meta.rates;
  if(rates&&Object.keys(SL.r).some(k=>rates[k]!=null&&rates[k]!==SL.r[k]))apply(rates);publish(data.rows);return data
 }).catch(()=>({rows:[]}));
})();
