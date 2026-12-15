'use strict';
(()=>{
const by=id=>document.getElementById(id),one=s=>document.querySelector(s),many=s=>[...document.querySelectorAll(s)];
const names={terasata:'Терасата',uredi:'Уреди за дома','za-usmivka':'За усмивка','den-i-nosht':'Ден и Нощ'};
const sectorNames={restoranti:'Ресторанти',saloni:'Салони за красота',avtoservizi:'Автосервизи',stroitelstvo:'Строителни фирми',magazini:'Магазини','mestni-uslugi':'Местни услуги'};
const q=new URLSearchParams(location.search),section=document.body.dataset.section;
const root=new URL('./',document.currentScript.src),link=path=>new URL(path,root).href;
const get=(key,local=false)=>{try{return (local?localStorage:sessionStorage).getItem('sitelab:'+key)}catch{return null}};
const save=(key,value,local=false)=>{try{const store=local?localStorage:sessionStorage;value==null?store.removeItem('sitelab:'+key):store.setItem('sitelab:'+key,value)}catch{}};
const api='https://ufppcglkodrrgsiwcekh.supabase.co/functions/v1/sitelab-intake';
const page=({home:'home',uslugi:'services',portfolio:'cases',ceni:'prices',konfigurator:'config',kontakti:'contact',branshove:'sector',pomoshnik:'guide',polezno:'article','demo-zayavka':'demo','demo-panel':'demo'})[section.split('/')[0]]||'other';
const enabled=()=>get('stats',true)==='yes';
function attribution(){
 if(!enabled())return {source:null,variant:null,page};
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
 if(enabled())fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,...attribution()}),keepalive:true,credentials:'omit'}).catch(()=>{});
}
window.siteLab={get,save,api,attribution,count,names,sectorNames};
function refresh(){
 if(by('preference'))by('preference').textContent=enabled()?'Статистиката е разрешена.':'Статистиката е изключена.';
 if(one('[data-main-action]'))one('[data-main-action]').textContent=attribution().variant==='B'?'Конфигурирай сайт':'Изчисли цена';
}
function preference(v){
 save('stats',v,true);if(v==='no'){save('source',null);save('variant',null)}
 one('.consent')?.remove();refresh();count('view');
}
if(!get('stats',true)&&page==='home'){
 const box=document.createElement('aside');box.className='consent';box.setAttribute('aria-label','Статистика по избор');
 box.innerHTML='<span>Разрешавате ли статистика за посещенията? <a class="textlink" href="poveritelnost/">Подробности</a></span><button data-stats="no">Отказвам</button><button data-stats="yes">Разрешавам</button>';
 one('.assurances').after(box);
}
many('[data-stats]').forEach(b=>b.onclick=()=>preference(b.dataset.stats));
refresh();count('view');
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
 dlg.innerHTML='<div><button aria-label="Предишна снимка">‹</button><span aria-live="polite"></span><button aria-label="Следваща снимка">›</button><button aria-label="Затвори">×</button></div><img alt="">';
 let i=0;
 function show(n){
  i=(n+shots.length)%shots.length;const img=shots[i].querySelector('img');
  dlg.querySelector('img').src=img.src;dlg.querySelector('img').alt=img.alt;dlg.querySelector('span').textContent=img.alt;
  if(!dlg.open){document.body.append(dlg);dlg.showModal()}
 }
 shots.forEach((s,j)=>s.onclick=()=>show(j));const [prev,next,close]=dlg.querySelectorAll('button');
 prev.onclick=()=>show(i-1);next.onclick=()=>show(i+1);close.onclick=()=>dlg.close();
 dlg.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')prev.click()};
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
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
  rec.querySelector('a').href=link((goal==='shop'?'kontakti/':'konfigurator/')+'?'+params);
  rec.querySelector('a').onclick=()=>count('recommend');
 }
 by('sector').onchange=()=>{
  const s=by('sector').value;
  by('goal').value=s==='magazini'?'products':!s||['saloni','avtoservizi','restoranti','mestni-uslugi'].includes(s)?'basic':'many';
  one('[value=lang]').checked=s==='restoranti';one('[value=booking]').checked=['saloni','avtoservizi'].includes(s);
 };
 window.addEventListener('rates',recommend);form.onchange=recommend;form.onsubmit=e=>e.preventDefault();recommend();
}
if(by('editor')){
 const defaults=[['Подаръчен комплект',29.9,'gift-cover.webp'],['Пералня',349,'uredi-cover.png']];
 let rows=[],photo=null;
 const idx=()=>by('item').selectedIndex;
 function load(){
  const [name,price,file,visible,url]=rows[idx()];photo=url;by('photo').value='';by('item-title').value=name;by('amount').value=price;by('visible').checked=visible;by('demo-state').textContent='';
  by('sample-name').textContent=name;by('sample-price').textContent=money(price);by('sample-img').src=url||link('assets/portfolio/'+file);
  one('.demo-view article').hidden=!visible;one('.demo-view p').hidden=visible;
 }
 function reset(){rows.forEach(r=>{if(r[4])URL.revokeObjectURL(r[4])});rows=defaults.map(r=>[...r,true,null]);load()}
 by('editor').onsubmit=e=>{
  e.preventDefault();const file=by('photo').files[0];
  if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5000000)){by('demo-state').textContent='Изберете JPG, PNG или WebP до 5 MB.';return}
  if(file){if(photo)URL.revokeObjectURL(photo);photo=URL.createObjectURL(file)}
  rows[idx()]=[by('item-title').value,Number(by('amount').value),defaults[idx()][2],by('visible').checked,photo];
  load();by('demo-state').textContent='Демонстрацията е обновена.';count('example')
 };
 by('item').onchange=load;by('restore').onclick=reset;reset();
}
if(by('site-config')){
 const form=by('site-config'),bar=one('.mobile-total');
 function update(){
  const total=by('cfg-total'),monthly=by('cfg-month');
  by('quick-price').textContent=total.textContent;by('quick-month').textContent=monthly.textContent+' / месец';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)total.animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:240});
  if(by('cfg-request').hasAttribute('href'))save('config',JSON.stringify({time:Date.now(),query:location.search}),true);
 }
 bar.hidden=false;new IntersectionObserver(([entry])=>bar.hidden=entry.isIntersecting).observe(by('summary'));
 form.addEventListener('input',update);form.addEventListener('change',()=>{update();count('change')});
 window.addEventListener('pageshow',update);update();count('start');
 const discard=document.createElement('button');discard.type='button';discard.className='quiet';discard.textContent='Изчисти конфигурацията';
 discard.onclick=()=>{save('config',null,true);save('brand',null);location.replace(link('konfigurator/?paket=start'))};form.append(discard);
}
if(by('package')){
 const calc=()=>{const a=by('calc-link'),u=new URL(a.href);for(const key of ['domain','hosting'])u.searchParams.set(key,Math.max(0,Math.min(10000,Number(by(key).value)||0)));a.href=u.href};
 ['package','maintenance','domain','hosting'].forEach(id=>['input','change'].forEach(type=>by(id).addEventListener(type,calc)));
 window.addEventListener('rates',calc);window.addEventListener('pageshow',()=>requestAnimationFrame(calc));calc();
}
})();
