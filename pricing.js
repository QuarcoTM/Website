'use strict';
window.SL=(()=>{
 const r={start:99,business:199,catalog:299,tech:9.9,extended:19.9,lang:15,booking:25,blog:15,logo:10,google:10,analytics:10,calculator:15,admin:10,page:5};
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
 const styles={minimal:'Минималистичен',elegant:'Елегантен',modern:'Модерен',corporate:'Корпоративен'};
 const colors={teal:['Петрол','#14494a','#e6f2eb'],wine:['Бордо','#642e47','#f7edef'],ocean:['Морско синьо','#184379','#eaf0fb'],earth:['Теракота','#843d25','#f7eee2']};
 const options=obj=>Object.entries(obj).map(([v,n])=>'<option value="'+v+'">'+(Array.isArray(n)?n[0]:n)+'</option>').join('');
 const cost=(p,k)=>p.has(k)?Math.max(0,Math.min(10000,+p.get(k)||0)):k==='domain'?30:74;
 const demos={lang:'Езиково меню за втори език. Преводите се уточняват отделно.',booking:'Клиентът избира свободен ден и час за услуга.',blog:'Подреждате новини или полезни статии по дата.',logo:'Знак за сайта и профилите на бизнеса.',business:'Профил с работно време и местоположение в Google.',analytics:'Преглед на посещенията и най-търсените страници.',calculator:'Посетителят изчислява ориентировъчна цена по количество.',admin:'Редактирате снимки, текстове и цени през панел.',page:'Например самостоятелна страница за екипа.'};
 const sample={lang:'Начало · Услуги · БГ / EN',booking:'Сряда, 10 юни · 10:00 · 11:30',blog:'Новини / Откриваме втори обект',logo:'◆  Студио',business:'Студио · Отворено до 18:00 · Маршрут',analytics:'Днес · 25 посещения · 4 запитвания',calculator:'3 броя × 10 € = 30 €',admin:'Услуги / Редактирай / Запази',page:'Начало / Екип / Контакт'};
 const logo=()=>{try{const s=sessionStorage.getItem('sitelab:brand');return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:''}catch{return ''}};
 function install(form,p){
  const select=(k,obj)=>'<label>'+(k==='style'?'Стил':'Палитра')+'<select id="opt-'+k+'">'+options(obj)+'</select></label>';
  form.querySelector('fieldset').after(Object.assign(document.createElement('section'),{className:'designer',innerHTML:
   '<h2>Примерна визия</h2><div class="duo">'+select('style',styles)+select('color',colors)+'</div><label>Вашето лого <input id="ownlogo" type="file" accept="image/png,image/webp,image/jpeg"></label><button type="button" class="quiet" id="remove-logo">Премахни логото</button><small id="brand-info" role="status"></small><div id="mock"></div><p id="choice" role="status"></p>'}));
  for(const k of ['style','color'])if(p.has(k)&&Object.hasOwn(k==='style'?styles:colors,p.get(k)))$('opt-'+k).value=p.get(k);
  form.insertAdjacentHTML('beforeend','<fieldset><legend>Външни разходи на година</legend><div class="duo">'+['domain','hosting'].map(k=>'<label>'+(k==='domain'?'Домейн':'Хостинг')+' (€)<input type="number" step=".01" min="0" max="10000" id="opt-'+k+'" value="'+cost(p,k)+'"></label>').join('')+'</div><small>Примерни суми. Въведете 0 за вече платена услуга.</small></fieldset>');
  $('ownlogo').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{if(f.size>1500000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error();
    sessionStorage.setItem('sitelab:brand',await read(f));$('brand-info').textContent='Логото ще се приложи към запитването.';form.dispatchEvent(new Event('input'))
   }catch{$('brand-info').textContent='Изберете PNG, JPG или WebP до 1,5 MB.';e.target.value=''}
  };
  $('remove-logo').onclick=()=>{sessionStorage.removeItem('sitelab:brand');$('ownlogo').value='';$('brand-info').textContent='';form.dispatchEvent(new Event('input'))};
  for(const input of form.querySelectorAll('[name=extra]')){
   const k=input.value;
   input.closest('label').insertAdjacentHTML('afterend','<details class="feature-hint"><summary>Как работи?</summary><p>'+demos[k]+'</p><div>'+sample[k]+'</div></details>');
  }
  form.addEventListener('change',e=>{
   if(e.target.name==='base'&&e.target.value==='start'&&$('cfg-pages').checked)$('brand-info').textContent='Старт е едностраничен. Допълнителните страници са премахнати.';
  },true);
 }
 function annual(node,p,build,support,ids,base,qty){
  const external=cost(p,'domain')+cost(p,'hosting'),recurring=month(support)*12+external;
  const [a,b]={start:[3,5],business:[7,10],catalog:[10,15]}[base];
  const delay=ids.reduce((n,x)=>n+(x==='page'?Math.ceil(qty/3):['booking','calculator','lang','blog','logo'].includes(x)?1:0),0);
  const style=Object.hasOwn(styles,p.get('style'))?p.get('style'):'minimal',color=Object.hasOwn(colors,p.get('color'))?p.get('color'):'teal';
  let el=$('year-estimate');if(!el){el=document.createElement('div');el.id='year-estimate';if($('cfg-request'))$('cfg-request').before(el);else node.append(el)}
  el.innerHTML='<b>Първа година · '+money(build+recurring)+'</b><br>Следваща година · '+money(recurring)+'<br>Поддръжка за 12 месеца · '+money(month(support)*12)+'<br>Домейн · '+money(cost(p,'domain'))+' / Хостинг · '+money(cost(p,'hosting'))+'<br>Около '+a+'–'+(b+delay)+' работни дни след получаване на материалите.<br>'+styles[style]+' · '+colors[color][0];
  if(!$('mock'))return;
  const mock=$('mock'),has=k=>ids.includes(k),brand=logo();
  $('remove-logo').hidden=!brand;
  mock.className=style;mock.style.setProperty('--tone',colors[color][1]);mock.style.setProperty('--paper',colors[color][2]);
  mock.innerHTML='<div class="mocknav">'+(brand?'<img alt="Лого" src="'+brand+'">':'<b>'+(has('logo')?'◆ ':'')+'Студио</b>')+'<span>'+(base==='catalog'?'Продукти':'Услуги')+(base!=='start'?' · За нас':'')+(has('page')?' · Екип'+(qty>1?' +'+(qty-1):''):'')+(has('blog')?' · Блог':'')+' · Контакт'+(has('lang')?' · БГ / EN':'')+'</span></div><div class="mockhero"><b>'+(base==='catalog'?'Нашата колекция':has('booking')?'Изберете удобен час':'Нашите услуги')+'</b><span>'+(has('booking')?'Понеделник · 10:00 · 11:30':'Свържете се с нас')+'</span></div>'+
  (base==='catalog'?'<div>Категория ▾　Цена ▾　Търсене</div><div class="duo"><b>Модел 1 · 35 €</b><b>Модел 2 · 49 €</b></div>':'')+
  ['blog','calculator','business','analytics'].filter(has).map(k=>'<div>'+sample[k]+'</div>').join('')+
  (base!=='start'||has('admin')?'<a class="textlink" href="../demo-panel/" target="_blank" rel="noopener">Пробвайте управлението</a>':'');
  const cheap=build-r[base]+r.start+(has('admin')||base==='business'?r.admin:0);
  $('choice').textContent=base==='business'&&!has('page')&&cheap<build?'Ако ви стига една страница без контактна форма, Старт с панел и избраните добавки е '+money(cheap)+'.':base==='catalog'?'Каталогът включва филтри и панел. За плащане и доставка е нужна отделна оферта.':base==='start'?'Най-ниската базова цена за една страница. За отделни страници изберете Бизнес.':'Панелът е включен в цената на Бизнес.';
 }
 return {r,labels,extras:Object.keys(r).slice(5),month,api,call,read,logo,token,install,annual};
})();
