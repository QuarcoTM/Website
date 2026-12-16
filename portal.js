'use strict';
(()=>{
const $=id=>document.getElementById(id),admin=document.body.dataset.portal==='admin';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=v=>Number(v||0).toLocaleString('bg-BG',{style:'currency',currency:'EUR'}),today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'});
const date=d=>d?new Date(d).toLocaleDateString('bg-BG',{timeZone:'Europe/Sofia'}):'';
const labels={project:'Проект',task:'Задача',preview:'Визия',approval:'Решение за визия',note:'Коментар',change:'Промяна',ticket:'Заявка за помощ',message:'Съобщение',document:'Файл',order:'Допълнителна услуга',offer:'Оферта',contract:'Договор',invoice:'Фактура',payment:'Плащане',expense:'Разход',time:'Отчетени часове',subscription:'Абонамент',domain:'Домейн',hosting:'Хостинг',stats:'Статистика на сайта',feedback:'Клиентска оценка',work:'Портфолио',service:'Услуга',article:'Статия',review:'Отзив',prices:'Ценоразпис'};
const states={new:'Ново',active:'Активно',design:'Дизайн',build:'Изработка',check:'За преглед',revision:'За корекция',approved:'Одобрено',done:'Завършено',advance:'Аванс',paid:'Платено',due:'За плащане',closed:'Приключено'};
const pipeline={new:'Нови',qualified:'Обработват се',offer:'С оферта',won:'Спечелени',lost:'Загубени'};
const cms=['work','article','service','review','prices'],privateOnly=['time','expense',...cms];
const groups={projects:['Проекти','project','task','preview','approval','note','stats','feedback'],chat:['Чат','message'],requests:['Заявки и промени','ticket','order','change'],docs:['Документи','document','offer','contract','invoice'],finance:['Финанси','payment','expense','time'],plans:['Поддръжка','subscription','domain','hosting'],cms:['Съдържание',...cms]};
const tabs={home:'Обзор',...(admin?{leads:'Запитвания',clients:'Клиенти'}:{}),...Object.fromEntries(Object.entries(groups).filter(([k])=>admin||k!=='cms').map(([k,v])=>[k,v[0]])),calendar:'Календар',...(admin?{stats:'Анализи',log:'История',archive:'Архив'}:{})};
const make=['ticket','document','message','order','note'];
const btn=(a,t,id='',light=false)=>'<button type="button" data-do="'+a+'" data-id="'+h(id)+'" class="'+(light?'light':'')+'">'+h(t)+'</button>';
const options=(o,v)=>Object.entries(o).map(([k,t])=>'<option value="'+h(k)+'" '+(k===v?'selected':'')+'>'+h(t)+'</option>').join('');
const input=(label,k,v='',type='text',attrs='')=>'<label>'+h(label)+'<input name="'+k+'" type="'+type+'" value="'+h(v)+'" '+attrs+'></label>';
const select=(label,k,data,v)=>'<label>'+label+'<select name="'+k+'">'+options(data,v)+'</select></label>';
const area=(label,k,v='',attrs='')=>'<label>'+label+'<textarea name="'+k+'" '+attrs+'>'+h(v)+'</textarea></label>';
const tile=(k,v)=>'<div class="tile">'+h(k)+'<b>'+h(v)+'</b></div>';
const join=(list,render)=>list.length?list.map(render).join(''):'<p class="empty">Няма записи.</p>';
const sum=(list,k,field='amount')=>list.filter(x=>x.kind===k).reduce((s,x)=>s+Number(x[field]||0),0);
const offerOpen=x=>x.kind==='offer'&&!x.archived&&!['closed','done','approved','paid','revision'].includes(x.state);
const isFollowup=x=>x.kind==='note'&&x.meta?.category==='offer-followup';
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const localDate=d=>new Date(d).toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'});
function offerDraft(lead){
 const published=data.rows.find(x=>x.kind==='prices'&&x.published&&!x.archived)?.meta?.rates||{};
 const rates=Object.fromEntries(Object.entries(SL.r).map(([k,v])=>[k,typeof published[k]==='number'&&Number.isFinite(published[k])&&published[k]>0?published[k]:v]));
 const pack=lead.package,known=(lead.service||lead.kind)==='site'&&['start','business','catalog'].includes(pack);
 const lines=[],extras=[...new Set((lead.extras||[]).map(k=>k==='business'?'google':k))];
 let amount=known?rates[pack]:null,complete=known;
 if(known)lines.push('Пакет '+SL.labels[pack]+' — '+eur(rates[pack]));
 else lines.push('Индивидуална оферта — уточнете услугите и цената.');
 for(const k of extras){
  if(!SL.extras.includes(k)||k==='admin'&&pack!=='start'||k==='page'&&!['business','catalog'].includes(pack)){complete=false;continue}
  let qty=1;
  if(k==='page'){
   const m=String(lead.message||'').match(/^Допълнителна страница × ([1-9]\d{0,6}) — /m);
   if(!m){complete=false;lines.push(SL.labels[k]+' — уточнете брой');continue}
   qty=Number(m[1]);
  }
  if(known)amount+=rates[k]*qty;
  lines.push(SL.labels[k]+(qty>1?' × '+qty:'')+' — '+eur(rates[k]*qty));
 }
 if(known&&(!Number.isFinite(amount)||amount>9999999999.99))complete=false;
 if(lead.support==='9.9'||lead.support==='19.9'){
  const k=lead.support==='9.9'?'tech':'extended';
  lines.push(SL.labels[k]+' — '+eur(rates[k])+'/месец (отделно от изработката)');
 }
 const body=known?'Домейн, хостинг и външни такси се заплащат отделно. Плащане: 50% след договор, 50% след одобрение и преди публикуване.':'Уточнете обхват, срок и условия преди изпращане.';
 return {client:lead.name,owner:lead.account,ref:lead.id,title:'Оферта за '+lead.name,items:lines.join('\n'),body,amount:complete?Number(amount.toFixed(2)):null,category:known?'site-quote':'',autoQuote:true};
}
const received=rows=>sum(rows.filter(x=>['advance','paid'].includes(x.state)),'payment');
let showInactive=false;
let token='',data,tab='home',owner='',stage='',busy=false;
let confirmedWrite=false;
const call=async(a,p={})=>{const result=await SL.call(a,{...p,token});if(['save','advance','lead','feedback','decide','archive','disable','restore','deleteClient','client','rotate'].includes(a))confirmedWrite=true;return result};
const chat=window.createSiteLabChat({admin,getToken:()=>token,h,denied:()=>{empty();notice('Достъпът е прекратен. Влезте отново.')}});
const clients=()=>Object.fromEntries((data.clients||[]).map(c=>[c.id,[c.label,c.client_number].filter(Boolean).join(' · ')]));
const active=()=>data.rows.filter(x=>!x.archived&&(!owner||x.owner===owner));
const row=id=>data.rows.find(x=>x.id===id);
let noticeExit=null;
const notice=t=>{const n=$('notice');noticeExit?.cancel();noticeExit=null;window.SLMotion?.stop(n);
 if(t){n.dataset.noticeActive='true';n.hidden=false;n.textContent=t;window.SLMotion?.play(n,[{opacity:.2,transform:'translate3d(0,-6px,0)'},{opacity:1,transform:'none'}],240);return}
 delete n.dataset.noticeActive;
 const hide=()=>{n.hidden=true;n.textContent=''};
 if(n.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.SLMotion?.visible(n)||!n.animate){hide();return}
 const a=n.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate3d(0,-6px,0)'}],{duration:180,easing:'ease-in',fill:'both'});noticeExit=a;a.onfinish=()=>{if(noticeExit===a){noticeExit=null;hide();a.cancel()}};
};
const show=html=>{$('editor').innerHTML=html;$('issue').textContent='';if(!$('modal').open)$('modal').showModal()};
const close=()=>{submit=null;$('modal').close();$('editor').replaceChildren()};
const reveal=t=>show('<h2>Личен код</h2><p>Запазете го сега. След затваряне няма да се показва отново.</p><textarea id="new-code" aria-label="Код" readonly>'+h(t)+'</textarea>'+btn('copy','Копирай'));
const empty=()=>{chat.clear();document.dispatchEvent(new Event('portal-clear'));token='';showInactive=false;data=null;owner=stage='';tab='home';close();$('login').reset();$('login').hidden=false;$('space').hidden=true;for(const k of ['view','actions','tabs','print'])$(k).replaceChildren();notice('')};
async function refresh(){
 const session=token,stop=window.SLMotion?.loading($('space').hidden?$('login'):$('view'))||(()=>{});
 let d;try{d=await call('list')}finally{stop()}
 if(!token||token!==session||d.user.role!==(admin?'admin':'client'))throw Error('403');
 data=d;chat.start(d.user);$('login').hidden=true;$('login').reset();$('space').hidden=false;
 $('actions').innerHTML=btn('sync','Обнови')+btn('rotate','Нов код')+btn('logout','Изход');
 render();document.dispatchEvent(new Event('portal-ready'))
}
function finance(rows){
 const paid=received(rows),agreed=sum(rows,'contract'),cost=sum(rows,'expense'),advance=sum(rows.filter(x=>x.state==='advance'),'payment');
 return '<div class="grid">'+tile('Договори',eur(agreed))+tile('Получени аванси',eur(advance))+tile('Получено общо',eur(paid))+tile('Остатък',eur(Math.max(0,agreed-paid)))+(admin?tile('Разходи',eur(cost))+tile('Платено минус разходи',eur(paid-cost))+tile('Работни часове',(sum(rows,'time','minutes')/60).toFixed(2)):'')+'</div>'
}
function plan(rows){
 return rows.filter(x=>x.kind==='subscription'&&x.state!=='closed').map(x=>{
 const used=sum(rows.filter(y=>y.owner===x.owner&&y.meta.project===x.meta.project&&(y.meta.period||y.due||y.created_at).slice(0,7)===today().slice(0,7)),'change','minutes');
 return '<article><h3>'+h(x.title)+' · '+h(x.meta.project)+'</h3>Този месец · '+used+' използвани от '+(x.minutes||0)+' минути. Остават '+Math.max(0,(x.minutes||0)-used)+' мин.</article>'
 }).join('')
}
function card(x){
 const m=x.meta,k=x.kind,a=admin;
 const responses=data.rows.filter(y=>y.meta.ref===x.id&&!y.archived);
 const actionable=!['closed','done','approved','paid','revision'].includes(x.state);
 const feedback=responses.find(y=>y.kind==='feedback');
 const validOffer=k==='offer'&&actionable&&(!x.due||x.due>=today());
 return '<article><div class="meta">'+h([labels[k],clients()[x.owner],m.project,states[x.state]||x.state,x.due?'Срок '+date(x.due):date(x.created_at),a&&x.visible?'Видимо за клиента':'',x.published?'Публикувано':''].filter(Boolean).join(' · '))+'</div><h3>'+h(x.title)+'</h3>'+(m.category&&m.category!=='monthly-auto'?'<p>'+h(SL.labels[m.category]||({'materials':'Материали','extended':'Разширена поддръжка','tech':'Техническа поддръжка'}[m.category]||m.category))+'</p>':'')+
 (a&&k==='offer'&&offerOpen(x)?'<p class="meta">Следваща проверка: '+h(date(data.rows.find(y=>!y.archived&&isFollowup(y)&&y.meta.ref===x.id)?.due||addDays(localDate(x.created_at),3)))+'</p>':'')+
 (k==='subscription'&&m.expires?'<p>Платено до '+date(m.expires)+(m.report_enabled==='yes'?' · Месечен отчет':'')+'</p>':'')+
 (a&&m.category==='monthly-auto'?'<p>'+h(({sent:'Имейл изпратен',failed:'Имейлът не е изпратен',unknown:'Доставката не е потвърдена',pending:'Непотвърдено изпращане'})[m.mail_state]||'Отчет')+'</p>':'')+
 (x.amount!=null?'<b>'+eur(x.amount)+'</b> ':'')+(x.minutes!=null?x.minutes+' мин.':'')+
 (m.x?' · Точка '+h(m.x)+'% / '+h(m.y)+'%':'')+'<p>'+h(x.body)+'</p><p>'+h(m.items)+'</p>'+
 (/^https:\/\//i.test(m.link||'')?'<a href="'+h(m.link)+'" rel="noopener noreferrer" target="_blank">Отвори връзката</a>':'')+
 (['preview','offer','task','project'].includes(k)?responses.filter(y=>['approval','note'].includes(y.kind)).map(y=>'<p>'+h(y.title)+' · '+h(y.body)+'</p>').join(''):'')+
 '<div class="row">'+(m.file?btn('file','Изтегли '+m.file,x.id,true):'')+
 (k==='preview'&&m.file?btn('shot','Виж и коментирай',x.id):'')+
 (k==='preview'&&!a&&actionable?btn('approve','Одобри',x.id)+btn('revision','Искам промяна',x.id,true):'')+
 (k==='feedback'?'<p aria-label="Оценка">'+h(m.rating)+' / 5</p>':'')+
 (k==='project'&&['approved','done'].includes(x.state)&&!a?btn('feedback',feedback?'Промени оценката':'Оцени проекта',x.id,true):'')+
 (k==='project'&&x.state==='check'&&!a?btn('approveSite','Одобри готовия сайт',x.id)+btn('requestSiteChange','Искам корекция',x.id,true):'')+
 (k==='project'&&a&&x.visible&&x.owner&&['active','design','build','revision'].includes(x.state)?btn('reviewSite','Подготви за преглед',x.id):'')+
 (k==='project'&&a&&x.state==='approved'?btn('finishSite','Завърши проекта',x.id):'')+
 (validOffer&&!a?btn('acceptOffer','Приеми офертата',x.id):'')+
 (k==='task'&&m.category==='materials'&&!a&&actionable?btn('completeMaterials','Материалите са изпратени',x.id):'')+
 (k==='offer'&&a?btn('pdf','Изтегли PDF',x.id)+btn('print','Печат',x.id,true)+(offerOpen(x)?btn('followup','Напомняне',x.id,true):''):'')+
 (['ticket','message'].includes(k)?btn('reply','Отговор',x.id):'')+
 (a?(m.category==='monthly-auto'||k==='feedback'?'':btn('edit','Редактирай',x.id,true))+btn('archive',x.archived?'Възстанови':'Архивирай',x.id,true):'')+'</div></article>'
}
const desk=admin?window.createDesk({h,btn,eur,labels,states,pipeline,today,date,sum,received}):null;
function leads(){
 const list=data.inbox.filter(x=>!owner||x.account===owner);
 const stages={'':'Всички',privacy:'Лични данни',...pipeline};
 return '<div class="stages">'+Object.entries(stages).map(([k,v])=>'<button type="button" data-do="stage" data-id="'+k+'" aria-pressed="'+(stage===k)+'">'+h(v)+' <b>'+list.filter(x=>!k||(k==='privacy'?x.message?.startsWith('ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)'):x.status===k)).length+'</b></button>').join('')+'</div>'+
 join(list.filter(x=>!stage||(stage==='privacy'?x.message?.startsWith('ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)'):x.status===stage)),x=>desk.leadCard(x,data.files))
}
function render(){
 const rows=active(),inbox=(data.inbox||[]).filter(x=>!owner||x.account===owner);
 const due=rows.filter(x=>!isFollowup(x)&&x.due&&!['done','closed','paid','approved'].includes(x.state)).sort((a,b)=>a.due.localeCompare(b.due));
 const alerts=due.filter(x=>Date.parse(x.due)-Date.parse(today())<=30*86400000);
 $('tabs').innerHTML=admin?desk.navigation(tabs,tab,inbox.filter(x=>x.status==='new').length):Object.entries(tabs).map(([k,v])=>btn('tab',v,k).replace('type="button"','aria-pressed="'+(k===tab)+'" type="button"')).join('');
 if(tab==='chat'){chat.mount($('view'),owner);chat.badge();return}
 chat.leave();chat.badge();
 let html='<div class="bar"><h2>'+h(admin?tabs[tab]:[data.user.label,data.user.client_number,tabs[tab]].filter(Boolean).join(' · '))+'</h2>'+(admin?'<select id="owner" aria-label="Клиент">'+options({'':'Всички клиенти',...clients()},owner)+'</select>':'')+'</div>';
 if(tab==='home'&&admin){
  html+=desk.overview(rows,inbox,alerts,clients());
 }else if(tab==='home'){
  html+=admin?'<div class="grid">'+tile('Клиенти',data.clients.filter(x=>x.active).length)+tile('Нови запитвания',inbox.filter(x=>x.status==='new').length)+tile('Отворени заявки',rows.filter(x=>x.kind==='ticket'&&!['done','closed'].includes(x.state)).length)+tile('Срокове до 30 дни',alerts.length)+'</div>':'';
  if(alerts.length)html+='<p class="alert">'+alerts.map(x=>h(x.title)+' · '+date(x.due)+(x.due<today()?' · просрочено':'')).join('<br>')+'</p>';
  html+=finance(rows)+plan(rows)+'<div class="bar">'+(admin?btn('add','Нов проект','project')+btn('add','Нова оферта','offer'):btn('tab','Чат','chat')+btn('add','Поискай помощ','ticket')+btn('add','Изпрати файл','document')+btn('add','Поръчай допълнение','order'))+'</div>';
  const material=rows.filter(x=>x.kind==='task'&&x.meta.category==='materials');
  const awaiting=rows.filter(x=>x.kind==='offer'&&!['closed','done','approved','paid','revision'].includes(x.state)&&(!x.due||x.due>=today()));
  if(awaiting.length)html+='<h2>Оферти за потвърждение</h2>'+join(awaiting,card);
  if(material.length)html+='<h2>Необходими материали</h2><p>'+material.filter(x=>x.state==='done').length+' от '+material.length+' предадени</p>'+join(material,card);
  html+='<h2>Текущи проекти и задачи</h2>'+join(rows.filter(x=>['project','task','preview'].includes(x.kind)&&x.meta.category!=='materials'&&!['done','closed'].includes(x.state)),card)
 }else if(tab==='leads')html+=leads();
 else if(tab==='clients'){
  const group=data.clients.filter(c=>!owner||c.id===owner);
  const inactive=owner?group[0]?.active===false:showInactive;
  const list=group.filter(c=>(c.active===false)===inactive);
  const names=clients();
  const linked=new Set([...data.inbox.map(l=>l.account),...data.rows.flatMap(x=>[x.owner,x.author])]);
  html+='<div class="row client-tabs">'+btn('client','Добави клиент')+(owner?btn('allClients','Всички клиенти','',true):
   btn('clientsActive','Активни ('+group.filter(c=>c.active!==false).length+')','',!!inactive)+btn('clientsInactive','Неактивни ('+group.filter(c=>c.active===false).length+')','',!inactive))+'</div>';
  html+=join(list,c=>'<article><h3>'+h(names[c.id])+'</h3><p>'+h(rows.filter(x=>x.kind==='project'&&x.owner===c.id).map(x=>x.title).join(', '))+'</p><div class="row">'+btn('open','Досие',c.id)+btn('clientChat','Чат',c.id,true)+
   btn('client',c.active?'Смяна на кода':'Активирай',c.id,true)+(c.active?btn('disable','Спри достъпа',c.id,true):'Спрян достъп')+
   (linked.has(c.id)?'':btn('deleteClient','Изтрий',c.id,true))+'</div>'+(linked.has(c.id)?'<small>Клиентът има свързани записи и не може да бъде изтрит.</small>':'')+'</article>')
 }
 else if(tab==='calendar')html+=join(due,x=>'<h3>'+date(x.due)+'</h3>'+card(x));
 else if(tab==='archive')html+='<div class="row">'+btn('backup','Изтегли копие')+btn('import','Отвори копие')+'</div><p>Копието включва записите от панела и техните прикачени файлове.</p>'+join(data.rows.filter(x=>x.archived&&(!owner||owner===x.owner)),card);
 else if(tab==='log')html+='<p>При редакция се пази предишната версия на данните. При подмяна запазваме и предишния файл.</p>'+join(data.history,x=>'<article>'+h(new Date(x.stamp).toLocaleString('bg-BG'))+' · '+h(x.action)+' · '+h(x.summary)+' '+(x.entity==='sitelab_items'&&x.action==='UPDATE'?btn('restore','Върни версия',x.seq,true):'')+'</article>');
 else if(tab==='stats'){
  html+='<h3>Седмични отчети за сайта</h3><p>Понеделник – неделя, по данни със съгласие. Текущата седмица е непълна.</p>';
  const now=new Date(today()+'T00:00:00Z'),monday=+now-(now.getUTCDay()+6)%7*86400000;
  for(let i=0;i<4;i++){
   const from=monday-i*604800000,to=from+604800000;
   const week=data.daily.filter(x=>Date.parse(x.day)>=from&&Date.parse(x.day)<to);
   const count=event=>week.filter(x=>x.event===event).reduce((n,x)=>n+Number(x.hits),0);
   html+='<article><b>'+date(new Date(from))+' – '+date(new Date(to-86400000))+'</b><p>'+(week.length?'Прегледи '+count('view')+' · Конфигурации '+count('start')+' · Започнати форми '+count('form')+' · Получени '+count('received')+' · Грешки '+count('error'):'Няма отчетени събития.')+'</p></article>';
  }
  const tally=values=>Object.entries(values.reduce((o,v)=>{o[v]=(o[v]||0)+1;return o},Object.create(null))).sort((a,b)=>b[1]-a[1]).map(([k,v])=>tile(k,v)).join('');
  html+='<h3>Избрани допълнения в запитвания</h3><div class="grid">'+tally(inbox.flatMap(x=>(x.extras||[]).map(k=>SL.labels[k==='business'?'google':k]||k)))+'</div><h3>Причини за отказ</h3><div class="grid">'+tally(inbox.filter(x=>x.status==='lost').map(x=>x.reason||'Неуточнена'))+'</div><h3>Път към запитване · последни 30 дни</h3><div class="grid">'+Object.entries({view:'Прегледи',start:'Отворени конфигурации',config_options:'Променени настройки',config_continue:'Към запитване',form:'Започнати форми',form_submit:'Опити за изпращане',received:'Получени запитвания',error:'Грешки'}).map(([k,v])=>tile(v,data.daily.filter(x=>x.event===k&&Date.parse(today())-Date.parse(x.day)<30*86400000).reduce((n,x)=>n+x.hits,0))).join('')+'</div>';
  html+='<p>Обобщени събития при разрешена статистика. Не са уникални посетители и не проследяват отделни хора.</p>';
  for(const p of rows.filter(x=>x.kind==='project'))html+='<h3>'+h(p.title)+'</h3>'+finance(rows.filter(x=>x.owner===p.owner&&x.meta.project===p.title))
 }else{
  const kinds=groups[tab].slice(1);
  if(tab==='finance')html+=finance(rows);
  if(tab==='plans')html+=plan(rows)+(!admin?btn('add','Заяви услуга','order'):'');
  html+='<div class="bar">'+kinds.filter(k=>k!=='feedback'&&(admin||make.includes(k))).map(k=>btn('add','+ '+labels[k],k)).join('')+'</div>'+join(rows.filter(x=>kinds.includes(x.kind)&&!isFollowup(x)),card);
  if(admin&&tab==='requests'){const internal=rows.filter(x=>x.kind==='message'&&!x.visible);if(internal.length)html+='<h3>Вътрешни съобщения</h3>'+join(internal,card)}
 }
 $('view').innerHTML=html;
 if($('owner'))$('owner').onchange=e=>{owner=e.target.value;render()};
 if(admin)desk.setup(tab,inbox);
}
let submit;
function dialog(title,fields,save){
 show('<h2>'+h(title)+'</h2><form id="edit">'+fields+'<div class="row"><button>Запази</button>'+btn('cancel','Отказ','',true)+'</div></form>');submit=save
}
function edit(k,x={},seed={}){
 const m=x.meta||seed,content=cms.includes(k),own=x.id?(x.owner||''):Object.hasOwn(seed,'owner')?(seed.owner||''):owner,visual=k==='preview';
 let fields='';
 if(!content){
  if(admin)fields+=select('Клиент','owner',{'':'Без клиент',...clients()},own);
  if(k!=='project')fields+=input('Проект','project',m.project||'','text','list="projects" maxlength="160"')+'<datalist id="projects">'+active().filter(x=>x.kind==='project').map(x=>'<option value="'+h(x.title)+'">').join('')+'</datalist>';
  if(admin&&!privateOnly.includes(k))fields+='<label><input name="visible" type="checkbox" '+((x.visible||(!x.id&&['message','note','project','preview','offer','task','contract','invoice','payment','document'].includes(k)&&own))?'checked':'')+'> Видимо за клиента</label>';
 }
 if(k==='order')fields+=select('Допълнение','category',Object.fromEntries(SL.extras.map(v=>[v,SL.labels[v]+' · '+eur(SL.r[v])])),m.category);
 const title=x.title||seed.title||(k==='prices'?'Цени на SiteLab':k==='order'?'Заявка за допълнение':'');
 fields+=input(k==='project'?'Име на проекта':'Заглавие','title',title,'text','required maxlength="180"');
 if(k!=='prices')fields+=area(k==='stats'?'Период, посещения, заявки и източник':seed.requireBody?'Какво да променим?':'Описание','body',x.body||seed.body||'',(seed.requireBody?'required ':'')+'maxlength="10000"');
 if(k==='offer')fields+=(seed.autoQuote?'<p class="meta">Чернова по запитването и текущия ценоразпис. Проверете обхвата и сумата преди запис.</p>':'')+input('Получател','client',m.client)+area('Услуги, количества и единични цени','items',m.items,'maxlength="4000"');
 if(admin&&!content)fields+='<div class="pair">'+select('Етап','state',states,seed.state||x.state)+input(k==='offer'?'Валидна до':'Срок / дата','due',x.due,'date')+'</div>';
 if(admin&&['contract','payment','offer','invoice','order','expense','subscription','hosting','domain'].includes(k))fields+=input('Сума (€)','amount',x.amount??seed.amount??'','number','min="0" step=".01" required');
 if(k==='offer'&&admin&&m.category==='site-quote')fields+='<p id="quote-split" class="meta" role="status"></p>';
 if(admin&&['time','change','subscription'].includes(k))fields+=input(k==='subscription'?'Включени минути месечно':'Изразходвани минути','minutes',x.minutes??(k==='subscription'?30:''),'number','min="0" step="1" required');
 if(admin&&k==='subscription')fields+=select('План','category',{'':'Друг / без автоматичен отчет',tech:'Техническа поддръжка',extended:'Разширена поддръжка'},m.category)+input('Платено до','expires',m.expires,'date')+'<label><input type="checkbox" name="report_enabled" '+(m.report_enabled==='yes'?'checked':'')+'> Месечен отчет на 7-мо число</label>'+input('Google Analytics 4 Property ID','ga_property',m.ga_property,'text','inputmode="numeric" pattern="[0-9]{6,20}" maxlength="20"')+input('Потвърден имейл за отчети','report_email',m.report_email,'email','maxlength="150"');
 if(k==='change')fields+=input('Месец за отчитане','period',m.period||today().slice(0,7),'month');
 if(['work','article','service','review','preview','project','stats','domain','hosting'].includes(k))fields+=input(k==='review'?'Публичен източник':'Връзка','link',m.link,'url','pattern="https://.+" '+(k==='review'?'required':''));
 if(k==='work')fields+=input('Снимка (https)','image',m.image,'url','pattern="https://.+"');
 if(k==='review')fields+=input('Проект','project',m.project,'text','required')+'<label><input type="checkbox" name="verified" required '+(m.verified?'checked':'')+'> Проверих източника и разрешението за публикуване</label>';
 if(k==='prices'){
  const rates=m.rates||data.rows.find(y=>y.kind==='prices'&&y.published&&!y.archived)?.meta.rates||SL.r;
  fields+='<div class="pair">'+Object.entries(SL.labels).map(([v,n])=>input(n+' (€)','r-'+v,rates[v]??SL.r[v],'number','required min="0.01" max="99999" step=".01"')).join('')+'</div>'
 }
 if(content)fields+='<label><input type="checkbox" name="published" '+(x.published?'checked':'')+'> Публикувай в сайта</label>';
 else if(['document','preview','invoice','contract','message','ticket','offer'].includes(k))fields+='<label>'+(visual?'Екранна снимка за коментари':'Приложение')+' до 3 MB<input name="upload" type="file" accept="image/png,image/jpeg,image/webp'+(visual?'':',application/pdf')+'" '+(k==='document'&&!m.file?'required':'')+'></label>';
 dialog(labels[k],fields,async f=>{
  const meta={...m};delete meta.requireBody;delete meta.reviewReady;delete meta.autoQuote;delete meta.amount;delete meta.owner;delete meta.title;delete meta.body;
  for(const name of ['project','category','link','items','client','image','period','expires','ga_property','report_email'])if(f.has(name))meta[name]=f.get(name);
  if(k==='subscription'){
   meta.report_enabled=f.has('report_enabled')?'yes':'no';
   if(meta.report_enabled==='yes'&&(meta.category!=='extended'||!meta.expires||!/^\d{6,20}$/.test(meta.ga_property||'')||!/^\S+@\S+\.\S+$/.test(meta.report_email||'')))throw Error('За автоматичен отчет изберете разширена поддръжка, платен срок, GA4 Property ID и потвърден имейл.');
  }
  if(k==='review')meta.verified='yes';
  if(k==='prices')meta.rates=Object.fromEntries(Object.keys(SL.r).map(v=>[v,+f.get('r-'+v)]));
  const item={id:x.id,kind:k,title:f.get('title'),body:f.get('body'),owner:f.get('owner'),meta,state:f.get('state')||seed.state||'new',due:f.get('due'),visible:f.has('visible'),published:f.has('published')};
  if(item.visible&&!item.owner)throw Error('Изберете клиент.');
  for(const a of ['minutes','amount'])if(f.has(a))item[a]=+f.get(a);
  const file=f.get('upload');
  if(file?.size){if(file.size>3145728||visual&&!file.type.startsWith('image/'))throw Error('Неподходящ файл.');item.attachment=await SL.read(file);meta.file=file.name}
  if(k==='prices'&&item.published&&!confirm('Публикуване на цените за всички посетители?'))return;
  if(seed.reviewReady&&(!item.visible||!item.owner||item.state!=='check'||!/^https:\/\//i.test(String(meta.link||''))))throw Error('За преглед са нужни клиент, видим проект, етап „За преглед“ и HTTPS връзка към сайта.');
   await call('save',{item});close();await refresh();notice('Записано.')
 })
 if($('quote-split')){
  const amount=$('edit').elements.amount;
  const update=()=>{const n=Math.round(Number(amount.value)*100);$('quote-split').textContent=amount.value&&Number.isFinite(n)&&n>=0?'Аванс 50%: '+eur(Math.round(n/2)/100)+' · Остатък: '+eur((n-Math.round(n/2))/100):''};
  amount.addEventListener('input',update);update();
 }
}
function shot(x,file){
 if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(file.content))throw Error('Нужна е снимка.');
 const notes=active().filter(n=>n.meta.ref===x.id&&n.meta.x);
 show('<h2>'+h(x.title)+'</h2><p>Натиснете върху елемента за коментар.</p><button id="point" type="button" class="shot"><img alt="Визия за коментар">'+notes.map((n,i)=>'<span class="pin" style="left:'+Number(n.meta.x)+'%;top:'+Number(n.meta.y)+'%">'+(i+1)+'</span>').join('')+'</button>'+notes.map((n,i)=>'<p>'+(i+1)+'. '+h(n.body)+'</p>').join(''));
 $('point').querySelector('img').src=file.content;
 $('point').onclick=e=>{
  const rect=$('point').getBoundingClientRect();
  const pos=(n,d)=>String(e.detail?Math.max(0,Math.min(100,Math.round(n/d*100))):50);
  edit('note',{}, {owner:x.owner,ref:x.id,project:x.meta.project,title:'Коментар · '+x.title,x:pos(e.clientX-rect.left,rect.width),y:pos(e.clientY-rect.top,rect.height)})
 }
}
function print(x){
 const paper=$('print');
 paper.innerHTML='<img src="../assets/sitelab-brand.svg" width="240" alt="SiteLab"><h1>Оферта № '+h(x.id.slice(0,8).toUpperCase())+'</h1><p>'+date(x.updated_at)+(x.due?' · Валидна до '+date(x.due):'')+'</p><h2>'+h(x.meta.client||clients()[x.owner])+'</h2><h3>'+h(x.title)+'</h3><p>'+h(x.body)+'</p><p>'+h(x.meta.items)+'</p><hr><h2>Общо '+eur(x.amount)+'</h2>';
 paper.querySelector('img').decode().catch(()=>{}).then(()=>window.print())
}
async function snapshotKey(pass,salt){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function snapshot(restore){
 const fields='<p>Записи от панела с прикачените файлове, без запитвания, акаунти и кодове за достъп. Пазете паролата отделно.</p>'+
 (restore?'<label>Копие<input type="file" name="copy" required accept=".slbak"></label>':'')+
 input('Парола за копието','pass','','password','required minlength="12" autocomplete="new-password"')+
 (restore?'':input('Повторете паролата','repeat','','password','required minlength="12" autocomplete="new-password"'));
 dialog(restore?'Отваряне на копие':'Криптирано копие',fields,async f=>{
  const pass=f.get('pass');
  if(!restore){
   if(pass!==f.get('repeat'))throw Error('Паролите не съвпадат.');
   const rows=[],source=data;
   let size=0;
   for(const x of source.rows){
    if(source!==data||!token)return;
    const record={...x};
    if(x.meta.file)record.attachment=(await call('file',{id:x.id})).content;
    size+=JSON.stringify(record).length;
    if(size>40000000)throw Error('Копието е твърде голямо за браузъра.');
    rows.push(record);
   }
   const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
   const bytes=new TextEncoder().encode(JSON.stringify({version:1,rows}));
   const out=await crypto.subtle.encrypt({name:'AES-GCM',iv},await snapshotKey(pass,salt),bytes);
   if(source!==data||!token)return;
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([salt,iv,out]));a.download='SiteLab-'+today()+'.slbak';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   close();notice('Създадено копие на '+rows.length+' записа.');return
  }
  const file=f.get('copy');
  if(file.size>125000000)throw Error('Невалиден размер.');
  let records;
  try{
   const bytes=new Uint8Array(await file.arrayBuffer());
   const key=await snapshotKey(pass,bytes.slice(0,16));
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28));
   const doc=JSON.parse(new TextDecoder().decode(clear));
   if(doc.version!==1||!Array.isArray(doc.rows))throw Error();
   records=doc.rows.filter(x=>Object.hasOwn(labels,x.kind));
  }catch{throw Error('Невалидна парола или повредено копие.')}
  if(!token)return;
  if(!records.length)throw Error('Няма записи за възстановяване.');
  dialog('Възстановяване като нов запис','<p>Записът ще е скрит от клиентите и няма да се публикува. Оригиналът се запазва.</p>'+select('Изберете запис','index',Object.fromEntries(records.map((x,i)=>[i,labels[x.kind]+' · '+x.title+' · '+date(x.updated_at)])),0),async choice=>{
   const saved=records[Number(choice.get('index'))];
   const item={...saved,id:undefined,owner:clients()[saved.owner]?saved.owner:null,visible:false,published:false,archived:false,meta:{...saved.meta}};
   if(!item.attachment)delete item.meta.file;
   if(!confirm('Създаване на отделен запис? Финансовите записи се включват веднага в сумите.'))return;
   await call('save',{item});close();await refresh();notice('Възстановено като отделен запис.');
  })
 });
 $('edit').querySelector('button').textContent=restore?'Отвори':'Изтегли копие';
}
const mailStatus={sent:'Писмото е прието от Resend за изпращане.',failed:'Изпращането не е потвърдено. Опитайте отново.',pending:'Изпращането не е потвърдено.',unconfigured:'Имейлът не е изпратен. Пощата още не е настроена.'};
function welcome(id,result){
 const retry=result.state!=='sent'&&data.mailReady;
 show('<h2>Клиент '+h(result.number)+'</h2><p>'+h(mailStatus[result.state])+'</p><label>Съобщение с лична връзка<textarea id="new-code" rows="9" readonly>'+h(result.message)+'</textarea></label><p class="meta">Изпратете връзката само на този клиент.</p><div class="row">'+btn('copy','Копирай съобщението')+(retry?btn('resend','Изпрати имейл',id,true):'')+'</div>');
}
function recordAdvance(lead){
 const id=lead.id;
 const offer=data.rows.find(x=>x.kind==='offer'&&!x.archived&&x.meta.ref===id&&+x.amount>0&&(!x.owner||x.owner===lead.account));
 const price=Number(lead.revenue_eur||offer?.amount||0);
 const notify=data.mailReady?'Ще изпратим клиентския номер и личната връзка на този адрес.':'Имейлът не е настроен. Ще получите готово съобщение за копиране.';
 const attrs='step=".01" min=".01" max="9999999999.99" required';
 dialog('Получен аванс','<p><b>'+h(lead.name)+'</b><br>'+h(lead.email)+'</p><p class="meta">'+notify+'</p>'+
  input('Получена сума (€)','paid','','number',attrs+' autofocus')+
  '<p id="balance" role="status"></p><details><summary>Промени общата цена</summary>'+
  input('Договорена цена (€)','total',price||'','number',attrs)+'</details>',async f=>{
   const paid=+f.get('paid'),total=+f.get('total');
   if(total<paid||!paid)throw Error('Авансът не може да надвишава общата цена.');
   const result=await call('advance',{id,paid,total});
   welcome(id,result);await refresh()
  });
 const form=$('edit'),{paid,total}=form.elements;
 let manual=false;
 const update=()=>{
  if(!manual&&!price)total.value=paid.value?(2*Number(paid.value)).toFixed(2):'';
  const rest=Number(total.value)-Number(paid.value);
  const source=manual?'Договорена цена':lead.revenue_eur?'По запитването':price?'По последната оферта':'При 50% аванс';
  $('balance').textContent=!total.value?'Общата цена ще се изчисли при 50% аванс.':source+' · '+eur(total.value)+(paid.value?' · '+(rest<0?'Проверете сумата':'Остатък '+eur(rest)):'');
 };
 paid.oninput=update;total.oninput=()=>{manual=true;update()};update();
 form.addEventListener('invalid',e=>{if(e.target===total)total.closest('details').open=true},true);
 form.querySelector('button').textContent=data.mailReady?'Запиши и изпрати':'Запиши аванса';
 paid.focus()
}
async function action(a,id){
 if(admin&&['backup','import'].includes(a))return snapshot(a==='import');
 const x=row(id),lead=data.inbox?.find(l=>l.id===id);
 if(admin&&lead&&a==='advance')return recordAdvance(lead);
 if(admin&&lead&&['welcome','resend'].includes(a)){
  const result=await call(a,{id});welcome(id,result);if(a==='resend')await refresh();return
 }
 if(a==='cancel')return close();
 if(admin&&a==='stage'){stage=id;return render()}
 if(admin&&a==='readlead'&&lead)return show(desk.leadCard(lead,data.files));
 if(admin&&a==='jump'){stage=id==='leads'?'new':'';tab=id==='inbox'?'leads':id;render();window.scrollTo(0,0);return}
 if(a==='logout')return empty();
 if(admin&&['clientsActive','clientsInactive','allClients'].includes(a)){
  owner='';showInactive=a==='clientsInactive';return render()
 }
 if(admin&&a==='deleteClient'){
  if(!confirm('Да изтрия ли окончателно празния профил „'+clients()[id]+'“? Достъпът ще бъде прекратен.'))return;
  try{await call('deleteClient',{id,confirm:true})}
  catch(err){if(err.message==='409')throw Error('Профилът липсва или има свързани записи. Обновете списъка.');throw err}
  if(owner===id)owner='';
  await refresh();notice('Празният профил е изтрит.');return
 }
 const destinations={open:'home',clientProjects:'projects',clientDocs:'docs',clientFinance:'finance',clientChat:'chat'};
 if(admin&&Object.hasOwn(destinations,a)){
  close();owner=id;tab=destinations[a];stage='';render();if(a==='clientChat')chat.choose(id);window.scrollTo(0,0);return
 }
 if(a==='tab'&&['cms','log'].includes(id))owner='';
 if(a==='tab'){
  if(admin&&['leads','clients'].includes(id)){owner='';showInactive=false}
  const changed=tab!==id;tab=id;stage='';render();
  if(changed)window.SLMotion?.play($('view'),[{opacity:.4,transform:'translate3d(0,7px,0)'},{opacity:1,transform:'none'}],240);
  if(admin){window.scrollTo(0,0);$('tabs').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
  return
 }
 if(a==='sync')return refresh();
 if(a==='add')return edit(id);
 if(a==='edit')return edit(x.kind,x);
 if(admin&&x?.kind==='project'&&a==='reviewSite'){
  edit('project',x,{state:'check',reviewReady:true});
  $('edit').querySelector('[name=link]').required=true;
  $('edit').querySelector('[name=link]').focus();
  return
 }
 if(admin&&x?.kind==='project'&&a==='finishSite')return edit('project',x,{state:'done'});
 if(!admin&&x?.kind==='project'&&a==='requestSiteChange')return edit('ticket',{}, {owner:x.owner,ref:x.id,project:x.title,title:'Корекция · '+x.title,requireBody:true});
 if(a==='reply')return edit('message',{}, {ref:x.id,owner:x.owner,project:x.meta.project,title:'Отговор · '+x.title});
 if(a==='copy'){try{await navigator.clipboard.writeText($('new-code').value);$('issue').textContent='Копирано.'}catch{$('new-code').select()}return}
 if(a==='rotate'){
  if(confirm('Старият ви код ще бъде спрян. Запазете новия веднага.')){
   const next=SL.token();await call('rotate',{next});token=next;reveal(next)
  }return
 }
 if(a==='client'){
  if(id&&!confirm('Старият код ще бъде спрян. Продължавате ли?'))return;
  const label=id?data.clients.find(c=>c.id===id).label:prompt('Име на клиента');
  if(label?.trim()){const c=await call('client',{label,id:id||undefined});showInactive=false;reveal(c.token);await refresh()}return
 }
 if(a==='lead')return dialog('Запитване № '+id.slice(0,12),select('Статус','status',pipeline,lead.status)+select('Клиент','owner',{'':'Без клиент',...clients()},lead.account)+input('Стойност (€)','amount',lead.revenue_eur,'number','min="0" step=".01"')+input('Причина за отказ','reason',lead.reason),async f=>{
  if(f.get('status')==='lost'&&!f.get('reason').trim())throw Error('Посочете причина.');
  await call('lead',{...Object.fromEntries(f),id,amount:f.get('amount')?+f.get('amount'):null});close();await refresh()
 });
 if(admin&&a==='fromlead'&&lead){
  const existing=data.rows.filter(y=>offerOpen(y)&&y.meta?.ref===id).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)))[0];
  return existing?edit('offer',existing):edit('offer',{},offerDraft(lead));
 }
 if(admin&&a==='followup'&&x&&offerOpen(x)){
  const old=data.rows.find(y=>!y.archived&&isFollowup(y)&&y.meta.ref===id);
  return dialog('Проследяване на оферта','<p>'+h(x.title)+'</p>'+select('Действие','kind',{contact:'Свързах се с клиента',snooze:'Отложи напомнянето'},'contact')+input('Следваща проверка','due',addDays(today(),3),'date','min="'+today()+'" required'),async f=>{
   const due=f.get('due');if(!due||due<today())throw Error('Изберете бъдеща дата или днес.');
   await call('save',{item:{id:old?.id,kind:'note',title:'Проследяване на оферта',body:f.get('kind')==='contact'?'Отбелязан контакт с клиента.':'Напомнянето е отложено.',owner:x.owner||null,state:'active',due,visible:false,meta:{category:'offer-followup',ref:id}}});
   close();await refresh();notice('Напомнянето е записано.');
  });
 }
 if(admin&&a==='workitem'&&x){tab=x.kind==='offer'?'docs':['domain','hosting','subscription'].includes(x.kind)?'plans':['payment','invoice'].includes(x.kind)?'finance':'projects';owner=x.owner||'';stage='';render();window.scrollTo(0,0);const target=$('view').querySelector('[data-do="edit"][data-id="'+id+'"]')?.closest('article');target?.scrollIntoView({block:'center'});return}

 if(a==='pdf'&&admin&&x.kind==='offer')return downloadOffer(x,x.meta.client||clients()[x.owner],eur(x.amount),date(x.updated_at),date(x.due));
 if(a==='print')return print(x);
 if(['file','infile','shot'].includes(a)){
  const file=await call('file',{id,inbox:a==='infile'});if(a==='shot')return shot(x,file);
  const [prefix,raw]=file.content.split(','),type=prefix.slice(5,-7);
  const link=document.createElement('a');link.download=file.label.replace(/[^\p{L}\p{N}_. -]/gu,'_').replace(/\.[^.]*$/,'')+'.'+type.split('/')[1];
  link.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(raw),c=>c.charCodeAt(0))],{type}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);return
 }
 if(!admin&&a==='feedback'&&x){
  const old=data.rows.find(y=>y.kind==='feedback'&&y.meta.ref===id&&!y.archived);
  dialog('Оценка на проекта','<p>Оценката остава в клиентския панел. Не я публикуваме автоматично.</p>'+select('Оценка','rating',{'5':'5 – Отлично','4':'4 – Много добре','3':'3 – Добре','2':'2 – Незадоволително','1':'1 – Лошо'},String(old?.meta.rating||5))+area('Коментар (по избор)','comment',old?.body||'','maxlength="3000"'),async f=>{
   await call('feedback',{id,rating:Number(f.get('rating')),comment:f.get('comment')});close();await refresh();notice('Оценката е записана.')
  });return
 }
 if(!admin&&['approve','approveSite','revision','acceptOffer','completeMaterials'].includes(a)&&x){
  const decision={approve:'approve',approveSite:'approve',revision:'revision',acceptOffer:'accept',completeMaterials:'complete'}[a];
  const title={approve:'Одобряване на визия',approveSite:'Одобряване на готовия сайт',revision:'Искане за корекция',acceptOffer:'Приемане на оферта',completeMaterials:'Предадени материали'}[a];
  const details='<p><b>'+h(x.title)+'</b>'+(a==='acceptOffer'&&x.amount!=null?' · '+eur(x.amount):'')+'</p>'+
   (a==='acceptOffer'?'<p>Записваме потвърждението ви в историята на проекта. Не се извършва плащане.</p>':'')+
   (a==='approveSite'?'<p>Потвърдете, че сте прегледали готовия сайт. Решението остава в историята на проекта.</p>':'')+
   (a==='completeMaterials'?'<p>Потвърдете, след като сте изпратили материалите през чата или раздел „Документи“.</p>':'')+
   area(a==='revision'?'Какво да променим?':'Коментар (по избор)','explanation','',a==='revision'?'required maxlength="3000"':'maxlength="3000"');
  dialog(title,details,async f=>{await call('decide',{id,version:x.updated_at,decision,explanation:f.get('explanation')});close();await refresh();notice('Потвърждението е записано.')});
  $('edit').querySelector('button').textContent=a==='revision'?'Изпрати':a==='completeMaterials'?'Потвърди':'Потвърди';
  return
 }
 if(!confirm(a==='disable'?'Да спра ли достъпа на „'+clients()[id]+'“? Профилът ще остане в „Неактивни“ заедно с историята.':'Потвърждавате ли промяната?'))return;
 if(a==='archive')await call('archive',{id,archive:!x.archived});
 if(a==='disable'){await call('disable',{id});owner='';showInactive=false}
 if(a==='restore')await call('restore',{seq:+id});
 await refresh()
}
async function run(fn,button=null){
 if(busy)return;busy=true;confirmedWrite=false;notice('');$('issue').textContent='';
 const label=button?.textContent;
 if(button){button.disabled=true;button.textContent='Запазване…';button.dataset.saveState='saving';button.setAttribute('aria-busy','true')}
 try{await fn();if(confirmedWrite&&button){if(!$('notice').dataset.noticeActive&&!$('modal').open)notice('Записано.');if(button.isConnected){button.textContent=label;window.SLMotion?.saved(button)}}}catch(err){
  const msg=({'409':'Записът или достъпът е променен. Обновете панела и проверете клиента.','429':'Твърде много заявки. Опитайте отново след няколко минути.','403':'Невалиден код или отказан достъп.','400':'Проверете полетата и формата на файла.','500':'Неуспешна операция. Проверете въведените данни.'})[err.message]||(/^[А-Я]/.test(err.message)?err.message:'Няма потвърждение. Обновете и проверете записа.');
  if($('modal').open){const issue=$('issue');issue.textContent=msg;window.SLMotion?.play(issue)}else notice(msg)
 }finally{busy=false;if(button?.isConnected){button.disabled=false;button.removeAttribute('aria-busy');if(button.dataset.saveState==='saving'){delete button.dataset.saveState;button.textContent=label}}}
}
$('login').onsubmit=e=>{e.preventDefault();token=$('code').value.trim();run(refresh)};
document.addEventListener('submit',e=>{if(e.target.id!=='edit')return;e.preventDefault();const f=new FormData(e.target);run(()=>submit(f),e.submitter||e.target.querySelector('button:not([type]),button[type=submit]'))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)run(()=>action(b.dataset.do,b.dataset.id))});
$('close').onclick=close;
if(!admin&&location.hash.startsWith('#access=')){
 const access=location.hash.slice(8);
 history.replaceState(null,'',location.pathname+location.search);
 if(/^[a-f0-9]{64}$/.test(access)){token=access;run(refresh)}
 else notice('Връзката е непълна. Отворете я отново от писмото.')
}
{
 const originalTitle=document.title,canNotify='Notification' in window&&window.isSecureContext;
 let watching=false,checking=false,lastAlert=null,registration=null,unread=0,lastDue=new Set();
 const dueRows=d=>(d?.rows||[]).filter(x=>!x.archived&&(['subscription','domain','hosting'].includes(x.kind)?!['done','closed'].includes(x.state)&&!!(x.meta?.expires||x.due)&&Date.parse(x.meta?.expires||x.due)-Date.parse(today())<=30*86400000:['invoice','payment'].includes(x.kind)&&x.due&&!['done','closed','paid','approved','advance'].includes(x.state)&&Date.parse(x.due)-Date.parse(today())<=14*86400000));
 const dueKeys=d=>new Set(dueRows(d).map(x=>x.id+':'+(x.meta?.expires||x.due)));
 function navigate(target){if(!data||busy||$('modal').open)return;owner=stage='';tab=target;if(admin&&target==='leads')stage='new';render();window.scrollTo(0,0)}
 function stop(){watching=false;unread=0;lastDue.clear();chat.setBackground(false);document.title=originalTitle;lastAlert?.close();lastAlert=null;if(registration)registration.getNotifications().then(ns=>ns.filter(n=>n.tag.startsWith('sitelab-')).forEach(n=>n.close())).catch(()=>{})}
 async function notify(body,tag,target){
  if(!watching||Notification.permission!=='granted')return;
  try{
   if(registration?.active){await registration.showNotification('SiteLab',{body,tag:'sitelab-'+tag,icon:'../assets/apple-touch-icon.png',data:{target}})}
   else {lastAlert?.close();lastAlert=new Notification('SiteLab',{body,tag:'sitelab-'+tag});lastAlert.onclick=()=>{window.focus();navigate(target)}}
  }catch{notice('Съобщението е налично в панела. Браузърът не показа системно известие.')}
 }
 function indicate(){
  if(!data)return;
  const count=(admin?data.inbox?.filter(item=>item.status==='new').length||0:0)+unread;
  document.title=(count?'('+count+') ':'')+originalTitle;
  if(!canNotify)return;
  let toggle=$('alert-toggle');
  if(!toggle){
   toggle=document.createElement('button');toggle.type='button';toggle.id='alert-toggle';$('actions').append(toggle);
   toggle.onclick=async()=>{
    if(watching){watching=false;chat.setBackground(false);lastAlert?.close();lastAlert=null;indicate();notice('Системните известия са изключени.');return}
    const session=token;
    try{
     const permission=await Notification.requestPermission();
     if(!session||session!==token||!data)return;
     if(permission!=='granted'){notice('Не е дадено разрешение за известия от браузъра.');return}
     if('serviceWorker' in navigator)try{registration=await navigator.serviceWorker.register('../notify-worker.js',{scope:'./'})}catch{}
     if(!session||session!==token||!data)return;
     watching=true;chat.setBackground(true);indicate();notice('Известията са активни, докато панелът е отворен. При затворен сайт не се изпращат известия.');
     await notify('Известията са включени.','enabled','home');
     const due=dueRows(data).length;if(due)await notify('Предстоящи или просрочени плащания и подновявания: '+due,'due','calendar')
    }catch{notice('Този браузър не поддържа системни известия. Индикаторите в панела остават активни.')}
   };
  }
  toggle.textContent=watching?'Изключи известията':'Включи известията';toggle.setAttribute('aria-pressed',String(watching));
 }
 document.addEventListener('portal-ready',()=>{lastDue=dueKeys(data);indicate()});
 document.addEventListener('portal-clear',stop);
 document.addEventListener('sitelab-chat-count',e=>{unread=Number(e.detail?.unread||0);indicate()});
 document.addEventListener('sitelab-chat-incoming',e=>{
  if(!data)return;
  const n=Number(e.detail?.count||0);if(!n)return;
  if(tab!=='chat'&&!$('modal').open)notice('Нови съобщения: '+n+'. Вижте „Чат“.');
  if(document.hidden||tab!=='chat')void notify('Нови съобщения: '+n,'chat','chat')
 });
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='sitelab-notify'&&['home','leads','chat','calendar','projects','docs'].includes(e.data.target)&&(!e.data.target.includes('leads')||admin))navigate(e.data.target)});
 const fingerprint=d=>JSON.stringify([d.user?.id,d.user?.label,d.rows.map(x=>[x.id,x.updated_at,x.state,x.archived,x.visible]),d.inbox?.map(x=>[x.id,x.status,x.account,x.welcome_state,x.revenue_eur]),d.clients,d.mailReady,tab==='stats'?d.daily:null]);
 async function poll(){
  if(!token||!data||busy||checking||(!watching&&document.hidden)||$('modal').open)return;
  const snapshot=data,session=token;
  checking=true;
  try{
   const fresh=await call('list');
   if(snapshot!==data||session!==token||busy||$('modal').open)return;
   const known=new Set((data.inbox||[]).map(x=>x.id));
   const count=(fresh.inbox||[]).filter(x=>!known.has(x.id)).length;
   const previous=new Map(data.rows.map(x=>[x.id,x]));
   const changed=fresh.rows.filter(x=>!x.archived&&x.visible&&['project','preview','offer','task','invoice','stats'].includes(x.kind)&&(!previous.has(x.id)||previous.get(x.id).updated_at!==x.updated_at));
   const decisions=admin?fresh.rows.filter(x=>x.kind==='approval'&&!x.archived&&!previous.has(x.id)).length:0;
   const due=dueKeys(fresh),newDue=[...due].filter(x=>!lastDue.has(x)).length;lastDue=due;
   const different=fingerprint(data)!==fingerprint(fresh);
   if(different){data=fresh;chat.start(fresh.user);render();indicate()}
   if(count&&admin){notice('Нови запитвания: '+count+'. Вижте „Запитвания“.');void notify('Нови запитвания: '+count,'inbox','leads')}
   if(decisions){notice('Нови потвърждения от клиенти: '+decisions);void notify('Нови клиентски потвърждения: '+decisions,'decisions','projects')}
   if(!admin&&changed.length){if(tab!=='chat')notice('Има обновяване по вашите проекти.');void notify('Има обновяване по вашите проекти.','project','projects')}
   if(newDue){if(tab!=='chat')notice('Нови предстоящи плащания или подновявания: '+newDue+'. Вижте „Календар“.');void notify('Предстоящи плащания и подновявания: '+newDue,'due','calendar')}
  }catch(e){if(snapshot===data&&e.message==='403')empty()}
  finally{checking=false}
 }
 let lastPoll=0;
 function tick(){const interval=document.hidden?120000:admin?60000:30000;if(Date.now()-lastPoll>=interval){lastPoll=Date.now();void poll()}}
 setInterval(tick,10000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastPoll=Date.now();void poll()}});
}
window.addEventListener('pagehide',empty);
})();
