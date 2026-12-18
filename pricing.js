'use strict';
window.SL=(()=>{
 const r={start:99,business:199,catalog:299,tech:9.9,extended:19.9,lang:15,booking:25,blog:15,logo:10,google:10,analytics:10,calculator:15,admin:10,page:5};
 const styles={clean:'Изчистен',classic:'Класически',bold:'Ярък и контрастен'};
 const goals={calls:'Обаждания',contact:'Запитвания',booking:'Записване на часове',products:'Представяне на продукти',orders:'Онлайн магазин'};
 const labels={start:'Старт',business:'Бизнес',catalog:'Каталог',tech:'Техническа поддръжка',extended:'Разширена поддръжка',lang:'Допълнителен език',booking:'Записване на часове',blog:'Блог или новини',logo:'Изработка на лого',google:'Настройка на Google Business',analytics:'Статистика за посещенията',calculator:'Интерактивен калкулатор',admin:'Административен панел',page:'Допълнителна страница'};
 const month=s=>s==='19.9'?r.extended:s==='9.9'?r.tech:0;
 const api='https://ufppcglkodrrgsiwcekh.supabase.co/functions/v1/sitelab-portal';
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 const read=f=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
 async function call(action,data={}){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),30000);
  try{const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),signal:ctrl.signal,credentials:'omit'});
   if(!res.ok)throw Error(String(res.status));return await res.json()
  }finally{clearTimeout(timer)}
 }
 const demos={lang:'Езиково меню за втори език. Преводите се уточняват отделно.',booking:'Клиентът избира свободен ден и час за услуга.',blog:'Подреждате новини или полезни статии по дата.',logo:'Знак за сайта и профилите на бизнеса.',business:'Профил с работно време и местоположение в Google.',analytics:'Преглед на посещенията и най-търсените страници.',calculator:'Посетителят изчислява ориентировъчна цена по количество.',admin:'Редактирате снимки, текстове и цени през панел.',page:'Например самостоятелна страница за екипа.'};
 const sample={lang:'Начало · Услуги · БГ / EN',booking:'Сряда, 10 юни · 10:00 · 11:30',blog:'Новини / Откриваме втори обект',logo:'◆  Студио',business:'Студио · Отворено до 18:00 · Маршрут',analytics:'Днес · 25 посещения · 4 запитвания',calculator:'3 броя × 10 € = 30 €',admin:'Услуги / Редактирай / Запази',page:'Начало / Екип / Контакт'};
 const logo=()=>{try{const s=sessionStorage.getItem('sitelab:brand');return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:''}catch{return ''}};
 function install(form,p){
  const palette=$('preferred-color');
  palette.value=(p.get('palette')||'').slice(0,80);
  if(palette.value||logo())$('preferences').open=true;
  $('remove-logo').hidden=!logo();
  if(logo())$('brand-info').textContent='Логото ще се приложи към запитването.';
  $('ownlogo').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{if(f.size>1500000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error();
    sessionStorage.setItem('sitelab:brand',await read(f));$('remove-logo').hidden=false;$('brand-info').textContent='Логото ще се приложи към запитването.';form.dispatchEvent(new Event('input'))
   }catch{$('brand-info').textContent='Изберете PNG, JPG или WebP до 1,5 MB.';e.target.value=''}
  };
  $('remove-logo').onclick=()=>{sessionStorage.removeItem('sitelab:brand');$('remove-logo').hidden=true;$('ownlogo').value='';$('brand-info').textContent='';form.dispatchEvent(new Event('input'))};
  for(const input of form.querySelectorAll('[name=extra]')){
   const k=input.value;
   if(input.closest('label').nextElementSibling?.classList.contains('feature-hint'))continue;
   input.closest('label').insertAdjacentHTML('afterend','<details class="feature-hint"><summary>Как работи?</summary><p>'+demos[k]+'</p><div>'+sample[k]+'</div></details>');
  }
 }
 function annual(node,p,build,support,ids,base,qty){
  const recurring=month(support)*12;
  const [a,b]={start:[3,5],business:[7,10],catalog:[10,15]}[base];
  const delay=ids.reduce((n,x)=>n+(x==='page'?Math.ceil(qty/3):['booking','calculator','lang','blog','logo'].includes(x)?1:0),0);
  const palette=(p.get('palette')||'').trim().slice(0,80);
  let el=$('year-estimate');if(!el){el=document.createElement('div');el.id='year-estimate';if($('cfg-request'))$('cfg-request').before(el);else node.append(el)}
  el.replaceChildren();
  if(recurring){
   const sum=document.createElement('b');
   sum.textContent='Изработка и 12 месеца поддръжка: '+money(build+recurring);
   el.append('Поддръжка за 12 месеца: '+money(recurring),document.createElement('br'),sum,document.createElement('br'));
  }
  el.append('Срок: около '+a+'–'+(b+delay)+' работни дни след получаване на материалите.');
  for(const [key,labels,title] of [['goal',goals,'Цел'],['style',styles,'Стил']]){
   const value=p.get(key);
   if(Object.hasOwn(labels,value))el.append(document.createElement('br'),title+': '+labels[value]);
  }
  if(palette)el.append(document.createElement('br'),'Предпочитани цветове: '+palette);
 }
 return {r,styles,goals,labels,extras:Object.keys(r).slice(5),month,api,call,read,logo,token,install,annual};
})();
