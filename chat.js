'use strict';
window.createSiteLabChat=({admin,getToken,h,denied})=>{
 const endpoint='https://ufppcglkodrrgsiwcekh.supabase.co/functions/v1/sitelab-chat';
 const $=id=>document.getElementById(id);
 const drafts=new Map(),controllers=new Set(),marked=new Map(),marking=new Set();
 let pendingWake=false,signalToken='',background=false;
 const signal=window.createChatSignal({authorize:()=>api('signal'),onWake:()=>{pendingWake=true;void poll(true)},onState:connected=>{if(!connected&&user&&!document.hidden)void poll(true)},active:()=>!!user&&!document.hidden});
 const accepted=['image/png','image/jpeg','image/webp','application/pdf'];
 let user=null,epoch=0,threads=[],selected='',root=null,rows=[],more=false,loaded=false,checking=false,sequence=0,olderBusy=false,lastOverview=0,logKey='',errorText='',listReady=false,overviewError=false;
 const time=v=>v?new Date(v).toLocaleTimeString('bg-BG',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Sofia'}):'';
 const day=v=>v?new Date(v).toLocaleDateString('bg-BG',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Sofia'}):'';
 const sort=(a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id);
 const own=x=>admin?x.author!==x.owner:x.author===user?.id;
 const current=()=>threads.find(x=>x.owner===selected);
 const draft=id=>{if(!drafts.has(id))drafts.set(id,{text:'',file:null,pending:null,sending:false,error:''});return drafts.get(id)};
 const alive=(id,session)=>!!user&&epoch===session&&selected===id&&!!root?.isConnected;
 const mounted=()=>!!root?.isConnected;
 function badge(){
  const n=threads.reduce((v,t)=>v+Number(t.unread||0),0);
  for(const b of document.querySelectorAll('[data-do="tab"][data-id="chat"]')){
   b.querySelector('.chat-unread')?.remove();
   if(n){const c=document.createElement('span');c.className='chat-unread';c.textContent=n>99?'99+':String(n);b.append(c)}
   b.setAttribute('aria-label','Чат'+(n?' · '+n+' непрочетени':''));
  }
  document.dispatchEvent(new CustomEvent('sitelab-chat-count',{detail:{unread:n}}));
 }
 async function api(action,p={}){
  const token=getToken();
  if(!token)throw Error('403');
  const controller=new AbortController();controllers.add(controller);
  const timer=setTimeout(()=>controller.abort(),30000);
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',body:JSON.stringify({action,...p,token}),signal:controller.signal});
   if(!res.ok)throw Error(String(res.status));return await res.json()
  }finally{clearTimeout(timer);controllers.delete(controller)}
 }
 const nearBottom=()=>{const l=$('sl-chat-log');return !!l&&l.scrollHeight-l.scrollTop-l.clientHeight<80};
 const bottom=()=>{const l=$('sl-chat-log');if(l)l.scrollTop=l.scrollHeight};
 const jumpState=()=>{const b=$('sl-chat-jump');if(b)b.hidden=nearBottom()||!rows.length};
 function syncList(){
  if(!mounted()||!admin)return;
  const list=$('sl-chat-list'),q=$('sl-chat-search').value.toLocaleLowerCase('bg-BG').trim();
  const matches=threads.filter(t=>[t.label,t.client_number,t.last_body].some(v=>String(v||'').toLocaleLowerCase('bg-BG').includes(q)));
  const html=matches.map(t=>{
   const n=Number(t.unread||0),initial=String(t.label||'?').trim().slice(0,1).toLocaleUpperCase('bg-BG');
   return '<button class="sl-thread" type="button" data-thread="'+h(t.owner)+'" aria-current="'+(selected===t.owner?'true':'false')+'"><span class="sl-avatar">'+h(initial)+'</span><span class="sl-thread-main"><b>'+h(t.label)+'</b><small>'+h(t.client_number||'')+(t.active?'':' · Неактивен')+'</small><span class="sl-thread-preview">'+h(t.last_body||'Няма съобщения')+'</span></span><span class="sl-thread-side"><small>'+h(t.last_at?(day(t.last_at)===day(new Date().toISOString())?time(t.last_at):new Date(t.last_at).toLocaleDateString('bg-BG',{day:'numeric',month:'numeric',timeZone:'Europe/Sofia'})):'')+'</small>'+(n?'<span class="sl-unread">'+(n>99?'99+':n)+'</span>':'')+'</span></button>'
  }).join('')||'<p class="sl-chat-blank">'+(overviewError?'Неуспешно зареждане.':!listReady?'Зареждане на разговорите…':q?'Няма намерени клиенти.':'Няма клиенти.')+'</p>';
  if(list.innerHTML!==html){const scroll=list.scrollTop,focused=document.activeElement?.dataset?.thread;list.innerHTML=html;list.scrollTop=scroll;if(focused)[...list.querySelectorAll('[data-thread]')].find(x=>x.dataset.thread===focused)?.focus({preventScroll:true})}
 }
 function status(){
  if(!mounted())return;
  $('sl-chat-status').textContent=errorText||'';
  const t=current(),c=$('sl-chat-conversation'),blank=$('sl-chat-empty');
  const show=!!selected;
  root.classList.toggle('has-thread',show);
  c.hidden=!show;blank.hidden=show;
  if(!show)return;
  $('sl-chat-name').textContent=admin?(t?.label||'Разговор'):'SiteLab';
  $('sl-chat-subtitle').textContent=admin?[t?.client_number,t?.active===false?'Неактивен клиент':''].filter(Boolean).join(' · '):'Вашият екип';
  $('sl-chat-inactive').hidden=t?.active!==false;
  updateComposer();
 }
 function updateComposer(){
  if(!mounted()||!selected)return;
  const d=draft(selected),inactive=current()?.active===false,disabled=!!d.pending||d.sending||inactive;
  const text=$('sl-chat-text'),file=$('sl-chat-file'),send=$('sl-chat-send');
  if(admin&&$('sl-chat-template'))$('sl-chat-template').disabled=disabled;
  if(text.value!==d.text)text.value=d.text;
  text.disabled=disabled;file.disabled=disabled;$('sl-chat-attach').disabled=disabled;$('sl-chat-remove').disabled=disabled;
  $('sl-chat-file-name').textContent=d.file?.name||'';$('sl-chat-attachment').hidden=!d.file;
  $('sl-chat-send-error').textContent=d.error;
  send.disabled=d.sending||inactive||(!d.text.trim()&&!d.file&&!d.pending);
  send.textContent=d.sending?'Изпращане…':d.pending?'Опитай отново':'Изпрати';
 }
 function message(x){
  const mine=own(x),title=x.title&&x.title!=='Съобщение'?'<div class="sl-message-title">'+h(x.title)+'</div>':'';
  return '<div class="sl-message '+(mine?'mine':'theirs')+'"><div class="sl-message-bubble"><span class="sl-message-author">'+(mine?'Вие':admin?h(current()?.label||'Клиент'):'SiteLab')+'</span>'+title+(x.body?'<div class="sl-message-body">'+h(x.body)+'</div>':'')+(x.meta?.file?'<button type="button" class="sl-message-file" data-do="file" data-id="'+h(x.id)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v6h5 M10 15h6 M13 12v6"/></svg><span>'+h(x.meta.file)+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5 M4 17v4h16v-4"/></svg></button>':'')+'<time datetime="'+h(x.created_at)+'">'+h(time(x.created_at))+'</time></div></div>'
 }
 function renderLog(mode='keep'){
  if(!mounted()||!selected)return;
  const l=$('sl-chat-log'),wasBottom=nearBottom(),oldHeight=l.scrollHeight,oldTop=l.scrollTop;
  const key=JSON.stringify([loaded,more,olderBusy,rows]);
  if(key!==logKey){
   let lastDay='',html=more?'<div class="sl-older"><button type="button" class="light" id="sl-chat-older" '+(olderBusy?'disabled':'')+'>'+(olderBusy?'Зареждане…':'По-стари съобщения')+'</button></div>':'';
   for(const x of rows){const d=day(x.created_at);if(d!==lastDay){html+='<div class="sl-message-day"><span>'+h(d)+'</span></div>';lastDay=d}html+=message(x)}
   if(!rows.length)html='<div class="sl-chat-placeholder">'+(loaded?'Все още няма съобщения. Започнете разговора.':'Зареждане на съобщенията…')+'</div>';
   l.innerHTML=html;logKey=key;
   if(mode==='bottom'||(mode==='keep'&&wasBottom))bottom();
   else if(mode==='older')l.scrollTop=oldTop+l.scrollHeight-oldHeight;
   else l.scrollTop=oldTop;
  }else if(mode==='bottom')bottom();
  jumpState()
 }
 function settled(id,messageId){
  const d=drafts.get(id);
  if(d?.pending?.id===messageId){d.text='';d.file=null;d.pending=null;d.error='';if(selected===id&&mounted()){$('sl-chat-file').value='';updateComposer()}}
 }
 async function mark(){
  const id=selected,session=epoch,last=rows.at(-1);
  if(!mounted()||!user||document.hidden||!last||!nearBottom()||marked.get(id)===last.id||marking.has(id))return;
  marking.add(id);
  try{
   await api('read',{owner:id,id:last.id});
   if(!user||epoch!==session)return;
   marked.set(id,last.id);
   threads=threads.map(t=>t.owner===id&&t.last_id===last.id?{...t,unread:0}:t);badge();syncList()
  }catch{}finally{if(epoch===session){marking.delete(id);if(alive(id,session)&&rows.at(-1)?.id!==last.id)void mark()}}
 }
 async function newest(force=false){
  if(!selected||!mounted()||!user)return;
  const id=selected,session=epoch,seq=++sequence,wasLoaded=loaded;
  const stop=!wasLoaded?(window.SLMotion?.loading(document.getElementById('sl-chat-log'),'Зареждане на съобщения…')||(()=>{})):(()=>{});
  try{
   const d=await api('thread',{owner:id});stop();
   if(!alive(id,session)||sequence!==seq)return;
   const fresh=d.rows||[],byId=new Map(fresh.map(x=>[x.id,x]));
   const overlap=rows.some(x=>byId.has(x.id));
   if(!wasLoaded||!fresh.length||!overlap){rows=fresh;more=d.more}
   else{
    const first=fresh[0];
    const previous=rows.filter(x=>sort(x,first)<0&&!byId.has(x.id));
    rows=[...previous,...fresh];more=previous.length?more:d.more
   }
   for(const x of rows)settled(id,x.id);
   loaded=true;errorText='';
   threads=threads.map(t=>t.owner===id?{...t,active:d.active}:t);
   renderLog(!wasLoaded||force?'bottom':'keep');status();void mark()
  }catch(e){if(alive(id,session)&&sequence===seq){errorText='Неуспешно обновяване на разговора. Ще опитаме отново.';status()}}finally{stop()}
 }
 async function older(){
  if(!more||olderBusy||!rows.length)return;
  const id=selected,session=epoch,before=rows[0].id;
  olderBusy=true;renderLog('keep');
  try{
   const d=await api('thread',{owner:id,before});
   if(!alive(id,session))return;
   const combined=new Map([...d.rows,...rows].map(x=>[x.id,x]));
   rows=[...combined.values()].sort(sort);more=d.more;errorText=''
  }catch{if(alive(id,session))errorText='По-старите съобщения не се заредиха.'}
  finally{if(alive(id,session)){olderBusy=false;renderLog('older');status()}}
 }
 function choose(id){
  if(!user||!mounted())return;
  if(!admin)id=user.id;
  if(selected===id){status();syncList();return}
  selected=id;sequence++;rows=[];more=false;loaded=false;olderBusy=false;logKey='';errorText='';
  if($('sl-chat-file'))$('sl-chat-file').value='';
  status();syncList();
  if(id){renderLog('bottom');void newest(true)}
 }
 async function overview(){
  const session=epoch;
  try{
   const d=await api('overview');
   if(!user||epoch!==session)return;
   const previous=new Map(threads.map(t=>[t.owner,t]));
   const fresh=d.threads||[];
   let incoming=0;
   if(listReady)for(const t of fresh){const old=previous.get(t.owner),n=Number(t.unread||0);if(n>Number(old?.unread||0))incoming+=n-Number(old?.unread||0);else if(n>0&&old?.last_id!==t.last_id&&(admin?t.last_author===t.owner:t.last_author!==user.id))incoming++}
   threads=fresh;listReady=true;overviewError=false;if(!selected)errorText='';badge();
   if(incoming)document.dispatchEvent(new CustomEvent('sitelab-chat-incoming',{detail:{count:incoming}}));
   if(mounted()){
    if(admin&&selected&&!threads.some(t=>t.owner===selected))choose('');
    syncList();status()
   }
  }catch(e){if(!user||epoch!==session)return;overviewError=true;if(e.message==='403'){denied();return}if(mounted()){syncList();if(!selected){errorText='Няма връзка с чата. Ще опитаме отново.';status()}}}
 }
 async function poll(force=false){
  if(!user||(document.hidden&&!background))return;
  if(checking){if(force)pendingWake=true;return}
  const interval=document.hidden?30000:signal.connected()?(mounted()?6000:30000):mounted()?4000:30000;
  if(!force&&!pendingWake&&Date.now()-lastOverview<interval)return;
  pendingWake=false;
  const session=epoch;checking=true;lastOverview=Date.now();
  try{await overview();if(epoch===session&&!document.hidden&&mounted()&&selected&&!olderBusy)await newest()}
  finally{if(epoch===session){checking=false;if(pendingWake&&(!document.hidden||background)){pendingWake=false;void poll(true)}}}
 }
 async function send(){
  if(!selected||!user)return;
  const id=selected,session=epoch,d=draft(id);
  if(d.sending||current()?.active===false||(!d.text.trim()&&!d.file&&!d.pending))return;
  d.sending=true;d.error='';updateComposer();
  try{
   if(!d.pending){const file=d.file?{name:d.file.name,content:await SL.read(d.file)}:undefined;d.pending={owner:id,id:crypto.randomUUID(),body:d.text.trim(),file}}
   if(epoch!==session)return;
   const payload=d.pending,reply=await api('send',payload);
   if(epoch!==session)return;
   settled(id,payload.id);
   if(alive(id,session)){
    sequence++;const all=new Map([...rows,reply.row].map(x=>[x.id,x]));rows=[...all.values()].sort(sort);loaded=true;renderLog('bottom');status();void mark()
   }
   void poll(true)
  }catch(e){
   if(epoch!==session)return;
   d.error=e.message==='429'?'Твърде много съобщения. Опитайте отново след няколко минути.':e.message==='400'||e.message==='413'?'Файлът или съобщението не отговаря на изискванията.':e.message==='403'?'Достъпът е прекратен.':'Изпращането не е потвърдено. Опитайте отново.';
   if(['400','413','403'].includes(e.message))d.pending=null
  }finally{if(epoch===session){d.sending=false;if(alive(id,session))updateComposer()}}
 }
 function attach(file){
  if(!selected||!file)return;
  const d=draft(selected);if(d.pending||d.sending)return;
  if(!accepted.includes(file.type)||file.size>3145728||file.name.length>180||!file.size){d.error='Изберете PNG, JPG, WebP или PDF до 3 MB.';$('sl-chat-file').value='';updateComposer();return}
  d.file=file;d.error='';updateComposer()
 }
 function mount(view,preferred=''){
  if(mounted()){badge();return}
  const wrapper=document.createElement('section');wrapper.className='sl-chat';wrapper.setAttribute('aria-label','Чат');
  wrapper.innerHTML=(admin?'<aside class="sl-chat-sidebar"><div class="sl-chat-side-head"><h2>Чат</h2><input id="sl-chat-search" type="search" placeholder="Търси клиент" autocomplete="off" aria-label="Търси клиент"></div><div id="sl-chat-list" class="sl-chat-list"></div></aside>':'')+
   '<div class="sl-chat-main"><div id="sl-chat-empty" class="sl-chat-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v13H9l-6 4z M7 9h10 M7 13h6"/></svg><h2>Изберете разговор</h2><p>Изберете клиент от списъка.</p></div><section id="sl-chat-conversation" class="sl-conversation" hidden><div class="sl-chat-top">'+(admin?'<button type="button" class="light sl-chat-back" id="sl-chat-back" aria-label="Назад към разговорите"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>':'')+'<div class="sl-chat-person"><b id="sl-chat-name"></b><small id="sl-chat-subtitle"></small></div><button type="button" id="sl-chat-refresh" class="light sl-chat-icon" aria-label="Обнови разговора"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6v5h-5 M20 11a8 8 0 1 0-2 7"/></svg></button></div><div id="sl-chat-log" class="sl-chat-log" role="log" aria-label="Съобщения" aria-live="polite"></div><button type="button" id="sl-chat-jump" class="light sl-chat-jump" hidden>Към последното съобщение ↓</button><p id="sl-chat-inactive" class="sl-chat-notice" hidden>Достъпът на клиента е спрян. Историята е запазена.</p><form id="sl-chat-form" class="sl-chat-composer">'+(admin?'<label class="sl-template-label"><span>Готов отговор</span><select id="sl-chat-template" aria-label="Готов отговор"><option value="">Избери шаблон</option><option value="materials">Получени материали</option><option value="review">Готов за преглед</option><option value="photos">Нужни снимки</option><option value="advance">Очакван аванс</option><option value="payment">Окончателно плащане</option><option value="published">Публикуван сайт</option></select></label>':'')+'<div id="sl-chat-attachment" class="sl-attachment" hidden><span id="sl-chat-file-name"></span><button type="button" id="sl-chat-remove" class="light" aria-label="Премахни файла">×</button></div><div class="sl-compose-row"><input id="sl-chat-file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" hidden><button type="button" class="light sl-chat-icon" id="sl-chat-attach" aria-label="Прикачи файл" title="Снимка или PDF до 3 MB"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 13 7-7a4 4 0 0 1 6 6l-9 9a6 6 0 0 1-8-8l9-9 M8 13a2 2 0 0 0 3 3l7-7"/></svg></button><textarea id="sl-chat-text" aria-label="Съобщение" placeholder="Напишете съобщение…" maxlength="10000" rows="2"></textarea><button type="submit" id="sl-chat-send">Изпрати</button></div><p id="sl-chat-send-error" class="sl-send-error" role="alert"></p></form></section><p id="sl-chat-status" role="status" class="sl-chat-status"></p></div>';
  view.replaceChildren(wrapper);root=wrapper;
  if(admin){
   const templates={materials:'Получихме материалите. Ще ги прегледаме и ще ви пишем, ако е необходимо нещо допълнително.',review:'Визията е готова за преглед. Можете да ни изпратите коментарите си през клиентския панел.',photos:'За да продължим, са ни необходими допълнителни снимки. Можете да ги прикачите тук.',advance:'Очакваме авансовото плащане според договорените условия, за да започнем изработката.',payment:'Очакваме окончателното плащане според договорените условия преди публикуване.',published:'Сайтът е публикуван. Можете да го прегледате и да се свържете с нас при въпроси.'};
   $('sl-chat-template').onchange=e=>{const value=templates[e.target.value];e.target.value='';if(!selected||!value)return;const d=draft(selected);if(d.pending||d.sending||current()?.active===false)return;d.text=(d.text?d.text+'\n\n':'')+value;d.text=d.text.slice(0,10000);d.error='';updateComposer();$('sl-chat-text').focus()};
   $('sl-chat-search').oninput=syncList;
   $('sl-chat-list').onclick=e=>{const b=e.target.closest('[data-thread]');if(b)choose(b.dataset.thread)};
   $('sl-chat-back').onclick=()=>choose('')
  }
  $('sl-chat-refresh').onclick=()=>{void poll(true)};
  $('sl-chat-jump').onclick=()=>{bottom();jumpState();void mark()};
  $('sl-chat-log').onscroll=()=>{jumpState();if(nearBottom())void mark()};
  $('sl-chat-log').onclick=e=>{if(e.target.closest('#sl-chat-older'))void older()};
  $('sl-chat-text').oninput=e=>{if(selected){const d=draft(selected);d.text=e.target.value;d.error='';updateComposer()}};
  $('sl-chat-text').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&(e.ctrlKey||e.metaKey||window.matchMedia('(hover: hover) and (pointer: fine)').matches)){e.preventDefault();void send()}};
  $('sl-chat-file').onchange=e=>attach(e.target.files[0]);
  $('sl-chat-attach').onclick=()=>$('sl-chat-file').click();
  $('sl-chat-remove').onclick=()=>{if(selected){const d=draft(selected);if(!d.pending&&!d.sending){d.file=null;d.error='';$('sl-chat-file').value='';updateComposer()}}};
  $('sl-chat-form').onsubmit=e=>{e.preventDefault();void send()};
  const previous=selected;
  selected='';choose(admin?(preferred||previous||''):user.id);syncList();status();badge();void poll(true)
 }
 function leave(){if(root){sequence++;root=null;rows=[];loaded=false;more=false;olderBusy=false;logKey=''}}
 function clear(){
  epoch++;sequence++;user=null;background=false;signal.stop();signalToken='';pendingWake=false;for(const c of controllers)c.abort();controllers.clear();
  user=null;root=null;threads=[];selected='';rows=[];more=false;loaded=false;checking=false;olderBusy=false;lastOverview=0;logKey='';errorText='';listReady=false;overviewError=false;drafts.clear();marked.clear();marking.clear();badge()
 }
 function startSignal(){if(!user||document.hidden)return;const t=getToken();if(t!==signalToken){signalToken=t;signal.start(t)}}
 function start(account){if(user?.id===account.id){user=account;startSignal();badge();return}clear();user=account;startSignal();void poll(true)}
 setInterval(()=>{startSignal();void poll()},2000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){signalToken='';signal.stop()}else{startSignal();void poll(true);void mark()}});
 return {mount,mounted,leave,clear,start,badge,choose,setBackground:value=>{background=!!value;if(background)void poll(true)}}
};