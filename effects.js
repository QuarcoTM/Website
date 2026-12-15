'use strict';
(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 // Only one frame per actual scroll event, only while the hero is on screen.
 const hero=$('.hero .product-view');
 if(hero){
  let visible=false,frame=0;
  const draw=()=>{frame=0;if(!visible||reduce.matches){hero.style.removeProperty('--laptop-scroll');hero.style.removeProperty('--phone-scroll');return}
   const r=hero.getBoundingClientRect(),offset=clamp(-r.top*.065,-8,16);
   hero.style.setProperty('--laptop-scroll',offset.toFixed(2)+'px');hero.style.setProperty('--phone-scroll',(-offset*.7).toFixed(2)+'px');
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(hero);
  addEventListener('scroll',()=>{if(visible&&!reduce.matches)schedule()},{passive:true});
  reduce.addEventListener('change',schedule);
 }
 // Observe the heading, not the entire tall mobile card. Replay when a card returns to view.
 const prices=all('.price.package-start,.price.package-business,.price.package-catalog');
 if(prices.length&&'IntersectionObserver' in window){
  const active=new Map(),seen=new Set();
  prices.forEach(p=>p.classList.add('motion-price'));
  const cancel=p=>{active.get(p)?.cancel();active.delete(p)};
  const io=new IntersectionObserver(entries=>{
   let order=0;
   for(const e of entries){
    const p=e.target.closest('.price');
    if(!e.isIntersecting)continue;
    if(seen.has(p)||reduce.matches||!p.animate)continue;
    seen.add(p);
    const delay=140+order++*150;
    const animation=p.animate([{opacity:.32,transform:'translate3d(0,30px,0) scale(.98)'},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],{duration:760,delay,fill:'backwards',easing:'cubic-bezier(.16,.85,.25,1)'});
    active.set(p,animation);p.dataset.priceReveal='playing';
    animation.onfinish=()=>{if(active.get(p)===animation){active.delete(p);p.dataset.priceReveal='done'}};
   }
  },{threshold:.35});
  const exit=new IntersectionObserver(entries=>{for(const e of entries)if(!e.isIntersecting){seen.delete(e.target);cancel(e.target);delete e.target.dataset.priceReveal}},{rootMargin:'80px 0px 80px 0px'});
  prices.forEach(p=>{io.observe(p.querySelector('h3')||p);exit.observe(p)});
  reduce.addEventListener('change',()=>{if(reduce.matches)prices.forEach(p=>{cancel(p);delete p.dataset.priceReveal})});
 }
 const slider=$('#redesign-split');
 if(slider){const stage=slider.closest('.redesign-stage'),update=()=>{stage.style.setProperty('--split',slider.value+'%');slider.setAttribute('aria-valuetext',slider.value+'% преди, '+(100-Number(slider.value))+'% след')};slider.addEventListener('input',update);update()}
 // Keep exact accessible totals in the DOM. Only the visible number rolls.
 const fmt=new Intl.NumberFormat('bg-BG',{style:'currency',currency:'EUR'});
 const rollers=new Map();
 let rollFrame=0;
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
   if(reduce.matches||!Number.isFinite(from)||!Number.isFinite(next)||document.hidden||!el.getClientRects().length)return;
   el.style.setProperty('--roll-ink',getComputedStyle(el).color);
   r.from=from;r.shown=from;r.start=performance.now();r.running=true;
   el.dataset.rolling=fmt.format(from)+suffix;
   if(!rollFrame)rollFrame=requestAnimationFrame(renderRolls);
  }).observe(el,{childList:true,characterData:true,subtree:true});
 }
 all('#cfg-total,#cfg-base,#cfg-extra,#cfg-month,#quick-price,#quick-month,#cfg-page-subtotal,#build,#supporttotal,#total').forEach(installRoller);
 const stopRolls=()=>{if(rollFrame)cancelAnimationFrame(rollFrame);rollFrame=0;rollers.forEach(r=>r.stop())};
 reduce.addEventListener('change',stopRolls);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRolls()});
 // Draw the process line one stage at a time even when several stages enter together.
 for(const journey of all('.journey')){
  if(!('IntersectionObserver' in window))continue;
  const steps=[...journey.children];journey.classList.add('motion-journey');
  let wanted=-1,done=-1,timer=0,visible=false;
  const finish=()=>{clearTimeout(timer);timer=0;done=steps.length-1;steps.forEach(s=>s.classList.add('is-reached'));journey.style.setProperty('--journey-progress','1')};
  function next(){
   if(timer||!visible||done>=wanted)return;
   if(reduce.matches){finish();return}
   const i=done+1,step=steps[i];
   const progress=i===steps.length-1?1:Math.min(1,(step.offsetTop+Math.min(22,step.offsetHeight/2))/journey.offsetHeight);
   journey.style.setProperty('--journey-progress',String(progress));
   timer=setTimeout(()=>{timer=0;done=i;step.classList.add('is-reached');if(done<wanted)timer=setTimeout(()=>{timer=0;next()},240)},i===0?550:900);
  }
  const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)wanted=Math.max(wanted,steps.indexOf(e.target));next()},{threshold:.2,rootMargin:'0px 0px -8% 0px'});
  const visibility=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)next();else if(done<steps.length-1){clearTimeout(timer);timer=0;done=-1;wanted=-1;steps.forEach(s=>s.classList.remove('is-reached'));journey.style.setProperty('--journey-progress','0')}});
  steps.forEach(s=>io.observe(s));visibility.observe(journey);
  reduce.addEventListener('change',()=>{if(reduce.matches)finish()});
  if(reduce.matches)finish();
 }
 // Animate the details panel itself, not just its contents. Native summary remains keyboard accessible.
 for(const details of all('.feature-hint')){
  const summary=details.querySelector('summary');if(!summary||!details.animate)continue;
  const content=document.createElement('div');content.className='feature-expand';
  for(const child of [...details.children])if(child!==summary)content.append(child);
  details.append(content);
  let animation=null,intent=details.open;
  const clean=()=>{animation=null;content.style.removeProperty('overflow');content.style.removeProperty('height');details.removeAttribute('data-expanding')};
  const settle=()=>{animation?.cancel();details.open=intent;clean()};
  summary.addEventListener('click',e=>{
   if(reduce.matches){if(animation)settle();return}
   e.preventDefault();
   const from=details.open?content.getBoundingClientRect().height:0;
   animation?.cancel();intent=!intent;
   if(intent)details.open=true;
   const to=intent?content.scrollHeight:0;
   if(Math.abs(from-to)<1){settle();return}
   content.style.overflow='hidden';details.dataset.expanding=intent?'open':'close';
   animation=content.animate([{height:from+'px',opacity:intent ? .5 : 1},{height:to+'px',opacity:intent?1:.4}],{duration:340,easing:'cubic-bezier(.2,.7,.2,1)',fill:'both'});
   const current=animation;
   current.onfinish=()=>{if(animation!==current)return;details.open=intent;current.cancel();clean()};
  });
  details.addEventListener('toggle',()=>{if(!animation)intent=details.open});
  reduce.addEventListener('change',()=>{if(reduce.matches&&animation)settle()});
 }
 for(const chat of all('#home-chat,#chat-demo')){
  const typing=document.createElement('span');typing.className='demo-typing';typing.setAttribute('aria-hidden','true');typing.innerHTML='<i></i><i></i><i></i>';chat.append(typing);
  let timer=0,wasHidden=chat.hidden;
  const play=()=>{if(chat.hidden===wasHidden)return;wasHidden=chat.hidden;clearTimeout(timer);chat.classList.remove('chat-playing');if(chat.hidden||reduce.matches)return;chat.classList.add('chat-playing');timer=setTimeout(()=>chat.classList.remove('chat-playing'),1850)};
  new MutationObserver(play).observe(chat,{attributes:true,attributeFilter:['hidden']});
  reduce.addEventListener('change',()=>{clearTimeout(timer);chat.classList.remove('chat-playing')});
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
