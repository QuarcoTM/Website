"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const extras={"lang":{"name":"Допълнителен език","price":15},"booking":{"name":"Система за записване на часове","price":25},"blog":{"name":"Блог или новини","price":15},"logo":{"name":"Изработка на лого","price":10},"business":{"name":"Настройка на Google Business","price":10},"analytics":{"name":"Статистика за посещенията (Google Analytics 4)","price":10},"calculator":{"name":"Интерактивен калкулатор","price":15},"admin":{"name":"Административен панел","price":10},"page":{"name":"Допълнителни страници","price":5}};
 const packs={start:99,business:199,catalog:299};
 const included={start:"Старт включва адаптивен едностраничен сайт, базово SEO и контакти. Административният панел е по избор.",business:"Бизнес включва административен панел за текстове, снимки, услуги и цени.",catalog:"Каталог включва административен панел за продукти, категории, цени и съдържание."};
 const money=n=>new Intl.NumberFormat("bg-BG",{style:"currency",currency:"EUR"}).format(n);
 const isExtra=(id,base)=>Object.prototype.hasOwnProperty.call(extras,id)&&(id!=="admin"||base==="start")&&(id!=="page"||["business","catalog"].includes(base));
 const pageCount=v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=1&&n<=Math.floor((Number.MAX_SAFE_INTEGER-1000)/extras.page.price)?n:null;};
 let p=new URLSearchParams(location.search);
 if($("site-config")&&!location.search){
  try{const item=JSON.parse(localStorage.getItem('sitelab:config'));if(item&&Date.now()-item.time<2592000000)p=new URLSearchParams(item.query);else localStorage.removeItem('sitelab:config')}catch{}
 }
 const context=params=>{
  for(const key of ['project','bransh','vid','service','domain','hosting']){
   const v=p.get(key);
   if(v&&/^[a-z0-9.-]{1,40}$/.test(v)&&v!=='undefined')params.set(key,v)
  }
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
  const calc=()=>{
   const base=config.querySelector('input[name=base]:checked')?.value||"start";
   const single=base==="start";
   if($("cfg-included"))$("cfg-included").textContent=included[base];
   $("cfg-admin-option").hidden=!single;admin.disabled=!single;if(!single)admin.checked=false;
   $("cfg-pages-option").hidden=single;pages.disabled=single;if(single)pages.checked=false;
   const pageSelected=!single&&pages.checked;
   $("cfg-pages-details").hidden=!pageSelected;quantity.disabled=!pageSelected;quantity.required=pageSelected;
   const qty=pageSelected?pageCount(quantity.value):0;
   const valid=!pageSelected||qty!==null;
   quantity.setCustomValidity(valid?"":"Въведете положителен цял брой страници.");
   const ids=[...config.querySelectorAll('input[name=extra]:checked')].map(x=>x.value).filter(x=>isExtra(x,base));
   const add=sumExtras(ids,qty??0);
   const support=safeSupport($("config-support").value);
   $("cfg-package-label").textContent="Основен пакет – "+names[base];
   renderItems($("cfg-extra-list"),valid?ids.map(id=>extraLine(id,qty)):["Въведете валиден брой страници."]);
   $("cfg-page-subtotal").textContent=valid?money((qty??0)*extras.page.price):"—";
   $("cfg-base").textContent=money(packs[base]);$("cfg-extra").textContent=valid?money(add):"—";
   $("cfg-total").textContent=valid?money(packs[base]+add):"—";$("cfg-month").textContent=money(Number(support));
   if(valid){
    const time={start:"3–5",business:"7–10",catalog:"10–15"}[base];
    $("cfg-included").textContent+=" Срок около "+time+" работни дни след получаване на материалите.";
    if(p.has("domain")&&p.has("hosting")){
     const extra=["domain","hosting"].reduce((t,k)=>t+Math.min(10000,Math.max(0,Number(p.get(k))||0)),0);
     if(!$("year-estimate")){const note=document.createElement("p");note.id="year-estimate";note.className="fine";request.before(note)}
     $("year-estimate").textContent="За първата година с поддръжка, домейн и хостинг по зададените стойности: "+money(packs[base]+add+12*Number(support)+extra);
    }
    const params=new URLSearchParams({paket:base,support,extras:ids.join(",")});if(pageSelected)params.set("pages",String(qty));context(params);try{history.replaceState(history.state,"",location.pathname+"?"+params.toString());}catch{}params.set("configured","1");request.href="../kontakti/?"+params;request.removeAttribute("aria-disabled");}
   else{$("year-estimate")?.remove();request.removeAttribute("href");request.setAttribute("aria-disabled","true");}
  };
  config.addEventListener("input",calc);config.addEventListener("change",calc);config.addEventListener("submit",e=>e.preventDefault());
  request.addEventListener("click",e=>{if(request.getAttribute("aria-disabled")==="true"){e.preventDefault();quantity.reportValidity();}});
  window.addEventListener("pageshow",calc);calc();
 }
 if($("request-kind")){
  const kind=$("request-kind");
  if(p.get("vid")==="demo"){kind.value="demo";if(!p.has("paket"))$("chosen").value="other";}
  const base=p.get("paket"),qty=pageCount(p.get("pages")),support=safeSupport(p.get("support"));
  const ids=extraIds(p,base);
  const configured=p.get("configured")==="1"&&validBase(base);
  if(configured){
   $("chosen").value=base;$("support").value=support;
   $("request-config-summary").hidden=false;$("configured-steps").hidden=false;
   $("request-kind-field").hidden=true;$("request-package-fields").hidden=true;
   $("request-intro").textContent="Проверете избраните функционалности и оставете данни за контакт.";
   $("request-config-package").textContent="Пакет "+names[base]+" — "+money(packs[base]);
   const lines=ids.map(id=>extraLine(id,qty));
   renderItems($("request-config-items"),lines);
   const total=money(packs[base]+sumExtras(ids,qty??0)),monthly=money(Number(support));
   $("request-config-total").textContent=total;$("request-config-month").textContent=monthly;
   $("request-config-text").textContent=["Конфигурация: "+names[base],...lines,"Ориентировъчна цена за изработка: "+total,"Поддръжка: "+supportNames[support]+" — "+monthly+"/месец"].join("\n");
   const params=new URLSearchParams({paket:base,support,extras:ids.join(",")});if(ids.includes("page"))params.set("pages",String(qty));
   $("request-config-edit").href="../konfigurator/?"+context(params);
   $("message").maxLength=3000;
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