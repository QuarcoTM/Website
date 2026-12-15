'use strict';
(()=>{
const $=s=>document.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)');
function button(label,text,fn){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onclick=fn;return b
}
const hero=$('.product-view');
if(hero){
 const box=hero.querySelector('.devices');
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
   el.getAnimations().forEach(a=>a.cancel());
   el.animate([{transform:'translateZ('+(i?-42:-65)+'px) rotateY('+(i?10:-7)+'deg)'},{transform:getComputedStyle(el).transform}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})
  }
 }).observe($('#current-project'),{childList:true});
}
const deck=$('.showcase');
if(deck){
 const items=[...deck.children],n=items.length;
 let pos=0,gesture,angle=0,target=0,frame=0;
 const step=2*Math.PI/n;
 const wrap=v=>((v%n)+n)%n;
 deck.classList.add('orbital');
 deck.classList.add('carousel');
 deck.setAttribute('role','region');deck.setAttribute('aria-label','Проекти');
 const nav=document.createElement('div'),label=document.createElement('span');
 nav.className='deck-nav';label.setAttribute('aria-live','polite');
 nav.append(button('Предишен проект','‹',()=>move(-1)),label,button('Следващ проект','›',()=>move(1)));
 deck.after(nav);
 const dots=document.createElement('div');dots.className='deck-dots';nav.after(dots);
 const captions=items.map(a=>a.querySelector('.project-functions')).filter(Boolean);
 // Reserve the tallest caption without changing card positions or animation.
 if(captions.length){
  const resize=()=>deck.style.setProperty('--deck-caption-height',(Math.max(...captions.map(c=>c.offsetHeight))+16)+'px');
  resize();
  if('ResizeObserver' in window){const ro=new ResizeObserver(resize);captions.forEach(c=>ro.observe(c))}
  else addEventListener('resize',resize,{passive:true});
 }
 items.forEach((a,i)=>{
  dots.append(button(a.querySelector('h3').textContent,'',()=>go(i)));
  a.addEventListener('click',e=>{if(i!==pos){e.preventDefault();go(i)}else if(frame){e.preventDefault()}});
  a.draggable=false;
 });
 // All cards follow the same continuous orbit. The angle never wraps at the last project.
 function paint(value){
  angle=value;
  const depth=items.map((a,i)=>{
   const t=i*step-value,c=Math.cos(t),s=Math.sin(t);
   const scale=.78+.22*c;
   a.style.transform='translate3d('+54*s+'%,'+(-2*(1-c))+'%,0) scale('+scale+') rotateY('+(-32*s)+'deg)';
   a.style.filter='brightness('+(.76+.24*c)+')';
   a.style.opacity=String(Math.max(.12,Math.min(1,1.8+c*1.68)));
   a.style.pointerEvents=c<-.72?'none':'';
   return {a,c,i};
  });
  depth.sort((a,b)=>a.c-b.c||a.i-b.i).forEach(({a},i)=>a.style.zIndex=String(i+1));
 }
 function go(i){
  let d=wrap(i-pos);if(d>n/2)d-=n;move(d);
 }
 function move(delta){
  if(!n)return;
  target+=delta*step;
  pos=wrap(pos+delta);
  items.forEach((a,i)=>{
   const d=(i-pos+n)%n;
   a.dataset.slot=['front','right','back','left'][d];
   a.tabIndex=d?-1:0;
   a.setAttribute('aria-hidden',String(!!d));
   dots.children[i].setAttribute('aria-pressed',String(!d))
  });
  const a=items[pos];label.textContent=a.querySelector('h3').textContent+' · '+a.querySelector('p').textContent;
  if(deck.contains(document.activeElement))a.focus({preventScroll:true});
  if(frame){cancelAnimationFrame(frame);frame=0}
  if(reduce.matches||Math.abs(target-angle)<.00001){paint(target);return}
  const from=angle,to=target,duration=Math.min(1150,600*Math.max(1,Math.abs(to-from)/step)),start=performance.now();
  function rotate(now){
   const t=Math.min(1,(now-start)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   paint(from+(to-from)*ease);
   if(t<1)frame=requestAnimationFrame(rotate);else{frame=0;paint(to)}
  }
  frame=requestAnimationFrame(rotate);
 }
 reduce.addEventListener('change',()=>{if(reduce.matches&&frame){cancelAnimationFrame(frame);frame=0;paint(target)}});
 move(0);
 for(const host of [deck,nav,dots])host.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 };
 let suppress=false;
 deck.addEventListener('click',e=>{
  if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 deck.onpointerdown=e=>{
  suppress=false;
  gesture=e.isPrimary&&e.button===0?[e.clientX,e.clientY,e.pointerId,e.target.closest('a'),performance.now()]:null
 };
 deck.onpointercancel=()=>gesture=null;
 deck.onpointerup=e=>{
  if(!gesture||gesture[2]!==e.pointerId)return;
  const [x,y,,link,time]=gesture,dx=e.clientX-x,dy=e.clientY-y;gesture=null;
  if(Math.abs(dx)>36&&Math.abs(dx)>1.4*Math.abs(dy)){
   suppress=true;move(dx<0?1:-1)
  }else if(e.pointerType==='touch'&&link&&Math.hypot(dx,dy)<9&&performance.now()-time<450){
   suppress=true;link.click()
  }
 };
}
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
  host.dataset.device=m;
  img.alt=$('.case-lead h1').textContent+' · '+titles[p];
  pane.replaceChildren(img);pane.scrollTop=0;pane.removeAttribute('aria-busy');
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.value===m));
  for(const b of pages.children)b.setAttribute('aria-pressed',String(+b.value===p));
  note.textContent='Превърти в екрана, за да видиш още.';
  if(!reduce.matches)img.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240})
 }
 for(const [key,name] of Object.entries({wide:'Компютър',tablet:'Таблет',phone:'Телефон'})){
  const b=button(name,name,()=>select(key,page));b.value=key;modes.append(b)
 }
 titles.forEach((name,i)=>{const b=button(name,name,()=>select(mode,i));b.value=i;pages.append(b)});
 host.dataset.device=mode;
 pane.append(original.querySelector('.laptop picture'));
 original.replaceWith(host);select(mode,page)
}
if(!reduce.matches){
 if(deck)for(const a of deck.children)a.querySelector('.display-shot').style.viewTransitionName='project-'+a.pathname.split('/').filter(Boolean).pop();
 if(original)$('.viewport').style.viewTransitionName='project-'+location.pathname.split('/').filter(Boolean).pop()
}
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
