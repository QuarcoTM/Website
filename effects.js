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
 const prices=all('.price.package-start,.price.package-business,.price.package-catalog');
 if(prices.length&&'IntersectionObserver' in window){
  prices.forEach(p=>p.classList.add('motion-price'));
  const io=new IntersectionObserver(entries=>{
   let order=0;
   for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);if(!reduce.matches&&e.target.animate)e.target.animate([{opacity:.55,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,delay:order++*75,easing:'cubic-bezier(.2,.7,.2,1)'})}
  },{threshold:.18});prices.forEach(p=>io.observe(p));
 }
 const slider=$('#redesign-split');
 if(slider){const stage=slider.closest('.redesign-stage'),update=()=>{stage.style.setProperty('--split',slider.value+'%');slider.setAttribute('aria-valuetext',slider.value+'% преди, '+(100-Number(slider.value))+'% след')};slider.addEventListener('input',update);update()}
 // The accessible and calculable value always stays exact; only a CSS overlay rolls.
 for(const el of all('#cfg-total,#quick-price,#cfg-month')){
  const parse=()=>{const s=el.textContent.replace(/[\s\u00a0\u202f]/g,'').replace(/€/g,'').replace(',','.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN};
  let previous=parse(),shown=previous,frame=0,ink=getComputedStyle(el).color;
  const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;el.removeAttribute('data-rolling');shown=previous};
  const fmt=new Intl.NumberFormat('bg-BG',{style:'currency',currency:'EUR'});
  new MutationObserver(()=>{
   const next=parse();if(Object.is(next,previous))return;
   const from=shown;previous=next;stop();
   if(reduce.matches||!Number.isFinite(from)||!Number.isFinite(next)||document.hidden||!el.getClientRects().length)return;
   el.style.setProperty('--roll-ink',ink);shown=from;
   const start=performance.now();
   const draw=now=>{const t=clamp((now-start)/330,0,1);shown=from+(next-from)*(1-(1-t)**3);if(t===1){stop();return}el.dataset.rolling=fmt.format(shown);frame=requestAnimationFrame(draw)};
   frame=requestAnimationFrame(draw);
  }).observe(el,{childList:true,characterData:true,subtree:true});
  reduce.addEventListener('change',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 }
 for(const journey of all('.journey')){
  if(!('IntersectionObserver' in window))continue;
  const steps=[...journey.children];journey.classList.add('motion-journey');
  let last=-1;
  const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){last=Math.max(last,steps.indexOf(e.target));io.unobserve(e.target)}steps.forEach((s,i)=>s.classList.toggle('is-reached',i<=last));journey.style.setProperty('--journey-progress',last<0?0:last===steps.length-1?1:(steps[last].offsetTop+steps[last].offsetHeight/2)/journey.offsetHeight)},{threshold:.25});
  steps.forEach(s=>io.observe(s));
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
  const reset=()=>{b.style.removeProperty('--mag-x');b.style.removeProperty('--mag-y')};
  b.addEventListener('pointermove',e=>{if(reduce.matches||!fine.matches||e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.setProperty('--mag-x',clamp((e.clientX-r.left-r.width/2)*.08,-5,5)+'px');b.style.setProperty('--mag-y',clamp((e.clientY-r.top-r.height/2)*.15,-3,3)+'px')});
  b.addEventListener('pointerleave',reset);b.addEventListener('blur',reset);reduce.addEventListener('change',reset);
 }
})();
