'use strict';
(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 // Prefer compositor-driven scroll animations; keep a local, frame-coalesced fallback.
 const hero=$('.hero .product-view');
 if(hero){
  const section=hero.closest('.hero'),laptop=hero.querySelector('.laptop'),phone=hero.querySelector('.handset');
  const native=CSS.supports('animation-timeline','scroll(root block)')&&CSS.supports('animation-range','0px 400px')&&CSS.supports('translate','0 1px');
  if(native)hero.classList.add('native-parallax');
  else{
   let visible=true,frame=0,last=null;
   const draw=()=>{
    frame=0;
    if(reduce.matches){laptop.style.removeProperty('translate');phone.style.removeProperty('translate');last=null;return}
    if(!visible||document.hidden)return;
    const scroll=clamp(window.scrollY,0,400);
    if(scroll===last)return;last=scroll;
    const l=44*(1-Math.exp(-scroll/220)),p=-32*(1-Math.exp(-scroll/180));
    laptop.style.translate='0 '+l.toFixed(2)+'px';
    phone.style.translate='0 '+p.toFixed(2)+'px';
   };
   const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
   if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){last=null;schedule()}},{rootMargin:'100px 0px'}).observe(section);
   addEventListener('scroll',()=>{if(visible&&!reduce.matches)schedule()},{passive:true});
   addEventListener('pageshow',()=>{last=null;schedule()});
   reduce.addEventListener('change',()=>{last=null;schedule()});
   document.addEventListener('visibilitychange',schedule);
   draw();
  }
 }
 // A single, pre-armed fade-up per card. No observer-driven rewind or scaling.
 const prices=all('.price.package-start,.price.package-business,.price.package-catalog');
 if(prices.length){
  const root=document.documentElement;
  prices.forEach(p=>p.classList.add('motion-price'));
  let observer=null;
  const complete=p=>{
   observer?.unobserve(p);
   p.dataset.priceReveal='done';
   p.style.removeProperty('--price-delay');
  };
  if(!reduce.matches&&'IntersectionObserver' in window&&!document.hidden){
   observer=new IntersectionObserver(entries=>{
    const incoming=entries.filter(e=>e.isIntersecting&&e.intersectionRatio>=.1&&e.target.dataset.priceReveal==='pending').sort((a,b)=>prices.indexOf(a.target)-prices.indexOf(b.target));
    incoming.forEach((e,i)=>{
     const p=e.target;observer.unobserve(p);
     // Cards entering together on desktop have only a short stagger; mobile cards reveal individually.
     p.style.setProperty('--price-delay',i*90+'ms');
     p.dataset.priceReveal='playing';
     setTimeout(()=>{if(p.dataset.priceReveal==='playing')complete(p)},900+i*90);
    });
   },{threshold:.1});
   // At restored scroll positions do not hide cards whose heading is already above the screen.
   const header=$('header')?.getBoundingClientRect().bottom||0;
   const above=prices.map(p=>(p.querySelector('h3')||p).getBoundingClientRect().bottom<header);
   prices.forEach((p,i)=>{
    if(above[i]){complete(p);return}
    p.dataset.priceReveal='pending';
    p.addEventListener('animationend',e=>{if(e.target===p&&e.animationName==='price-fade-up')complete(p)});
    p.addEventListener('focusin',()=>complete(p));
    observer.observe(p);
   });
  }else prices.forEach(complete);
  root.classList.remove('price-reveal-boot');
  const finishPrices=()=>{observer?.disconnect();prices.forEach(complete)};
  reduce.addEventListener('change',()=>{if(reduce.matches)finishPrices()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishPrices()});
 }
 const slider=$('#redesign-split');
 if(slider){const stage=slider.closest('.redesign-stage'),update=()=>{stage.style.setProperty('--split',slider.value+'%');slider.setAttribute('aria-valuetext',slider.value+'% преди, '+(100-Number(slider.value))+'% след')};slider.addEventListener('input',update);update()}
 // Keep exact accessible totals in the DOM. Only the visible number rolls.
 const fmt=new Intl.NumberFormat('bg-BG',{style:'currency',currency:'EUR'});
 const rollers=new Map();
 let rollFrame=0,lastOptionChange=-Infinity;
 const configForm=$('#site-config');
 if(configForm)for(const type of ['input','change'])configForm.addEventListener(type,()=>{lastOptionChange=performance.now()},true);
 function renderRolls(now){
  rollFrame=0;
  for(const [el,r] of rollers){
   if(!r.running)continue;
   if(!el.isConnected||reduce.matches||document.hidden){r.stop();continue}
   const t=clamp((now-r.start)/460,0,1);
   r.shown=r.from+(r.target-r.from)*(1-(1-t)**3);
   if(t===1){r.stop();continue}
   el.dataset.rolling=fmt.format(r.shown)+r.suffix;
  }
  if([...rollers.values()].some(r=>r.running))rollFrame=requestAnimationFrame(renderRolls);
 }
 function installRoller(el){
  if(rollers.has(el))return;
  const parse=()=>{const text=el.textContent.trim(),suffix=text.endsWith('/ месец')?' / месец':'',s=text.replace(/\/\s*месец$/,'').replace(/[\s\u00a0\u202f]/g,'').replace(/€/g,'').replace(',','.');return {amount:/^\d+(\.\d+)?$/.test(s)?Number(s):NaN,suffix}};
  const initial=parse(),r={target:initial.amount,shown:initial.amount,suffix:initial.suffix,running:false,stop(){r.running=false;el.removeAttribute('data-rolling');r.shown=r.target}};
  rollers.set(el,r);
  new MutationObserver(()=>{
   const {amount:next,suffix}=parse();if(Object.is(next,r.target)&&suffix===r.suffix)return;
   const from=r.shown;r.target=next;r.suffix=suffix;r.stop();
   if(reduce.matches||performance.now()-lastOptionChange>1200||!Number.isFinite(from)||!Number.isFinite(next)||document.hidden||!(window.SLMotion?.visible(el)??el.getClientRects().length))return;
   el.style.setProperty('--roll-ink',getComputedStyle(el).color);
   r.from=from;r.shown=from;r.start=performance.now();r.running=true;
   el.dataset.rolling=fmt.format(from)+suffix;
   if(!rollFrame)rollFrame=requestAnimationFrame(renderRolls);
  }).observe(el,{childList:true,characterData:true,subtree:true});
 }
 all('#cfg-total,#cfg-base,#cfg-extra,#cfg-month,#quick-price,#quick-month,#cfg-page-subtotal,#build,#supporttotal,#total').forEach(installRoller);
 const stopRolls=()=>{if(rollFrame)cancelAnimationFrame(rollFrame);rollFrame=0;rollers.forEach(r=>r.stop())};
 reduce.addEventListener('change',stopRolls);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRolls()});
 // The line reaches the centre of each dot, then holds there before proceeding.
 for(const journey of all('.journey')){
  if(!('IntersectionObserver' in window))continue;
  const steps=[...journey.children];if(!steps.length)continue;
  journey.classList.add('motion-journey');
  let wanted=-1,done=-1,target=-1,timer=0,visible=false,positions=[];
  function measure(){
   positions=steps.map(step=>{
    const dot=getComputedStyle(step,'::before');
    const height=parseFloat(dot.height)||10;
    const borders=dot.boxSizing==='border-box'?0:(parseFloat(dot.borderTopWidth)||0)+(parseFloat(dot.borderBottomWidth)||0);
    return step.offsetTop+(parseFloat(dot.top)||0)+(height+borders)/2;
   });
   journey.style.setProperty('--journey-line-height',positions.at(-1)+'px');
   draw(target);
  }
  function draw(i){journey.style.setProperty('--journey-progress',String(i<0?0:positions[i]/positions.at(-1)))}
  function finish(){clearTimeout(timer);timer=0;done=target=steps.length-1;steps.forEach(s=>s.classList.add('is-reached'));journey.dataset.journeyPhase='complete';draw(target)}
  function reset(){
   clearTimeout(timer);timer=0;wanted=done=target=-1;
   journey.dataset.journeyPhase='idle';
   steps.forEach(s=>s.classList.remove('is-reached'));draw(-1);
  }
  function next(){
   if(timer||!visible||done>=wanted)return;
   if(reduce.matches){finish();return}
   target=done+1;
   const duration=target===0?350:760;
   journey.style.setProperty('--journey-duration',duration+'ms');
   journey.dataset.journeyPhase='moving';
   draw(target);
   timer=setTimeout(()=>{
    done=target;steps[done].classList.add('is-reached');
    journey.dataset.journeyPhase='paused';
    // Hold the line on the centre of the dot for a full 650 ms.
    timer=setTimeout(()=>{
     timer=0;
     journey.dataset.journeyPhase=done===steps.length-1?'complete':'waiting';
     next();
    },650);
   },duration+34);
  }
  measure();
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(journey);
  else addEventListener('resize',measure,{passive:true});
  const io=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting)wanted=Math.max(wanted,steps.indexOf(e.target));
   next();
  },{threshold:.2,rootMargin:'0px 0px -8% 0px'});
  const visibility=new IntersectionObserver(([e])=>{
   visible=e.isIntersecting;
   if(visible)next();else if(done<steps.length-1&&!reduce.matches)reset();
  });
  steps.forEach(s=>io.observe(s));visibility.observe(journey);
  reduce.addEventListener('change',()=>{if(reduce.matches)finish()});
  if(reduce.matches)finish();
 }
 // The arrow follows the requested state immediately, not the native open flag
 // (which remains true until the content finishes collapsing).
 for(const details of all('.feature-hint')){
  const summary=details.querySelector('summary');if(!summary||!details.animate)continue;
  const content=document.createElement('div');content.className='feature-expand';
  for(const child of [...details.children])if(child!==summary)content.append(child);
  details.append(content);details.classList.add('feature-animated');
  let animation=null,intent=details.open;
  const state=()=>{summary.setAttribute('aria-expanded',String(intent));content.inert=!intent};
  const cancel=()=>{const old=animation;animation=null;old?.cancel()};
  const settle=()=>{cancel();details.open=intent;content.style.removeProperty('overflow');content.style.removeProperty('height');details.removeAttribute('data-expanding');state()};
  state();
  summary.addEventListener('click',e=>{
   e.preventDefault();
   const from=details.open?content.getBoundingClientRect().height:0;
   cancel();intent=!intent;state();
   if(reduce.matches){settle();return}
   details.dataset.expanding=intent?'open':'close';
   if(intent)details.open=true;
   content.style.removeProperty('height');
   const to=intent?content.getBoundingClientRect().height:0;
   if(Math.abs(from-to)<.5){settle();return}
   content.style.height=from+'px';content.style.overflow='hidden';
   const current=content.animate([{height:from+'px'},{height:to+'px'}],{duration:320,easing:'cubic-bezier(.25,.55,.3,1)',fill:'both'});
   animation=current;current.onfinish=()=>{if(animation===current)settle()};
  });
  details.addEventListener('toggle',()=>{if(!animation){intent=details.open;state()}});
  reduce.addEventListener('change',()=>{if(reduce.matches&&animation)settle()});
 }
 for(const chat of all('#home-chat,#chat-demo')){
  const typing=document.createElement('span');typing.className='demo-typing';typing.setAttribute('aria-hidden','true');typing.innerHTML='<i></i><i></i><i></i>';chat.append(typing);
  let timer=0,wasHidden=chat.hidden;
  const play=()=>{if(chat.hidden===wasHidden)return;wasHidden=chat.hidden;clearTimeout(timer);chat.classList.remove('chat-playing');if(chat.hidden||reduce.matches)return;chat.classList.add('chat-playing');timer=setTimeout(()=>chat.classList.remove('chat-playing'),1850)};
  new MutationObserver(play).observe(chat,{attributes:true,attributeFilter:['hidden']});
  reduce.addEventListener('change',()=>{clearTimeout(timer);chat.classList.remove('chat-playing')});
 }

 // Show actual sample milestones and documents as an app interface, never as live account data.
 for(const board of all('.home-board,.sample .board')){
  const progress=board.querySelector('#home-project,#progress-demo');
  if(progress){
   const rows=[...progress.querySelectorAll('li')],done=rows.filter(li=>li.querySelector('span')?.textContent.trim()==='Готово').length;
   if(rows.length){
    const meter=document.createElement('div');meter.className='demo-progress';
    meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Завършени етапи в примерния проект');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',String(rows.length));meter.setAttribute('aria-valuenow',String(done));
    const top=document.createElement('div');top.className='demo-progress-label';top.textContent=done+' от '+rows.length+' етапа';
    const track=document.createElement('div');track.className='demo-progress-track';for(let i=0;i<rows.length;i++){const part=document.createElement('span');if(i<done)part.className='done';else if(i===done)part.className='current';track.append(part)}
    meter.append(top,track);progress.querySelector('h3')?.after(meter);
    rows.forEach((row,i)=>row.classList.add(i<done?'demo-done':i===done?'demo-current':'demo-pending'));
   }
  }
  board.querySelectorAll('#home-docs details,#docs-demo details').forEach(d=>d.classList.add('demo-document'));
  for(const panel of board.querySelectorAll('.home-board-page,.sample-page')){
   let animation=null;
   new MutationObserver(()=>{animation?.cancel();if(!panel.hidden&&!reduce.matches&&panel.animate)animation=panel.animate([{opacity:.4,transform:'translate3d(0,6px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:230,easing:'ease-out'})}).observe(panel,{attributes:true,attributeFilter:['hidden']});
  }
 }
 // Magnetic response stays inside the button's hit area; no global mouse tracking.
 const fine=matchMedia('(hover:hover) and (pointer:fine)');
 for(const b of all('.hero .actions .btn,.home-advantages .btn,.endline .btn,#cfg-request,.redesign-demo + .actions .btn')){
  b.classList.add('motion-magnet');
  let pointerFrame=0,point=null;
  const reset=()=>{if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=0;point=null;b.style.removeProperty('--mag-x');b.style.removeProperty('--mag-y')};
  b.addEventListener('pointermove',e=>{if(reduce.matches||!fine.matches||e.pointerType!=='mouse')return;point={x:e.clientX,y:e.clientY};if(pointerFrame)return;pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(!point||reduce.matches)return;const r=b.getBoundingClientRect();b.style.setProperty('--mag-x',clamp((point.x-r.left-r.width/2)*.08,-5,5)+'px');b.style.setProperty('--mag-y',clamp((point.y-r.top-r.height/2)*.15,-3,3)+'px')})});
  b.addEventListener('pointerleave',reset);b.addEventListener('blur',reset);reduce.addEventListener('change',reset);
 }
})();
