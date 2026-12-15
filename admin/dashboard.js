'use strict';
window.createDesk=({h,btn,eur,labels,states,pipeline,today,date,sum,received})=>{
 const glyphs={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 leads:'M3 5h18v14H3z M3 6l9 7 9-7',
 clients:'M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3 3 0 0 1 0 6 M17 14q5 0 5 6',
 projects:'M3 5h7l3 3h8v12H3z M3 11h18',
 chat:'M3 4h18v13H9l-6 4z M7 9h10M7 13h6',
 requests:'M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5',
 docs:'M5 2h10l4 4v16H5z M14 2v6h5 M9 12h6M9 16h6',
 finance:'M3 7h18v13H3z M3 7V5l14-3v5 M21 12h-6v4h6',
 plans:'M3 15v-4a9 9 0 0 1 18 0v5q0 5-6 5h-3 M3 11h4v6H3z M21 11h-4v6h4z',
 cms:'M3 4h18v16H3z M3 9h18 M9 9v11',
 calendar:'M3 5h18v16H3z M7 3v4M17 3v4 M3 10h18 M7 14h2 M12 14h2 M7 17h2',
 stats:'M4 20V9 M10 20V4 M16 20V12 M2 20h20',
 log:'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l4 2',
 archive:'M3 4h18v5H3z M5 9v11h14V9 M10 13h4'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>';
 const services={site:'Нов сайт',support:'Поддръжка',demo:'Предварителна визия',logo:'Лого',redesign:'Редизайн',shop:'Онлайн магазин'};
 const packs={start:'Старт',business:'Бизнес',catalog:'Каталог'};
 const service=x=>x.message?.startsWith('ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)')?'Искане за лични данни':x.message?.startsWith('Помощ с достъпа')?'Помощ с достъпа':[services[x.service]||x.service||services[x.kind],packs[x.package]||x.package].filter(Boolean).join(' · ')||'Запитване';
 const navGroups=[['Работа',['home','leads','clients','projects','chat','requests','calendar']],['Управление',['docs','finance','plans','cms','stats']],['Система',['log','archive']]];
 const short={home:'Обзор',leads:'Заявки',clients:'Клиенти',projects:'Проекти',chat:'Чат',requests:'Промени',calendar:'Срокове',docs:'Файлове',finance:'Финанси',plans:'Услуги',cms:'Сайт',stats:'Анализи',log:'История',archive:'Архив'};
 const navigation=(tabs,tab,n)=>navGroups.map(([title,keys])=>'<div class="nav-group"><span>'+title+'</span>'+keys.map(k=>'<button type="button" data-do="tab" data-id="'+k+'" title="'+tabs[k]+'" aria-label="'+tabs[k]+'" aria-pressed="'+(tab===k)+'">'+icon(k)+'<span>'+tabs[k]+'</span><small>'+short[k]+'</small>'+(k==='leads'&&n?'<b>'+n+'</b>':'')+'</button>').join('')+'</div>').join('');
 const state=(text,cls='')=>'<span class="pill '+cls+'">'+h(text)+'</span>';
 const panel=(name,action,body)=>'<section class="pane"><div class="pane-title"><h3>'+name+'</h3>'+action+'</div>'+body+'</section>';
 const blank=text=>'<p class="blank">'+text+'</p>';
 const row=(action,id,title,detail,end)=>'<button class="entry-row" type="button" data-do="'+action+'" data-id="'+h(id)+'"><span><b>'+h(title)+'</b><small>'+h(detail)+'</small></span>'+end+'</button>';
 const metric=(id,name,value,info)=>'<button type="button" class="metric" data-do="jump" data-id="'+id+'"><span>'+icon(id)+name+'</span><strong>'+h(value)+'</strong><small>'+h(info)+'</small></button>';
 const current=x=>!['closed','done','approved','paid'].includes(x.state);
 const statusName={new:'Ново',qualified:'Обработва се',offer:'С оферта',won:'Спечелено',lost:'Загубено'};
 const badge=x=>state(statusName[x.status]||x.status,h(x.status));
 function leadCard(x,files){
  const privacy=x.message?.startsWith('ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)');
  const controls=privacy?btn('lead','Промени етап',x.id,true):x.advance_eur?
   '<p>Аванс '+h(eur(x.advance_eur))+' · '+(x.welcome_state==='sent'?'Писмото е изпратено':'Няма потвърждение за изпратен имейл')+'</p>'+btn('welcome','Съобщение до клиента',x.id):
   (!x.account?btn('advance','Получен аванс',x.id):'')+btn('lead','Промени етап',x.id,true)+btn('fromlead','Подготви оферта',x.id,true);
  const shortcuts=x.account?'<div class="row">'+btn('open','Досие',x.account)+btn('clientProjects','Проекти',x.account,true)+btn('clientDocs','Документи',x.account,true)+btn('clientFinance','Финанси',x.account,true)+btn('clientChat','Чат',x.account,true)+'</div>':'';
  const detail=[service(x),x.support==='9.9'?'Техническа поддръжка':x.support==='19.9'?'Разширена поддръжка':''].filter(Boolean).join(' · ');
  return '<article class="lead-card"><div class="lead-head"><small>№ '+h(x.id.slice(0,12).toUpperCase())+' · '+date(x.created_at)+'</small>'+badge(x)+'</div><h3>'+h(x.name)+'</h3><div class="meta">'+h(detail)+'</div><div class="contacts"><a href="mailto:'+encodeURIComponent(x.email||'').replace('%40','@')+'">'+h(x.email)+'</a>'+(x.phone?'<a href="tel:'+h(x.phone.replace(/[^+0-9]/g,''))+'">'+h(x.phone)+'</a>':'')+'</div><p>'+h(x.message)+'</p>'+(x.source?'<small>Източник: '+h(({direct:'Директно',other:'Друг'})[x.source]||x.source)+'</small>':'')+(x.reason?'<p>'+h(x.reason)+'</p>':'')+'<div class="row">'+controls+files.filter(f=>f.inquiry===x.id).map(f=>btn('infile',f.label,f.id,true)).join('')+'</div>'+shortcuts+'</article>';
 }
 let period=7;
 function trend(inbox){
  const end=Date.parse(today()),counts=Array(period).fill(0);
  for(const x of inbox){
   const day=new Date(x.created_at).toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'});
   const offset=(end-Date.parse(day))/86400000;
   if(offset>=0&&offset<period)counts[period-offset-1]++;
  }
  const max=Math.max(1,...counts);
  const bars=counts.map((n,i)=>{
   const label=new Date(end-(period-1-i)*86400000).toISOString().slice(5,10).split('-').reverse().join('.');
   return '<div title="'+label+' · '+n+'" aria-label="'+label+' · '+n+'"><div class="column"><i style="height:'+n/max*100+'%">'+(period===7?'<b>'+n+'</b>':'')+'</i></div><small>'+(period===7||i%7===0?label:'')+'</small></div>';
  }).join('');
  return '<div class="pane-title"><h3>Получени запитвания</h3><select aria-label="Период" id="desk-period">'+[7,30].map(v=>'<option value="'+v+'" '+(v===period?'selected':'')+'>'+v+' дни</option>').join('')+'</select></div><div class="chart-total">'+counts.reduce((a,b)=>a+b,0)+' <small>общо за периода</small></div><div class="bars">'+bars+'</div>';
 }
 function actionBoard(rows,inbox,clients){
  const name=x=>clients[x.owner]||'Без клиентски профил';
  const followup=rows.filter(x=>x.kind==='note'&&x.meta?.category==='offer-followup');
  const offers=rows.filter(x=>x.kind==='offer'&&!['closed','done','approved','paid','revision'].includes(x.state)&&!inbox.some(l=>l.id===x.meta?.ref&&['won','lost'].includes(l.status)));
  const dueDate=x=>followup.find(n=>n.meta.ref===x.id)?.due||new Date(Date.parse(new Date(x.created_at).toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'})+'T00:00:00Z')+3*86400000).toISOString().slice(0,10);
  const contact=offers.filter(x=>dueDate(x)<=today()).sort((a,b)=>dueDate(a).localeCompare(dueDate(b)));
  const waiting=inbox.filter(x=>['new','qualified'].includes(x.status)&&!x.advance_eur&&['site','shop','logo','redesign','support'].includes(x.service||x.kind)&&!x.message?.startsWith('ИСКАНЕ ЗА ЛИЧНИ ДАННИ (GDPR)')&&!x.message?.startsWith('Помощ с достъпа')&&!rows.some(y=>y.kind==='offer'&&y.meta?.ref===x.id&&!['closed','done'].includes(y.state)));
  const materials=rows.filter(x=>x.kind==='project'&&current(x)&&rows.some(y=>y.kind==='task'&&y.meta?.category==='materials'&&y.meta?.ref===x.id)&&rows.filter(y=>y.kind==='task'&&y.meta?.category==='materials'&&y.meta?.ref===x.id).every(y=>y.state==='done')&&['new','active'].includes(x.state));
  const review=rows.filter(x=>x.kind==='project'&&x.state==='check');
  const finish=rows.filter(x=>x.kind==='project'&&x.state==='approved');
  const payments=rows.filter(x=>['payment','invoice'].includes(x.kind)&&!['done','closed','paid','approved','advance'].includes(x.state)&&(x.state==='due'||x.due&&Date.parse(x.due)-Date.parse(today())<=14*86400000));
  const renewal=rows.filter(x=>['domain','hosting','subscription'].includes(x.kind)&&!['done','closed'].includes(x.state)&&/^\d{4}-\d{2}-\d{2}$/.test(x.meta?.expires||x.due||'')&&Date.parse(x.meta?.expires||x.due)-Date.parse(today())<=30*86400000).sort((a,b)=>(a.meta?.expires||a.due).localeCompare(b.meta?.expires||b.due));
  const tasks=[
   ['Нови запитвания',inbox.filter(x=>x.status==='new'),'readlead',x=>x.name,x=>service(x),null],
   ['Подготви оферта',waiting,'fromlead',x=>x.name,x=>service(x),null],
   ['Проследи офертата',contact,'followup',x=>x.title,x=>name(x)+' · '+date(dueDate(x)),null],
   ['Материалите са предадени',materials,'workitem',x=>x.title,name,null],
   ['Сайтове за клиентско одобрение',review,'workitem',x=>x.title,name,null],
   ['Одобрени сайтове за завършване',finish,'workitem',x=>x.title,name,null],
   ['Плащания за проверка',payments,'workitem',x=>x.title,x=>name(x)+' · '+eur(x.amount),null],
   ['Подновявания до 30 дни',renewal,'workitem',x=>x.title,x=>name(x)+' · '+date(x.meta?.expires||x.due),null]
  ];
  return '<section class="pane desk-action-board" aria-label="За изпълнение"><div class="pane-title"><h3>За изпълнение</h3></div>'+tasks.filter(t=>t[1].length).map(([title,items,act,label,detail])=>'<details class="desk-action-group"><summary>'+h(title)+' <b>'+items.length+'</b></summary>'+items.map(x=>row(act,x.id,label(x),detail(x),state(act==='followup'?'Провери':'Отвори'))).join('')+'</details>').join('')+(tasks.every(t=>!t[1].length)?blank('Няма действия за изпълнение в момента.'):'')+'</section>';
 }
 function overview(rows,inbox,alerts,clients){
  const active=rows.filter(x=>x.kind==='project'&&current(x));
  const pending=inbox.filter(x=>x.status==='new').length;
  const late=alerts.filter(x=>x.due<today()).length;
  const tasks=rows.filter(x=>x.kind==='task'&&current(x)).length;
  const paid=received(rows),agreed=sum(rows,'contract');
  const workload=alerts.slice(0,4).map(x=>row('edit',x.id,x.title,clients[x.owner]||labels[x.kind],state(x.due===today()?'Днес':date(x.due),x.due<today()?'overdue':'qualified'))).join('');
  return '<div class="quick">'+btn('add','+ Нов проект','project')+btn('add','Нова оферта','offer',true)+btn('client','Добави клиент','',true)+'</div>'+
   '<div class="metrics">'+metric('leads','Нови запитвания',pending,'Общо '+inbox.length)+metric('projects','Текущи проекти',active.length,'Отворени задачи: '+tasks)+metric('calendar','Срокове до 30 дни',alerts.length,'Просрочени: '+late)+metric('finance','Постъпления',eur(paid),'По договори: '+eur(agreed))+'</div>'+
   actionBoard(rows,inbox,clients)+'<div class="overview-grid"><section class="pane" id="lead-chart">'+trend(inbox)+'</section>'+
   panel('Предстоящи срокове',btn('jump','Календар','calendar',true),workload||blank('Няма просрочени или предстоящи срокове през следващите 30 дни.'))+
   panel('Последни запитвания',btn('jump','Всички','inbox',true),inbox.slice(0,5).map(x=>row('readlead',x.id,x.name,service(x)+' · '+date(x.created_at),badge(x))).join('')||blank('Все още няма получени запитвания.'))+
   panel('Текущи проекти',btn('jump','Всички','projects',true),active.slice(0,5).map(x=>row('edit',x.id,x.title,clients[x.owner]||'Без клиент',state(states[x.state]||x.state))).join('')||blank('Няма активни проекти. Изберете „Нов проект“, за да започнете.'))+'</div>';
 }
 function setup(tab,inbox){
  const chart=document.getElementById('lead-chart');
  if(chart)chart.onchange=e=>{period=+e.target.value;chart.innerHTML=trend(inbox);chart.querySelector('select').focus({preventScroll:true})};
  const view=document.getElementById('view');
  if(!['leads','clients','projects','docs','requests','finance','plans','cms','archive'].includes(tab))return;
  const items=[...view.querySelectorAll(':scope > article')];
  if(!items.length)return;
  const line=document.createElement('div');line.className='desk-search';
  const label=tab==='leads'?'Име, имейл, телефон или номер':tab==='clients'?'Търси клиент':'Търси в раздела';
  line.innerHTML='<input type="search" autocomplete="off" placeholder="'+label+'" aria-label="'+label+'"><small role="status"></small>';
  items[0].before(line);
  const index=items.map(x=>x.textContent.toLowerCase());
  const filter=()=>{
   const q=line.firstChild.value.toLowerCase().trim();
   items.forEach((item,i)=>item.hidden=!index[i].includes(q));
   const n=items.filter(item=>!item.hidden).length;
   line.lastChild.textContent=n?n+' от '+items.length:'Няма резултати';
  };
  line.oninput=filter;filter();
 }
 return {navigation,overview,setup,leadCard};
};
