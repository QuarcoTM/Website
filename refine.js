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
     window.SLMotion?.success(host);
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
 const narrow=matchMedia('(max-width:760px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const [index,ul] of all('.price ul.checks').entries()){
  const b=create('button','Какво включва','fold');b.type='button';
  // One flex item contains both the button and the collapsible area.
  // Its internal height includes the list margins, so nothing jumps at the end.
  const group=create('div',null,'price-fold-group'),body=create('div',null,'price-fold-body');
  ul.before(group);group.append(b,body);body.append(ul);
  if(!ul.id)ul.id='price-included-'+index;
  b.setAttribute('aria-controls',ul.id);
  let running=null,wanted=!narrow.matches;
  function label(open){b.setAttribute('aria-expanded',String(open));b.textContent=open?'Скрий подробностите':'Какво включва'}
  function cancel(){const old=running;running=null;old?.cancel()}
  function settle(open){
   cancel();wanted=open;ul.hidden=!open;body.inert=!open;
   body.style.removeProperty('overflow');body.style.removeProperty('height');
   body.dataset.foldState=open?'open':'closed';label(open);
  }
  function toggle(open){
   const from=body.getBoundingClientRect().height;
   cancel();wanted=open;label(open);
   if(reduced.matches||!body.animate||!narrow.matches){settle(open);return}
   ul.hidden=false;body.inert=!open;
   body.dataset.foldState='measuring';body.style.removeProperty('height');
   const to=open?body.getBoundingClientRect().height:0;
   if(Math.abs(from-to)<.5){settle(open);return}
   body.dataset.foldState=open?'opening':'closing';
   body.style.height=from+'px';body.style.overflow='hidden';
   const anim=body.animate([{height:from+'px'},{height:to+'px'}],{duration:320,easing:'cubic-bezier(.25,.55,.3,1)',fill:'both'});
   running=anim;anim.onfinish=()=>{if(running===anim)settle(open)};
  }
  b.onclick=()=>toggle(!wanted);settle(wanted);
  narrow.addEventListener('change',()=>settle(!narrow.matches));reduced.addEventListener('change',()=>settle(wanted));
 }
 const up=create('button','↑','back-top');up.type='button';up.setAttribute('aria-label','Към началото');document.body.append(up);
 let upFrame=0,upVisible=null;
 const show=()=>{upFrame=0;const on=scrollY>=850;if(on===upVisible)return;upVisible=on;up.classList.toggle('is-visible',on);up.tabIndex=on?0:-1;up.setAttribute('aria-hidden',String(!on));up.disabled=!on};
 const scheduleUp=()=>{if(!upFrame)upFrame=requestAnimationFrame(show)};
 show();addEventListener('scroll',scheduleUp,{passive:true});addEventListener('pageshow',scheduleUp);
 up.onclick=()=>{one('header a')?.focus({preventScroll:true});scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})};
 let start,block=false;
 document.addEventListener('touchstart',e=>{
  const stage=e.target.closest('.product-view,dialog.zoom');start=stage&&e.touches.length===1?[stage,e.touches[0].clientX,e.touches[0].clientY]:null;block=false
 },{passive:true});
 document.addEventListener('touchend',e=>{
  if(!start)return;const [stage,x,y]=start,t=e.changedTouches[0];start=null;
  if(stage.matches('dialog')&&stage.querySelector('.is-magnified'))return;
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

;(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const el=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls||''});
 const NS='http://www.w3.org/2000/svg';
 const nav=$('#nav');
 if(nav){
  const items=[...nav.children].map(x=>x.matches('details')?x.querySelector('summary'):x).filter(x=>x&&x.matches('a,summary')&&!x.classList.contains('btn'));
  if(items.length){
   const line=el('span','nav-indicator');line.setAttribute('aria-hidden','true');nav.append(line);nav.classList.add('polished-nav');
   const current=items.find(x=>x.hasAttribute('aria-current'));let target=current;
   function move(to){target=to;if(!to){line.style.opacity='0';return}const r=to.getBoundingClientRect(),n=nav.getBoundingClientRect();line.style.transform='translate3d('+(r.left-n.left)+'px,0,0)';line.style.width=r.width+'px';line.style.opacity=r.width?'1':'0'}
   items.forEach(item=>{item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')move(item)});item.addEventListener('focus',()=>move(item))});
   nav.addEventListener('pointerleave',()=>move(current));
   nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))move(current)});
   if('ResizeObserver'in window)new ResizeObserver(()=>move(target)).observe(nav);
   else addEventListener('resize',()=>move(target),{passive:true});
   move(current);
  }
 }
 // Small operable examples, using inline SVG rather than image downloads.
 const samples={
  web:{label:'Превключи между компютър и телефон',art:'<rect x="7" y="9" width="72" height="43" rx="4" fill="white"/><path d="M7 18h72M13 14h2m4 0h2m4 0h2"/><rect x="13" y="24" width="29" height="17" rx="2" fill="currentColor" opacity=".19"/><path d="M49 25h23m-23 6h18m-18 6h20M12 46h60M34 57h18"/><g class="preview-change"><rect x="65" y="18" width="24" height="43" rx="5" fill="#fff"/><path d="M71 25h12m-12 6h12m-12 16h12m-9 8h6"/><rect x="71" y="34" width="12" height="9" rx="1" fill="currentColor" opacity=".25"/></g>'},
  catalog:{label:'Покажи пример за филтриране на продукти',art:'<rect x="7" y="9" width="82" height="53" rx="5" fill="white"/><path d="M7 20h82M14 15h18"/><rect x="55" y="13" width="27" height="4" rx="2" fill="currentColor" opacity=".25"/><g fill="currentColor" fill-opacity=".12"><rect x="13" y="27" width="19" height="21" rx="3"/><rect x="38" y="27" width="19" height="21" rx="3" class="preview-change"/><rect x="63" y="27" width="19" height="21" rx="3"/></g><path d="M14 54h17m8 0h17m8 0h17"/>'},
  support:{label:'Покажи пример за проверка на сайта',art:'<rect x="9" y="8" width="78" height="54" rx="5" fill="white"/><path d="M9 19h78M15 14h12M16 28h36M16 40h36M16 52h36"/><g class="preview-change"><circle cx="72" cy="28" r="5" fill="currentColor" opacity=".2"/><circle cx="72" cy="40" r="5" fill="currentColor" opacity=".2"/><circle cx="72" cy="52" r="5" fill="currentColor" opacity=".2"/><path d="m69 28 2 2 4-5m-6 15 2 2 4-5m-6 15 2 2 4-5"/></g>'}
 };
 for(const tile of all('.service-overview .service-tile')){
  const type=Object.keys(samples).find(k=>tile.classList.contains(k)),box=tile.querySelector('.service-icon');if(!type||!box)continue;
  const item=samples[type],b=el('button','service-preview service-icon');b.type='button';b.setAttribute('aria-label',item.label);b.setAttribute('aria-pressed','false');
  b.innerHTML='<svg viewBox="0 0 96 70" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+item.art+'</svg>';
  box.replaceWith(b);tile.classList.add('has-preview');
  b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
 }
 // The active project is updated from the already-committed carousel caption.
 const current=$('#current-project');
 if(current){
  const dots=el('div','hero-project-indicator');dots.setAttribute('role','img');
  const projects=all('.showcase>a').slice(0,4).map(a=>a.querySelector('h3')?.textContent.trim());
  if(projects.length){
   projects.forEach(()=>dots.append(el('span','hero-dot')));
   $('.gallery-controls').after(dots);
   const update=()=>{const i=projects.indexOf(current.textContent.trim());[...dots.children].forEach((d,j)=>d.classList.toggle('active',i===j));dots.setAttribute('aria-label','Проект '+(i+1)+' от '+projects.length)};
   update();new MutationObserver(update).observe(current,{childList:true,characterData:true,subtree:true});
  }
 }
 // Route-specific mini diagrams, not stock images; existing content and headings stay intact.
 const diagrams={
  price:'<rect x="7" y="13" width="22" height="44" rx="4" fill="#edf5ff" stroke="#174d94"/><rect x="37" y="7" width="22" height="50" rx="4" fill="#f2edff" stroke="#5940ad"/><rect x="67" y="13" width="22" height="44" rx="4" fill="#eaf6ef" stroke="#226342"/><path d="M13 25h10m-10 8h10m20-14h10m-10 8h10m20-2h10m-10 8h10"/>',
  config:'<rect x="9" y="6" width="78" height="56" rx="7"/><path d="M19 19h30m-30 14h30m-30 14h30"/><rect x="60" y="14" width="16" height="9" rx="4.5"/><rect x="60" y="28" width="16" height="9" rx="4.5" fill="#ddec9d"/><rect x="60" y="42" width="16" height="9" rx="4.5"/><circle cx="65" cy="18.5" r="2"/><circle cx="71" cy="32.5" r="2"/><circle cx="65" cy="46.5" r="2"/>',
  compare:'<rect x="8" y="8" width="80" height="54" rx="6"/><path d="M8 23h80M35 8v54M61 8v54M15 16h13m14 0h12m14 0h12M15 33h12m-12 12h12m16-13 3 3 6-7m-9 16 3 3 6-7m17-8 3 3 6-7m-9 16h10"/>',
  browser:'<rect x="7" y="8" width="82" height="54" rx="5"/><path d="M7 20h82M14 14h2m4 0h2m4 0h2"/><rect x="14" y="27" width="31" height="26" rx="3" fill="#ddec9d"/><path d="M53 29h27m-27 8h22m-22 8h25m-25 8h15"/>',
  catalog:'<rect x="7" y="8" width="82" height="54" rx="5"/><path d="M7 20h82M14 14h18"/><g fill="#e8eee7"><rect x="14" y="27" width="19" height="19" rx="3"/><rect x="39" y="27" width="19" height="19" rx="3"/><rect x="64" y="27" width="18" height="19" rx="3"/></g><path d="M14 53h18m7 0h18m7 0h18"/>',
  support:'<rect x="9" y="8" width="78" height="54" rx="6"/><path d="M9 20h78M16 14h16M16 29h35M16 40h35M16 51h35m12-22 4 4 7-8m-11 15 4 4 7-8m-11 15 4 4 7-8"/>',
  design:'<rect x="9" y="9" width="53" height="43" rx="5"/><rect x="34" y="20" width="53" height="43" rx="5" fill="#f8f9f5"/><path d="M34 31h53M43 40h14m-14 8h35m-35 7h23"/><circle cx="76" cy="41" r="5" fill="#ddec9d"/>',
  mail:'<rect x="8" y="15" width="80" height="43" rx="6"/><path d="m9 19 39 25 39-25M10 55l27-19m49 19L59 36"/>',
  document:'<path d="M28 5h31l13 13v46H28zM59 5v15h13M36 28h28M36 38h28M36 48h20"/><path d="m52 57 4 4 9-9"/>',
  lock:'<rect x="24" y="26" width="48" height="35" rx="6"/><path d="M34 26V17a14 14 0 0 1 28 0v9m-14 15v8"/><circle cx="48" cy="38" r="3" fill="#ddec9d"/>',
  help:'<circle cx="48" cy="34" r="27"/><path d="M39 25c0-10 21-10 21 1 0 8-12 9-12 17m0 8v1"/>',
  logo:'<rect x="12" y="7" width="72" height="56" rx="6"/><path d="M26 50 42 21l17 29m-26-12h19M64 22h7m-7 8h7"/><circle cx="73" cy="50" r="6" fill="#ddec9d"/>',
  portfolio:'<rect x="8" y="11" width="57" height="42" rx="4"/><rect x="33" y="19" width="55" height="43" rx="4" fill="#f8f9f5"/><path d="m40 52 13-16 11 10 8-9 9 15z"/><circle cx="76" cy="30" r="4" fill="#ddec9d"/>'
 };
 const route=document.body.dataset.section||'';
 const intro=$('main .intro>.wrap');
 if(intro){
  const kind=route==='ceni'?'price':route==='sravnenie'?'compare':route==='konfigurator'||route==='pomoshnik'?'config':route==='poddrazhka'?'support':route.includes('katalog')||route.includes('magazini')?'catalog':route.includes('redizayn')||route==='demo-zayavka'?'design':route.includes('/logo')?'logo':route==='kontakti'||route==='zapitvane'?'mail':route==='poveritelnost'?'lock':route==='faq'?'help':route.startsWith('portfolio')?'portfolio':route.startsWith('polezno')||route==='usloviya'||route==='status'||route==='polucheno'?'document':'browser';
  const content=el('div','intro-copy');while(intro.firstChild)content.append(intro.firstChild);
  const art=el('div','intro-art');art.setAttribute('aria-hidden','true');art.innerHTML='<svg viewBox="0 0 96 70" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+diagrams[kind]+'</svg>';
  intro.append(content,art);intro.classList.add('intro-composed');
 }
 // Reuse the portfolio's real, optimized screenshots for the next project.
 if(/^portfolio\/[^/]+$/.test(route)){
  const next=all('.endline a.textlink').find(a=>a.textContent.trim().startsWith('Следващ проект'));
  if(next){
   const slug=new URL(next.href).pathname.split('/').filter(Boolean).at(-1);
   if(['terasata','uredi','za-usmivka','den-i-nosht'].includes(slug)){
    next.classList.add('next-project');const text=el('span','next-project-name');text.textContent=next.textContent;next.replaceChildren(text);
    const img=el('img','next-project-image');img.src='../../assets/optimized/'+slug+'-wide-640.webp';img.alt='';img.loading='lazy';img.decoding='async';img.width=640;img.height=424;next.append(img);
   }
  }
 }
 // One short entrance, only on selected offscreen blocks, with no layout animation.
 if(!reduce.matches&&'IntersectionObserver'in window){
  const targets=all('main .sectionhead,main .service-tile,main .service-row,main .home-advantages .advantage-copy,main .vision-example,main .home-board,main .case-shots .enlarge,main .project-cta').filter(e=>e.getBoundingClientRect().top>innerHeight+18);
  const reveal=e=>{observer.unobserve(e);e.dataset.polishReveal='playing';setTimeout(()=>{if(e.dataset.polishReveal==='playing')e.dataset.polishReveal='done'},850)};
  const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting&&e.target.dataset.polishReveal==='waiting')reveal(e.target)})},{threshold:0});
  targets.forEach(e=>{e.dataset.polishReveal='waiting';e.addEventListener('animationend',a=>{if(a.target===e&&a.animationName==='studio-reveal')e.dataset.polishReveal='done'});e.addEventListener('focusin',()=>{observer.unobserve(e);e.dataset.polishReveal='done'});observer.observe(e)});
  const finish=()=>{observer.disconnect();targets.forEach(e=>e.dataset.polishReveal='done')};
  reduce.addEventListener('change',()=>{if(reduce.matches)finish()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
 }
})();
