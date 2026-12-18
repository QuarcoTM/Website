"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const packs={},extras={};
 function prices(){
  for(const k of ['start','business','catalog'])packs[k]=SL.r[k];
  for(const k of SL.extras){const id=k==='google'?'business':k;extras[id]={name:SL.labels[k],price:SL.r[k]}}
 }
 prices();window.addEventListener('rates',prices);
 const included={start:"Старт включва една страница с базово SEO и контакти без форма за запитване. Административният панел е по избор.",business:"Бизнес включва до 5 основни страници, контактна форма и административен панел.",catalog:"Каталог включва до 5 основни страници, административен панел и въвеждане на до 20 продукта. За повече продукти правим индивидуална оферта. Кошницата и онлайн плащанията са отделна услуга."};
 const money=n=>new Intl.NumberFormat("bg-BG",{style:"currency",currency:"EUR"}).format(n);
 const isExtra=(id,base)=>Object.prototype.hasOwnProperty.call(extras,id)&&(id!=="admin"||base==="start")&&(id!=="page"||["business","catalog"].includes(base));
 const pageCount=v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=1&&n<=Math.floor((Number.MAX_SAFE_INTEGER-1000)/extras.page.price)?n:null;};
 let p=new URLSearchParams(location.search);
 if($("site-config")&&!location.search){
  try{const item=JSON.parse(localStorage.getItem('sitelab:config'));if(item&&Date.now()-item.time<2592000000)p=new URLSearchParams(item.query);else localStorage.removeItem('sitelab:config')}catch{}
 }
 const context=params=>{
  for(const key of ['project','bransh','vid','service','goal','style']){
   const v=p.get(key);
   if(v&&/^[a-z0-9.-]{1,40}$/.test(v)&&v!=='undefined')params.set(key,v)
  }
  const palette=(p.get("palette")||"").trim().slice(0,80);
  if(palette)params.set("palette",palette);
  return params
 };
 if($("request")){
  if(["start","business","catalog","support","other"].includes(p.get("paket")))$("chosen").value=p.get("paket");
  if(["0","9.9","19.9"].includes(p.get("support")))$("support").value=p.get("support");
 }
 const names={start:"Старт",business:"Бизнес",catalog:"Каталог"};
 const supportNames={"0":"Без абонамент","9.9":"Техническа поддръжка","19.9":"Разширена поддръжка"};
 const validBase=v=>Object.prototype.hasOwnProperty.call(packs,v);
 const safeSupport=v=>Object.prototype.hasOwnProperty.call(supportNames,v)?v:"0";
 const extraIds=(params,base)=>{const qty=pageCount(params.get("pages"));return (params.get("extras")||"").split(",").filter((id,i,a)=>isExtra(id,base)&&a.indexOf(id)===i&&(id!=="page"||qty!==null));};
 const extraLine=(id,qty)=>extras[id].name+(id==="page"?" × "+qty:"")+" — "+money(extras[id].price*(id==="page"?qty:1));
 const sumExtras=(ids,qty)=>ids.reduce((sum,id)=>sum+extras[id].price*(id==="page"?qty:1),0);
 const renderItems=(node,lines)=>{if(!node)return;node.replaceChildren(...(lines.length?lines:["Няма избрани допълнения"]).map(line=>{const li=document.createElement("li");li.textContent=line;return li;}));};
 const config=$("site-config");
 if(config){
  const admin=$("cfg-admin"),pages=$("cfg-pages"),quantity=$("cfg-page-count"),request=$("cfg-request");
  const initial=validBase(p.get("paket"))?p.get("paket"):"start";
  for(const input of config.querySelectorAll('input[name="base"]'))input.checked=input.value===initial;
  const initialExtras=extraIds(p,initial);
  for(const input of config.querySelectorAll('input[name="extra"]'))input.checked=initialExtras.includes(input.value);
  if(initialExtras.includes("page"))quantity.value=String(pageCount(p.get("pages")));
  $("config-support").value=safeSupport(p.get("support"));
  SL.install(config,p);
  const style=$('visual-style'),advisor=$('package-advisor'),sector=$('sector'),goal=$('goal');
  if(Object.hasOwn(SL.styles,p.get('style'))){
   style.value=p.get('style');
   $('preferences').open=true;
  }
  const download=$('download-estimate');
  download.hidden=false;
  download.onclick=async()=>{
   if(!config.reportValidity()||!request.hasAttribute('href'))return;
   download.disabled=true;
   $('estimate-error').textContent='';
   const line=id=>$(id).innerText.trim();
   const body=[line('cfg-package-label')+' — '+line('cfg-base'),line('cfg-extra-list'),
    'Поддръжка на месец — '+line('cfg-month'),line('year-estimate')].join('\n');
   try{
    await window.downloadOffer({estimate:true,id:'estimate',title:'Конфигурация на сайт',body,
     meta:{items:'Подгответе информация за дейността, снимки, текстове и лого, ако имате. Домейн, хостинг, външни лицензи и преводи се заплащат отделно. Потвърждаваме обхвата и цената преди договор.'}},
     Object.hasOwn(window.siteLab.sectorNames,p.get('bransh'))?window.siteLab.sectorNames[p.get('bransh')]:'',line('cfg-total'),new Date().toLocaleDateString('bg-BG'));
   }catch{$('estimate-error').textContent='PDF файлът не се създаде. Опитайте отново.'}
   finally{download.disabled=false}
  };
  function setupAdvisor(){
   const sectors=window.siteLab.sectorNames;
   for(const [key,name] of Object.entries(sectors))sector.add(new Option(name,key));
   if(Object.hasOwn(sectors,p.get('bransh')))sector.value=p.get('bransh');
   const defaults={restoranti:'calls',saloni:'booking',avtoservizi:'booking',stroitelstvo:'contact',magazini:'products','mestni-uslugi':'calls'};
   goal.value=Object.hasOwn(SL.goals,p.get('goal'))?p.get('goal'):defaults[sector.value]||'calls';
   const plans={
    calls:['start','една страница с услуги, карта и телефон за контакт'],
    contact:['business','форма за запитване и панел за редактиране на съдържанието'],
    booking:['start','една страница със система за записване на часове'],
    products:['catalog','категории, търсене и филтри за продукти без плащане онлайн']
   };
   function recommend(){
    const plan=plans[goal.value];
    $('apply-plan').hidden=!plan;
    $('shop-link').hidden=!!plan;
    $('shop-link').href='../zapitvane/?service=shop'+(sector.value?'&bransh='+sector.value:'');
    $('advice').textContent=plan?names[plan[0]]+' — '+plan[1]+'. От '+money(SL.r[plan[0]]+(goal.value==='booking'?SL.r.booking:0))+'.':'За плащания онлайн е необходима индивидуална оферта. Уточняваме доставките и начините на плащане.';
   }
   sector.onchange=()=>{goal.value=defaults[sector.value]||'calls';recommend()};
   goal.onchange=recommend;
   window.addEventListener('rates',recommend);
   recommend();
   $('apply-plan').onclick=()=>{
    const [base]=plans[goal.value];
    if(sector.value)p.set('bransh',sector.value);else p.delete('bransh');
    p.set('goal',goal.value);
    config.querySelector('[name=base][value='+base+']').checked=true;
    for(const input of config.querySelectorAll('[name=extra]'))input.checked=goal.value==='booking'&&input.value==='booking';
    config.dispatchEvent(new Event('change',{bubbles:true}));
    advisor.open=false;
    config.querySelector('[name=base]:checked').focus();
   };
  }
  document.addEventListener('DOMContentLoaded',setupAdvisor,{once:true});
  const calc=(event)=>{
   if(advisor.contains(event?.target||null))return;
   if(style.value)p.set('style',style.value);else p.delete('style');
   const motion=event?.type==='input'||event?.type==='change';
   const show=(id,on,animate=motion)=>window.SLMotion?window.SLMotion.setShown($(id),on,animate):($(id).hidden=!on);
   p.set("palette",$("preferred-color").value.trim());

   const base=config.querySelector('input[name=base]:checked')?.value||"start";
   const single=base==="start";
   if($("cfg-included"))$("cfg-included").textContent=included[base];
   show("cfg-admin-option",single);admin.disabled=!single;if(!single)admin.checked=false;
   pages.disabled=single;if(single)pages.checked=false;
   const pageSelected=!single&&pages.checked;
   // Collapse the parent on package changes; do not animate its nested field independently.
   const parentWasHidden=$("cfg-pages-option").hidden;
   if(!single&&parentWasHidden)show("cfg-pages-details",pageSelected,false);
   show("cfg-pages-option",!single);
   if(!single&&!parentWasHidden)show("cfg-pages-details",pageSelected);
   if(single){
    const parent=$("cfg-pages-option");
    if(parent.hidden)show("cfg-pages-details",false,false);
    else{const finish=()=>{if(config.querySelector('input[name=base]:checked')?.value==='start')show("cfg-pages-details",false,false)};setTimeout(finish,300)}
   }
   quantity.disabled=!pageSelected;quantity.required=pageSelected;
   const qty=pageSelected?pageCount(quantity.value):0;
   const valid=!pageSelected||qty!==null;
   download.disabled=!valid;
   quantity.setCustomValidity(valid?"":"Въведете положителен цял брой страници.");
   const ids=[...config.querySelectorAll('input[name=extra]:checked')].map(x=>x.value).filter(x=>isExtra(x,base));
   const add=sumExtras(ids,qty??0);
   const support=safeSupport($("config-support").value);
   $("cfg-package-label").textContent="Основен пакет – "+names[base];
   renderItems($("cfg-extra-list"),valid?ids.map(id=>extraLine(id,qty)):["Въведете валиден брой страници."]);
   $("cfg-page-subtotal").textContent=valid?money((qty??0)*extras.page.price):"—";
   $("cfg-base").textContent=money(packs[base]);$("cfg-extra").textContent=valid?money(add):"—";
   $("cfg-total").textContent=valid?money(packs[base]+add):"—";$("cfg-month").textContent=money(SL.month(support));
   if(valid){
    SL.annual(request.parentElement,p,packs[base]+add,support,ids,base,qty);
    const params=new URLSearchParams({paket:base,support,extras:ids.join(",")});if(pageSelected)params.set("pages",String(qty));context(params);try{history.replaceState(history.state,"",location.pathname+"?"+params.toString());}catch{}params.set("configured","1");request.href="../zapitvane/?"+params;request.removeAttribute("aria-disabled");}
   else{$("year-estimate")?.remove();request.removeAttribute("href");request.setAttribute("aria-disabled","true");}
  };
  config.addEventListener("input",calc);config.addEventListener("change",calc);config.addEventListener("submit",e=>e.preventDefault());
  request.addEventListener("click",e=>{if(request.getAttribute("aria-disabled")==="true"){e.preventDefault();config.reportValidity();}});
  window.addEventListener("rates",calc);window.addEventListener("pageshow",calc);calc();
 }
 if($("request-kind")){
  const kind=$("request-kind");
  if(p.get("vid")==="demo"){kind.value="demo";if(!p.has("paket"))$("chosen").value="other";}
  const base=p.get("paket"),qty=pageCount(p.get("pages")),support=safeSupport(p.get("support"));
  const ids=extraIds(p,base);
  const configured=p.get("configured")==="1"&&validBase(base);
  if(configured){
   function summary(){
   $("chosen").value=base;$("support").value=support;
   $("request-config-summary").hidden=false;$("configured-steps").hidden=false;
   $("request-kind-field").hidden=true;$("request-package-fields").hidden=true;
   $("request-intro").textContent="Проверете избраните функционалности и оставете данни за контакт.";
   $("request-config-package").textContent="Пакет "+names[base]+" — "+money(packs[base]);
   const lines=ids.map(id=>extraLine(id,qty));
   renderItems($("request-config-items"),lines);
   const total=money(packs[base]+sumExtras(ids,qty??0)),monthly=money(SL.month(support));
   $("request-config-total").textContent=total;$("request-config-month").textContent=monthly;
   $("request-config-text").textContent=["Конфигурация: "+names[base],...lines,"Ориентировъчна цена за изработка: "+total,"Поддръжка: "+supportNames[support]+" — "+monthly+"/месец"].join("\n");
   const params=new URLSearchParams({paket:base,support,extras:ids.join(",")});if(ids.includes("page"))params.set("pages",String(qty));
   $("request-config-edit").href="../konfigurator/?"+context(params);
   $("message").maxLength=3000;
   SL.annual($("request-config-summary"),p,packs[base]+sumExtras(ids,qty??0),support,ids,base,qty);
   $("request-config-text").textContent+="\n"+$("year-estimate").innerText;
   } summary();window.addEventListener("rates",summary);

  }else{
   const link=$("request-config-link");
   const updateLink=()=>{const chosen=$("chosen").value;const params=new URLSearchParams({support:safeSupport($("support").value)});if(validBase(chosen))params.set("paket",chosen);link.href="../konfigurator/?"+context(params);};
   $("chosen").addEventListener("change",updateLink);$("support").addEventListener("change",updateLink);updateLink();
   const sector=p.get("bransh"),url=p.get("site"),text=[];
   if(kind.value==="demo")$("message").placeholder="Име на бизнеса, дейност и предпочитан стил";
   
   if(url&&url.length<=500)text.push("Сайт: "+url);
   if(ids.length)text.push("Допълнения: "+ids.map(id=>extraLine(id,qty)).join(", "));
   if(text.length&&!$("message").value)$("message").value=text.join("\n")+"\n";
  }
 }
})();