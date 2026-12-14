"use strict";const $=id=>document.getElementById(id);
if(location.pathname.endsWith("/index.html")){try{history.replaceState(history.state,"",location.pathname.slice(0,-10)+location.search+location.hash)}catch{}}
const menu=$("menu"),nav=$("nav");if(menu&&nav){const set=open=>{nav.classList.toggle("open",open);menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Затвори менюто":"Отвори менюто")};const close=()=>set(false);menu.addEventListener("click",()=>set(menu.getAttribute("aria-expanded")!=="true"));document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){close();menu.focus()}});nav.addEventListener("click",e=>{if(e.target.closest("a"))close()});document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))close()});window.addEventListener("resize",()=>{if(getComputedStyle(menu).display==='none')close()});window.addEventListener("pagehide",close);window.addEventListener("pageshow",close)}
const money=n=>new Intl.NumberFormat("bg-BG",{style:"currency",currency:"EUR"}).format(n);if($("package")){const ids=["package","maintenance","domain","hosting"];const value=id=>{const n=Number($(id).value);return Number.isFinite(n)?Math.min(10000,Math.max(0,n)):0};const calc=()=>{const b=value("package"),m=value("maintenance")*12,e=value("domain")+value("hosting");$("build").textContent=money(b);$("supporttotal").textContent=money(m);$("external").textContent=money(e);$("total").textContent=money(b+m+e);$("renew").textContent=money(m+e);$("calc-link").href="../kontakti/?paket="+({99:"start",199:"business",299:"catalog"}[b]||"start")+"&support="+encodeURIComponent($("maintenance").value)};ids.forEach(id=>{ $(id).addEventListener("input",calc);$(id).addEventListener("change",calc)});window.addEventListener("pageshow",()=>{calc();requestAnimationFrame(calc)});calc()}if($("request")){$("request").querySelector("button[type=submit]").disabled=false;const p=new URLSearchParams(location.search);if(["start","business","catalog","support","other"].includes(p.get("paket")))$("chosen").value=p.get("paket");if(["0","9.9","19.9"].includes(p.get("support")))$("support").value=p.get("support");$("request").addEventListener("submit",e=>{e.preventDefault();const label=id=>$(id).selectedOptions[0].textContent;$("draft").value=[($("request-kind")?.value==="demo"?"Заявка за предварителна визия":$("request-kind")?.value==="audit"?"Заявка за технически преглед":$("chosen").value==="support"?"Запитване за поддръжка на сайт":"Запитване за изработка на сайт"),"Име / Фирма: "+$("name").value.trim(),"Имейл: "+$("email").value.trim(),"Телефон: "+($("tel").value.trim()||"—"),"Пакет: "+label("chosen"),"Поддръжка: "+label("support"),"","Описание:",$("message").value.trim()].join("\n");$("result").hidden=false;$("status").textContent="Запитването е подготвено локално. Не е изпратено.";$("draft").focus()});$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("draft").value);$("status").textContent="Копирано."}catch{$("draft").select();$("status").textContent="Копирайте маркирания текст ръчно."}});$("download").addEventListener("click",()=>{const u=URL.createObjectURL(new Blob([$("draft").value],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="webstudio-zapitvane.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})}

/* Mobile: highlight the service nearest the viewport centre, without moving layout. */
(function mobileServiceHighlight(){
  const cards=Array.from(document.querySelectorAll(".service-overview .service-tile"));
  if(!cards.length||typeof window.matchMedia!=="function")return;
  const mobile=window.matchMedia("(max-width: 680px) and (hover: none)");
  let frame=0,active=null;
  function select(card){
    if(active===card)return;
    if(active)active.classList.remove("is-scroll-active");
    active=card;
    if(active)active.classList.add("is-scroll-active");
  }
  function update(){
    frame=0;
    if(!mobile.matches){select(null);return;}
    const height=window.innerHeight;
    if(!height){select(null);return;}
    const center=height*.5;
    let best=null, distance=Infinity;
    for(const card of cards){
      const rect=card.getBoundingClientRect();
      if(rect.bottom<=height*.27||rect.top>=height*.73||rect.height<=0)continue;
      const d=Math.abs((rect.top+rect.bottom)/2-center);
      if(d<distance){distance=d;best=card;}
    }
    select(best);
  }
  function schedule(){
    if(!mobile.matches){select(null);return;}
    if(!frame)frame=window.requestAnimationFrame(update);
  }
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule,{passive:true});
  window.addEventListener("pageshow",schedule);
  window.addEventListener("pagehide",()=>{if(frame)window.cancelAnimationFrame(frame);frame=0;select(null);});
  if(mobile.addEventListener)mobile.addEventListener("change",schedule);
  else if(mobile.addListener)mobile.addListener(schedule);
  schedule();
})();

/* Accessible service submenu, compact sticky header and non-blocking reveal. */
(()=>{const n=document.getElementById("nav"),header=document.querySelector("header");if(n){const original=[...n.children].find(a=>a.tagName==="A"&&a.textContent.trim()==="Услуги");if(original){const root=new URL("../",new URL(original.href)),details=document.createElement("details");details.className="service-menu";const summary=document.createElement("summary");summary.textContent="Услуги";details.append(summary);const list=document.createElement("div");list.className="service-menu-list";for(const [path,name] of [["uslugi/","Всички услуги"],["uslugi/katalog/","Продуктови каталози"],["poddrazhka/","Поддръжка"],["branshove/","Сайтове по браншове"],["konfigurator/","Конфигуратор"],["audit/","Проверка на сайт"],["domein/","Проверка на домейн"]]){const a=document.createElement("a");a.href=new URL(path,root).href;const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.7");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");const line=document.createElementNS("http://www.w3.org/2000/svg","path");const shapes={"uslugi/":"M3 5h18v14H3z M3 9h18 M7 13h7","uslugi/katalog/":"M3 4h7v7H3z M14 4h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z","poddrazhka/":"M12 3 21 7v5c0 5-4 8-9 10-5-2-9-5-9-10V7z M8 12l3 3 5-6","branshove/":"M4 21V8h7v13 M13 21V3h7v18 M2 21h20","konfigurator/":"M4 5h16M4 12h16M4 19h16 M8 3v4 M15 10v4 M10 17v4","audit/":"M3 19V5h18 M6 16l5-6 4 3 6-7","domein/":"M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M2 12h20 M12 2c-5 5-5 15 0 20 M12 2c5 5 5 15 0 20"};line.setAttribute("d",shapes[path]||shapes["uslugi/"]);svg.append(line);a.append(svg,document.createTextNode(name));list.append(a);}details.append(list);original.replaceWith(details);document.addEventListener("click",e=>{if(!details.contains(e.target))details.open=false});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&details.open){details.open=false;summary.focus()}});window.addEventListener("pagehide",()=>{details.open=false});window.addEventListener("pageshow",()=>{details.open=false});document.getElementById("menu")?.addEventListener("click",()=>{if(document.getElementById("menu").getAttribute("aria-expanded")==="false")details.open=false;});}}if(header){let pending=false;const update=()=>{pending=false;header.classList.toggle("compact",window.scrollY>100)};window.addEventListener("scroll",()=>{if(!pending){pending=true;requestAnimationFrame(update)}},{passive:true});update();}if("IntersectionObserver" in window&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add("entered");observer.unobserve(entry.target)}}},{threshold:.12});document.querySelectorAll(".real-project .project-cover,.service-editorial .service-visual,.tool-link,.case-photo").forEach(el=>observer.observe(el));}})();
