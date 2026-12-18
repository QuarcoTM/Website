'use strict';
(()=>{
const $=s=>document.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)');
function button(label,text,fn){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onclick=fn;return b
}
const hero=$('.product-view');
if(hero){
 const box=hero.querySelector('.devices'),projectAnimations=new WeakMap();
 hero.onpointermove=e=>{
  if(reduce.matches||e.pointerType!=='mouse')return;
  const r=hero.getBoundingClientRect();
  box.style.setProperty('--yaw',((e.clientX-r.left)/r.width-.5)*12+'deg');
  box.style.setProperty('--pitch',(.5-(e.clientY-r.top)/r.height)*9+'deg')
 };
 hero.onpointerleave=()=>{box.style.removeProperty('--yaw');box.style.removeProperty('--pitch')};
 new MutationObserver(()=>{
  if(reduce.matches)return;
  for(const [i,el] of [...box.children].entries()){
   projectAnimations.get(el)?.cancel();
   const animation=el.animate([{transform:'translateZ('+(i?-42:-65)+'px) rotateY('+(i?10:-7)+'deg)'},{transform:getComputedStyle(el).transform}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
   projectAnimations.set(el,animation)
  }
 }).observe($('#current-project'),{childList:true});
}
const deck=$('.work-grid');
const original=$('.case-lead .devices');
if(original){
 const slug=location.pathname.split('/').filter(Boolean).pop();
 const host=document.createElement('div');
 host.className='viewer';
 host.innerHTML='<div class="view-modes" role="group" aria-label="Устройство"></div><div class="view-space"><div class="bezel"><div class="viewport" tabindex="0" role="region" aria-label="Преглед на страницата"></div></div></div><div class="view-pages" role="group" aria-label="Страница"></div><small role="status">Превърти в екрана, за да видиш още.</small>';
 const pane=host.querySelector('.viewport'),modes=host.querySelector('.view-modes'),pages=host.querySelector('.view-pages'),note=host.querySelector('small');
 const cache=new Map();
 let seq=0,mode='wide',page=0;
 const titles=['Начало',document.querySelectorAll('.enlarge span')[2].textContent];
 function load(key){
  if(!cache.has(key)){
   const img=new Image();
   img.src='../../assets/views/'+slug+'-'+key+'.webp';
   cache.set(key,img)
  }
  return cache.get(key)
 }
 async function select(m,p){
  mode=m;page=p;
  const id=++seq,key=m+(p?'-detail':''),img=load(key);
  pane.setAttribute('aria-busy','true');
  try{await img.decode()}catch{
   cache.delete(key);
   if(seq===id){pane.removeAttribute('aria-busy');note.textContent='Изгледът не се зареди. Избери отново.'}
   return
  }
  if(id!==seq)return;
  const bezel=host.querySelector('.bezel'),before=bezel.getBoundingClientRect(),oldDevice=host.dataset.device;
  bezel.getAnimations().forEach(a=>a.cancel());
  host.dataset.device=m;
  img.alt=$('.case-lead h1').textContent+' · '+titles[p];
  pane.replaceChildren(img);pane.scrollTop=0;pane.removeAttribute('aria-busy');
  if(!reduce.matches&&oldDevice!==m&&bezel.animate){
   bezel.getAnimations().forEach(a=>a.cancel());
   const after=bezel.getBoundingClientRect();
   if(after.width&&after.height&&before.width&&before.height)bezel.animate([{transform:'translate('+(before.left-after.left+(before.width-after.width)/2)+'px,'+(before.top-after.top+(before.height-after.height)/2)+'px) scale('+before.width/after.width+','+before.height/after.height+')',borderRadius:oldDevice==='phone'?'26px':oldDevice==='tablet'?'20px':'14px'},{transform:'none',borderRadius:getComputedStyle(bezel).borderRadius}],{duration:480,easing:'cubic-bezier(.2,.75,.2,1)'})
  }
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.value===m));
  for(const b of pages.children)b.setAttribute('aria-pressed',String(+b.value===p));
  note.textContent='Превърти в екрана, за да видиш още.';
  window.SLMotion?.play(img,[{opacity:.55,transform:'translate3d(0,5px,0)'},{opacity:1,transform:'none'}],240)
 }
 for(const [key,name] of Object.entries({wide:'Компютър',tablet:'Таблет',phone:'Телефон'})){
  const b=button(name,name,()=>select(key,page));b.value=key;modes.append(b)
 }
 titles.forEach((name,i)=>{const b=button(name,name,()=>select(mode,i));b.value=i;pages.append(b)});
 host.dataset.device=mode;
 pane.append(original.querySelector('.laptop picture'));
 original.replaceWith(host);select(mode,page)
}
// Only the departing/arriving project is matched, never the entire deck.
const projectSlug=url=>{try{const u=new URL(url,location.href);return u.origin===location.origin&&u.pathname.match(/\/portfolio\/([a-z0-9-]+)\/$/)?.[1]}catch{return null}};
let transitionSource=null;
function clearProjectSource(){
 if(deck)deck.querySelectorAll('.display-shot').forEach(el=>el.style.removeProperty('view-transition-name'));
 if(hero)hero.querySelector('.devices').style.removeProperty('view-transition-name');
}
function markProject(url,preferred){
 const slug=projectSlug(url);
 if(!slug||reduce.matches)return;
 const eligible=a=>a&&projectSlug(a.href)===slug&&(a===hero||a.parentElement===deck);
 const a=eligible(preferred)?preferred:eligible(transitionSource)?transitionSource:
  [...(deck?.children||[])].find(eligible)||(eligible(hero)?hero:null);
 if(!a)return;
 clearProjectSource();transitionSource=a;
 a.querySelector(a===hero?'.devices':'.display-shot').style.viewTransitionName='project-'+slug;
}
if(original&&!reduce.matches)$('.viewport').style.viewTransitionName='project-'+projectSlug(location.href);
document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&(a===hero||a.parentElement===deck)&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&(!a.target||a.target==='_self'))markProject(a.href,a)});
addEventListener('pageswap',e=>{if(e.viewTransition)markProject(e.activation?.entry?.url||'')});
addEventListener('pageshow',()=>{clearProjectSource();transitionSource=null});
reduce.addEventListener('change',()=>{if(reduce.matches){clearProjectSource();if(original)$('.viewport').style.removeProperty('view-transition-name')}else if(original)$('.viewport').style.viewTransitionName='project-'+projectSlug(location.href)});
const examples=[
 ['Записване на час','Избери час','09:00','10:30','14:00','Избран час · 10:30'],
 ['Продуктов каталог','Всички продукти','Чаши','Книги','Чаши','Филтър · Чаши'],
 ['Поддръжка','Проверка на сайта','HTTPS','Форми','Връзки','Проверката приключи']
];
document.querySelectorAll('.service-visual').forEach((box,i)=>{
 const [title,start,a,b,c,end]=examples[i];
 const demo=document.createElement('div');
 demo.className='mini-demo';
 demo.innerHTML='<b>'+title+'</b><div class="mini-line"><span>'+start+'</span><span>'+end+'</span></div><div class="mini-options"><span>'+a+'</span><span>'+b+'</span><span>'+c+'</span></div>';
 const play=button('Пусни пример за '+title,'Пусни пример',run);
 let timer;
 function run(){
  clearTimeout(timer);
  demo.classList.remove('playing');void demo.offsetWidth;
  demo.classList.add('playing');play.textContent='Повтори';
  timer=setTimeout(()=>{demo.classList.remove('playing');play.textContent='Пусни пример'},5000)
 }
 demo.append(play);box.replaceChildren(demo);
 if(!reduce.matches&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();run()}},{threshold:.6});
  io.observe(demo)
 }
});
})();
