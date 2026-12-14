"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const extras={"lang":{"name":"Допълнителен език","price":15},"booking":{"name":"Система за записване на часове","price":25},"blog":{"name":"Блог или новини","price":15},"logo":{"name":"Изработка на лого","price":10},"business":{"name":"Настройка на Google Business","price":10},"analytics":{"name":"Статистика за посещенията (Google Analytics 4)","price":10},"calculator":{"name":"Интерактивен калкулатор","price":15},"admin":{"name":"Административен панел","price":10},"page":{"name":"Допълнителни страници","price":5}};
 const packs={start:99,business:199,catalog:299};
 const included={start:"Старт включва адаптивен едностраничен сайт, базово SEO и контакти. Административният панел е по избор.",business:"Бизнес включва административен панел за текстове, снимки, услуги и цени.",catalog:"Каталог включва административен панел за продукти, категории, цени и съдържание."};
 const money=n=>new Intl.NumberFormat("bg-BG",{style:"currency",currency:"EUR"}).format(n);
 const isExtra=(id,base)=>Object.prototype.hasOwnProperty.call(extras,id)&&(id!=="admin"||base==="start")&&(id!=="page"||["business","catalog"].includes(base));
 const pageCount=v=>{const n=Number(v);return Number.isSafeInteger(n)&&n>=1&&n<=Math.floor((Number.MAX_SAFE_INTEGER-1000)/extras.page.price)?n:null;};
 const config=$("site-config");
 if(config){
  const admin=$("cfg-admin"),pages=$("cfg-pages"),quantity=$("cfg-page-count"),request=$("cfg-request");
  const calc=()=>{
   const base=config.querySelector('input[name=base]:checked')?.value||"start";
   const single=base==="start";
   if($("cfg-included"))$("cfg-included").textContent=included[base]+" Настройката на фирмен имейл е включена.";
   $("cfg-admin-option").hidden=!single;admin.disabled=!single;if(!single)admin.checked=false;
   $("cfg-pages-option").hidden=single;pages.disabled=single;if(single)pages.checked=false;
   const pageSelected=!single&&pages.checked;
   $("cfg-pages-details").hidden=!pageSelected;quantity.disabled=!pageSelected;quantity.required=pageSelected;
   const qty=pageSelected?pageCount(quantity.value):0;
   const valid=!pageSelected||qty!==null;
   quantity.setCustomValidity(valid?"":"Въведете положителен цял брой страници.");
   const ids=[...config.querySelectorAll('input[name=extra]:checked')].map(x=>x.value).filter(x=>isExtra(x,base));
   const add=ids.reduce((sum,id)=>sum+extras[id].price*(id==="page"?(qty??0):1),0);
   const support=$("config-support").value;
   $("cfg-page-subtotal").textContent=valid?money((qty??0)*extras.page.price):"—";
   $("cfg-base").textContent=money(packs[base]);$("cfg-extra").textContent=valid?money(add):"—";
   $("cfg-total").textContent=valid?money(packs[base]+add):"—";$("cfg-month").textContent=money(Number(support));
   if(valid){const params=new URLSearchParams({paket:base,support,extras:ids.join(",")});if(pageSelected)params.set("pages",String(qty));request.href="../kontakti/?"+params;request.removeAttribute("aria-disabled");}
   else{request.removeAttribute("href");request.setAttribute("aria-disabled","true");}
  };
  config.addEventListener("input",calc);config.addEventListener("change",calc);config.addEventListener("submit",e=>e.preventDefault());
  request.addEventListener("click",e=>{if(request.getAttribute("aria-disabled")==="true"){e.preventDefault();quantity.reportValidity();}});
  window.addEventListener("pageshow",calc);calc();
 }
 const p=new URLSearchParams(location.search);
 if($("request-kind")){
  const kind=$("request-kind");
  if(p.get("vid")==="demo"){kind.value="demo";if(!p.has("paket"))$("chosen").value="other";}
  const base=p.get("paket"),qty=pageCount(p.get("pages"));
  const ids=(p.get("extras")||"").split(",").filter((id,i,a)=>isExtra(id,base)&&a.indexOf(id)===i&&(id!=="page"||qty!==null));
  const sector=p.get("bransh"),url=p.get("site"),text=[];
  if(kind.value==="demo")text.push("Заявка за предварителна визия.");
  if(sector&&/^[a-z-]{1,40}$/.test(sector))text.push("Бранш: "+sector);
  if(url&&url.length<=500)text.push("Сайт: "+url);
  if(ids.length)text.push("Допълнения: "+ids.map(id=>id==="page"?extras[id].name+" × "+qty+" ("+money(qty*extras.page.price)+")":extras[id].name+" ("+(extras[id].price===0?"Безплатно":money(extras[id].price))+")").join(", "));
  if(text.length&&!$("message").value)$("message").value=text.join("\n")+"\n";
 }
})();