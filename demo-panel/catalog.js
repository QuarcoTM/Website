(()=>{
 const $=id=>document.getElementById(id);
 const initial=[
  ['Уютна вечер','29.90','Керамична чаша, ароматна свещ и меко плетено одеяло в подаръчна кутия.','../assets/portfolio/gift-cover.webp','center / cover'],
  ['Коледна изненада','34.90','Празнична кутия с шоколадови бонбони и коледна украса.','../assets/optimized/za-usmivka-wide-640.webp','81% 50% / 280% auto'],
  ['Първо мече','42.00','Плюшено мече и бебешко одеяло за новородено.','../assets/optimized/za-usmivka-detail-640.webp','68.3% 98% / 510% auto']
 ].map(([name,price,desc,url,pos],cat)=>({cat,name,price,desc,url,pos,visible:true}));
 const title=$('item-title'),price=$('amount'),desc=$('desc'),visible=$('visible'),photo=$('photo'),message=$('demo-state'),form=$('product-edit');
 const currency=n=>Number(n).toLocaleString('bg-BG',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
 let rows=initial.slice(),index,draft,dirty=false,version=0;
 const paint=(el,row)=>{el.style.background=row.url?'url("'+row.url+'") '+row.pos+' no-repeat':'#e5eae7'};
 function preview(){
  $('sample-name').textContent=title.value.trim()||'Нов продукт';
  $('sample-price').textContent=price.value&&price.validity.valid?currency(price.value):'';
  $('copy').textContent=desc.value;
  $('off').hidden=visible.checked;$('card').hidden=!visible.checked;
  paint($('thumb'),draft);paint($('cover'),draft);
  $('cover').setAttribute('aria-label',draft.url?$('sample-name').textContent:'Без снимка');
  $('pick').textContent=draft.url?'Смени снимката':'Добави снимка';
 }
 function list(){
  $('products').replaceChildren(...rows.map((row,i)=>{
   const b=document.createElement('button'),pic=document.createElement('span'),txt=document.createElement('span'),sub=document.createElement('small');
   pic.className='pic';paint(pic,row);txt.textContent=row.name;
   sub.textContent=currency(row.price)+(row.visible?'':' · Скрит');txt.append(sub);
   b.append(pic,txt);b.setAttribute('aria-pressed',String(i===index));
   b.onclick=()=>{if(i!==index&&canLeave()){load(i);focusEditor()}};
   return b;
  }));
 }
 function focusEditor(){
  title.focus({preventScroll:true});
  if(matchMedia('(max-width:980px)').matches)form.scrollIntoView({block:'center'});
 }
 function canLeave(){return !dirty||confirm('Да отхвърля ли незапазените промени?')}
 function release(row){if(row?.url.startsWith('blob:'))URL.revokeObjectURL(row.url)}
 function discard(){if(draft?.url!==rows?.[index]?.url)release(draft)}
 function load(i){
  discard();version++;index=i;dirty=false;message.textContent='';photo.value='';
  draft={...rows[i]};if(i===rows.length)draft={name:'',price:'',desc:'',visible:true,url:'',pos:'center / cover'};
  $('editing').textContent=i===rows.length?'Нов продукт':'Редакция на продукт';
  $('category').value=draft.cat??0;title.value=draft.name;price.value=draft.price;desc.value=draft.desc;visible.checked=draft.visible;
  form.querySelector('.save').disabled=false;list();preview();
 }
 function reset(){rows?.forEach(release);rows=initial.slice();load(0)}
 form.oninput=e=>{if(e.target!==photo){dirty=true;message.textContent='';preview()}};
 $('pick').onclick=()=>photo.click();
 photo.onchange=async()=>{
  const file=photo.files[0];if(!file)return;
  photo.value='';const token=++version;
  const save=form.querySelector('.save');save.disabled=false;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5000000){message.textContent='Изберете JPG, PNG или WebP до 5 MB.';return}
  const img=new Image();img.src=URL.createObjectURL(file);save.disabled=true;
  try{
   await img.decode();if(token!==version){URL.revokeObjectURL(img.src);return}
   discard();draft.url=img.src;draft.pos='center / cover';dirty=true;message.textContent='';preview();
  }catch{URL.revokeObjectURL(img.src);if(token===version)message.textContent='Снимката не се отваря.'}
  finally{if(token===version)save.disabled=false}
 };
 form.onsubmit=e=>{
  e.preventDefault();if(form.querySelector('.save').disabled)return;
  if(rows[index]?.url!==draft.url)release(rows[index]);
  rows[index]={...draft,cat:Number($("category").value),name:title.value.trim(),price:Number(price.value).toFixed(2),desc:desc.value.trim(),visible:visible.checked};
  load(index);message.textContent=visible.checked?'Запазено в демото.':'Продуктът е скрит в демото.';
  window.SLMotion?.saved(form.querySelector('.save'));window.SLMotion?.play(message);
  document.dispatchEvent(new Event('catalog-saved'));
 };
 $('undo').onclick=()=>load(index===rows.length?0:index);
 $('add').onclick=()=>{if(canLeave()){load(rows.length);focusEditor()}};
 const names=['Общ преглед','Поръчки','Продукти','Категории','Статистика','Банер на сайта'];
 const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M4 7h16l1 14H3z M9 9V6a3 3 0 0 1 6 0v3','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4l9 5','M3 4h7l3 3h8v13H3z','M4 20V10 M10 20V4 M16 20V13 M22 20H2','M3 10v5h5l12 5V4L8 10z M8 10v5 M5 15l2 6h3l-2-6'];
 const states=['Нова','В обработка','Изпратена','Доставена'];
 const cats=['За нея','Празници','За бебе'];
 const node=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
 const button=(txt,fn,cls)=>{const el=node('button',txt,cls);el.type='button';el.onclick=fn;return el};
 const option=(select,text,value)=>select.add(new Option(text,value));
 const fmt=n=>n.toLocaleString('bg-BG');
 const day=d=>{const t=new Date(2026,11,15-d);return [t.getDate(),t.getMonth()+1].map(n=>String(n).padStart(2,'0')).join('.')};
 const orders=[],visits=[];
 let seed=37;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let d=0;d<60;d++){
  const n=[14,11,13,7,10,6,8][d]||Math.floor(4+rand()*9);
  visits.push(Math.floor(100+n*16+rand()*120));
  for(let i=0;i<n;i++){
   const k=Math.floor(rand()*3),qty=rand()<.25?2:1;
   orders.push({id:2184-orders.length,d,k,qty,amount:Math.round(initial[k].price*100)*qty,state:Math.min(3,d+Math.floor(i/3))});
  }
 }
 let section=0,metric=0,period=7,page=0;
 const metrics=['Оборот','Поръчки','Посещения','Средна поръчка'];
 const sum=arr=>arr.reduce((s,o)=>s+o.amount,0);
 const calc=(arr,v)=>[sum(arr)/100,arr.length,v,sum(arr)/100/(arr.length||1)];
 const show=(v,i)=>i===0||i===3?currency(v):fmt(v);
 const current=()=>orders.filter(o=>o.d<period);
 const total=start=>calc(orders.filter(o=>o.d>=start&&o.d<start+period),visits.slice(start,start+period).reduce((a,b)=>a+b,0));
 function dashboard(){
  const data=total(0),last=total(period);
  $('kpis').replaceChildren(...metrics.map((label,i)=>{
   const diff=(data[i]/last[i]-1)*100;
   const b=button('',()=>{metric=i;dashboard();$('kpis').children[i].focus({preventScroll:true})});
   b.setAttribute('aria-pressed',String(i===metric));
   b.append(node('span',label),node('b',show(data[i],i)),node('span',(diff>=0?'+':'')+diff.toFixed(1).replace('.',',')+'%',diff<0?'negative':'positive'));
   b.title='Спрямо предходните '+period+' дни';return b;
  }));
  $('graph-name').textContent=metrics[metric]+' по дни';
  const values=Array.from({length:period},(_,i)=>{const d=period-i-1;return calc(orders.filter(o=>o.d===d),visits[d])[metric]});
  const max=Math.ceil(Math.max(...values)/4/10)*40;
  const x=i=>46+476*i/(period-1),y=v=>164-146*v/max;
  const line=values.map((v,i)=>x(i)+','+y(v)).join(' ');
  let svg='<svg viewBox="0 0 540 196" role="img" aria-label="Дневни резултати"><defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="#57b895" stop-opacity=".35"/><stop offset="1" stop-color="#57b895" stop-opacity=".02"/></linearGradient></defs>';
  for(let i=0;i<=4;i++){const val=max*i/4;svg+='<path stroke="#e6ece9" d="M46 '+y(val)+'H522"/><text x="36" y="'+(y(val)+4)+'" text-anchor="end">'+val+'</text>'}
  svg+='<polygon points="46,164 '+line+' 522,164" fill="url(#tint)"/><polyline fill="none" stroke="#127661" stroke-width="3" stroke-linejoin="round" points="'+line+'"/>';
  values.forEach((v,i)=>{
   if(i%Math.ceil(period/7)===0||i===period-1&&period===7)svg+='<text x="'+x(i)+'" y="188" text-anchor="'+(i===period-1?'end':'middle')+'">'+day(period-1-i)+'</text>';
   svg+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+(period===7?4:2.5)+'" fill="white" stroke="#127661" stroke-width="2"/>';
  });
  $('plot').innerHTML=svg+'</svg>';
  const read=i=>$('value').textContent=day(period-1-i)+' · '+show(values[i],metric);
  read(period-1);
  $('plot').onpointermove=e=>{const rect=$('plot').firstChild.getBoundingClientRect();read(Math.max(0,Math.min(period-1,Math.round(((e.clientX-rect.left)*540/rect.width-46)*(period-1)/476))))};
  $('plot').onpointerleave=()=>read(period-1);
  $('plot').setAttribute('aria-label',values.map((v,i)=>day(period-1-i)+' '+show(v,metric)).join(', '));
  const arr=current(),colors=['#197963','#ebaa55','#8695c9'];
  const parts=initial.map((r,i)=>sum(arr.filter(o=>o.k===i))/sum(arr)*100);
  const ring=node('div',null,'ring');ring.style.background='conic-gradient('+colors[0]+' 0 '+parts[0]+'%, '+colors[1]+' 0 '+(100-parts[2])+'%, '+colors[2]+' 0)';
  ring.append(node('span','Оборот'));
  $('breakdown').replaceChildren(ring);
  initial.forEach((r,i)=>{
   const row=node('div',null,'legend'),dot=node('i');dot.style.background=colors[i];
   row.append(dot,node('span',cats[i]),node('b',parts[i].toFixed(1).replace('.',',')+'%'));$('breakdown').append(row);
   const group=arr.filter(o=>o.k===i);
   const entry=node('div',null,'between');entry.append(node('span',r.name+' · '+group.reduce((a,o)=>a+o.qty,0)+' бр.'),node('b',currency(sum(group)/100)));
   if(!i)$('ranking').replaceChildren();$('ranking').append(entry);
  });
  $('ranking').append(node('small','Процентите в таблото сравняват избрания период с предходния със същата дължина. Данните са исторически и не се променят при редакция на продукт.'));
 }
 function dialog(title,...elements){
  $('modal-name').textContent=title;$('inside').replaceChildren(...elements);$('modal').showModal();
 }
 $('dismiss').onclick=()=>$('modal').close();
 states.forEach((s,i)=>option($('filter'),s,i));
 function orderDetails(o){
  const item=initial[o.k],select=node('select');
  states.forEach((s,i)=>option(select,s,i));select.value=o.state;select.id='status-choice';
  const label=node('label','Статус на поръчката');label.htmlFor=select.id;
  dialog('Поръчка №'+o.id,node('div',day(o.d)+'.2026 · '+item.name+' × '+o.qty+' · '+currency(o.amount/100)),label,select,button('Запази статуса',()=>{o.state=+select.value;$('modal').close();sales()},'save'));
 }
 function sales(){
  const all=section===1,arr=current().filter(o=>!all||!$('filter').value||o.state===+$('filter').value);
  $('order-title').textContent=all?'Всички поръчки':'Последни поръчки';
  $('filter').hidden=!all;$('all-orders').hidden=all;$('paging').hidden=!all||arr.length<=10;
  page=Math.min(page,Math.max(0,Math.ceil(arr.length/10)-1));
  $('page-no').textContent=(page+1)+' / '+Math.ceil(arr.length/10);
  $('prev').disabled=!page;$('next').disabled=(page+1)*10>=arr.length;
  const header=node('div',null,'order headings');
  for(const t of ['Номер','Продукт','Дата','Статус','Сума'])header.append(node('span',t));
  $('orders').replaceChildren(header);
  if(!arr.length)$('orders').append(node('div','Няма поръчки с този статус.'));
  arr.slice(page*10,page*10+(all?10:4)).forEach(o=>{
   const b=button('',()=>orderDetails(o),'order'),item=initial[o.k],name=node('span',item.name),pic=node('i',null,'pic');paint(pic,item);name.prepend(pic);
   b.append(node('b','№'+o.id),name,node('span',day(o.d)+'.2026'),node('span',states[o.state],'state s'+o.state),node('b',currency(o.amount/100)));$('orders').append(b);
  });
 }
 $('prev').onclick=()=>{page--;sales()};$('next').onclick=()=>{page++;sales()};
 $('filter').onchange=()=>{page=0;sales()};
 $('period').onchange=()=>{period=+$('period').value;page=0;dashboard();sales()};
 function categories(){
  const selected=$('category').value;
  $('category').replaceChildren();
  $('cats').replaceChildren(...cats.map((c,i)=>{
   option($('category'),c,i);
   const row=node('form',null,'line'),field=node('input');field.value=c;field.maxLength=32;field.required=true;field.setAttribute('aria-label','Име на категория '+c);
   row.append(field,node('span',rows.filter(r=>r.cat===i).length+' бр.'),node('button','Запази'));
   row.onsubmit=e=>{e.preventDefault();saveCat(field.value,i)};return row;
  }));
  $('category').value=selected||'0';
 }
 function saveCat(value,i){
  const c=value.trim();
  if(!c||cats.some((s,j)=>i!==j&&s.toLowerCase()===c.toLowerCase())){$('cat-status').textContent='Въведете уникално име.';return}
  cats[i]=c;$('category-name').value='';categories();$('cat-status').textContent='Категорията е запазена.';window.SLMotion?.play($('cat-status'));
 }
 $('new-cat').onsubmit=e=>{e.preventDefault();saveCat($('category-name').value,cats.length)};
 let ad={text:'Безплатна доставка за поръчки над 60 €',motion:'still',speed:'12'};
 const settings=()=>({text:$('ad-text').value.trim(),motion:$('motion').value,speed:$('speed').value});
 function shop(config){
  const shop=node('div',null,'store');
  if(config.motion!=='none'){
   const bar=node('div',null,'announcement'),text=node('span',config.text);bar.append(text);
   if(config.motion==='moving'){
    text.className='moving';text.style.animationDuration=config.speed+'s';
    const pause=button('Пауза',()=>{const paused=text.style.animationPlayState==='paused';text.style.animationPlayState=paused?'running':'paused';pause.textContent=paused?'Пауза':'Пусни'},'pause');
    bar.append(pause);
   }
   shop.append(bar);
  }
  shop.append(node('div','Магазин за подаръци','shop-name'));
  const filters=node('div',null,'filters'),grid=node('div',null,'store-grid');
  function filter(k){
   grid.replaceChildren();
   [...filters.children].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)));
   rows.filter(r=>r.visible&&(k===-1||r.cat===k)).forEach(r=>{
    const article=node('div'),image=node('div',null,'pic');paint(image,r);
    article.append(image,node('b',r.name),node('small',r.desc),node('b',currency(r.price)));grid.append(article);
   });
   if(!grid.children.length)grid.append(node('span','Няма видими продукти.'));
  }
  ['Всички',...cats].forEach((c,i)=>{const b=button(c,()=>filter(i-1));b.dataset.k=i-1;filters.append(b)});
  shop.append(filters,grid);filter(-1);return shop;
 }
 function previewAd(){
  $('ad-status').textContent='';$('ad-text').required=$('motion').value!=='none';$('speed-row').hidden=$('motion').value!=='moving';$('live').replaceChildren(shop(settings()));
 }
 function loadAd(){$('ad-text').value=ad.text;$('motion').value=ad.motion;$('speed').value=ad.speed;previewAd()}
 $('banner-form').oninput=previewAd;$('cancel-ad').onclick=loadAd;
 $('banner-form').onsubmit=e=>{e.preventDefault();if(!settings().text&&settings().motion!=='none'){$('ad-status').textContent='Въведете текст.';return}ad=settings();$('ad-status').textContent='Банерът е запазен.';window.SLMotion?.saved($('banner-form').querySelector('.save'));window.SLMotion?.play($('ad-status'))};
 function go(i){
  const changed=section!==i;section=i;page=0;$('page-title').textContent=names[i];
  [...$('sections-list').children].forEach((b,j)=>b.setAttribute('aria-current',i===j?'page':'false'));
  $('period').hidden=![0,1,4].includes(i);
  for(const [id,show] of Object.entries({'summary-lab':[0,4],sales:[0,1],catalog:[2],categories:[3],stats:[4],'banner-settings':[5]}))$(id).hidden=!show.includes(i);
  if(i===3)categories();if(i===5)previewAd();if(i===0||i===4)dashboard();if(i<2)sales();
  if(changed)window.SLMotion?.play($('page-title').closest('.lab-main')||$('page-title').parentElement.parentElement);
 }
 function navigate(i){
  if(i===section)return;
  history.pushState(null,'','#'+['overview','orders','products','categories','stats','banner'][i]);
  go(i);$('page-title').focus({preventScroll:true});$('catalog-lab').scrollIntoView({block:'start'});
 }
 const fromHash=()=>go(Math.max(0,['overview','orders','products','categories','stats','banner'].indexOf(location.hash.slice(1))));
 window.addEventListener('hashchange',fromHash);
 names.forEach((name,i)=>{
  const b=button('',()=>navigate(i));b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>';b.append(name);$('sections-list').append(b);
 });
 $('all-orders').onclick=()=>{$('filter').value='';navigate(1)};
 $('restore').onclick=()=>{if(confirm('Да възстановя ли всички примерни данни?'))location.reload()};
 categories();reset();loadAd();fromHash();
})();
