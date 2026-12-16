'use strict';
/* Shared interaction helpers. No network calls, fake progress or automatic offscreen animation. */
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const animations=new WeakMap(),pending=new WeakMap(),collapses=new WeakMap(),loaders=new WeakMap(),savedButtons=new WeakMap();
 const visible=e=>{if(!e?.isConnected||document.hidden||e.closest('[hidden]'))return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
 function stop(e){animations.get(e)?.cancel();animations.delete(e);pending.get(e)?.disconnect();pending.delete(e)}
 function play(e,frames=[{opacity:.55,transform:'translate3d(0,7px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],duration=240,wait=true){
  if(!e||!e.animate||reduce.matches||document.hidden)return;
  stop(e);
  const start=()=>{if(!visible(e)||reduce.matches)return;const a=e.animate(frames,{duration,easing:'cubic-bezier(.25,.55,.3,1)'});animations.set(e,a);a.onfinish=()=>{if(animations.get(e)===a)animations.delete(e)}};
  if(visible(e))start();
  else if(wait&&'IntersectionObserver' in window){const o=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){o.disconnect();pending.delete(e);start()}},{threshold:0});pending.set(e,o);o.observe(e)}
 }
 function setShown(e,show,motion=false){
  if(!e)return;let r=collapses.get(e);
  if(!r){r={wanted:!e.hidden,animation:null};collapses.set(e,r)}
  if(r.wanted===show&&(!r.animation||motion))return;
  const from=e.hidden?0:e.getBoundingClientRect().height,cs=getComputedStyle(e);
  const props=['paddingTop','paddingBottom','marginTop','marginBottom','borderTopWidth','borderBottomWidth'];
  const old=Object.fromEntries(props.map(k=>[k,e.hidden?'0px':cs[k]]));
  const previous=r.animation;r.animation=null;previous?.cancel();r.wanted=show;
  const settle=()=>{const a=r.animation;r.animation=null;a?.cancel();e.hidden=!r.wanted;e.inert=!r.wanted;e.removeAttribute('data-motion-collapse');e.style.removeProperty('overflow');e.style.removeProperty('height')};
  if(!motion||reduce.matches||!e.animate||(!visible(e)&&!show)){settle();return}
  e.hidden=false;e.inert=!show;
  if(show&&!visible(e)){settle();return}
  const natural=getComputedStyle(e),to=show?e.getBoundingClientRect().height:0;
  const next=Object.fromEntries(props.map(k=>[k,show?natural[k]:'0px']));
  if(Math.abs(from-to)<.5){settle();return}
  e.dataset.motionCollapse=show?'opening':'closing';e.style.overflow='hidden';
  const a=e.animate([{height:from+'px',...old},{height:to+'px',...next}],{duration:280,easing:'cubic-bezier(.25,.55,.3,1)',fill:'both'});
  r.animation=a;a.onfinish=()=>{if(r.animation===a)settle()};
 }
 function loading(host,label='Зареждане на данни…'){
  if(!host)return ()=>{};
  let state=loaders.get(host);
  if(!state){
   const box=document.createElement('div');box.className='sl-loading';box.setAttribute('role','status');
   const title=document.createElement('span');title.textContent=label;box.append(title);
   const shapes=document.createElement('div');shapes.className='sl-loading-shapes';shapes.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)shapes.append(document.createElement('i'));box.append(shapes);
   state={count:0,box,timer:0};loaders.set(host,state);host.setAttribute('aria-busy','true');
   state.timer=setTimeout(()=>{if(state.count&&host.isConnected&&!host.closest('[hidden]'))host.prepend(box)},180);
  }
  state.count++;let done=false;
  return ()=>{if(done)return;done=true;if(--state.count===0){clearTimeout(state.timer);state.box.remove();host.removeAttribute('aria-busy');loaders.delete(host)}};
 }
 function saved(button,label='Запазено'){
  if(!button?.isConnected)return;const old=savedButtons.get(button)?.label||button.textContent;
  clearTimeout(savedButtons.get(button)?.timer);button.textContent=label;button.dataset.saveState='saved';play(button,[{opacity:.65},{opacity:1}],220,false);
  const timer=setTimeout(()=>{savedButtons.delete(button);if(button.isConnected&&button.dataset.saveState==='saved'){delete button.dataset.saveState;button.textContent=old}},1100);savedButtons.set(button,{label:old,timer});
 }
 function success(host){
  if(!host||host.querySelector('.sl-confirm-check'))return;
  const icon=document.createElement('div');icon.className='sl-confirm-check';icon.setAttribute('aria-hidden','true');
  icon.innerHTML='<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="28"/><path d="m18 32 10 10 19-21"/></svg>';
  host.prepend(icon);
  const start=()=>{if(visible(icon)){icon.classList.add('is-confirmed');return true}return false};
  if(!start()&&'IntersectionObserver'in window){const io=new IntersectionObserver(()=>{if(start())io.disconnect()});io.observe(icon)}
 }
 window.SLMotion={play,stop,visible,setShown,loading,saved,success};
 function initialize(){
  document.addEventListener('visibilitychange',()=>{if(document.hidden)document.getAnimations().filter(a=>a.animationName==='sl-navigation'||a.animationName==='sl-loading-breathe').forEach(a=>a.pause());else document.getAnimations().filter(a=>a.animationName==='sl-navigation'||a.animationName==='sl-loading-breathe').forEach(a=>a.play())});
  // Scroll progress is the actual ratio, never a simulated loading percentage.
  const header=$('header .nav')?.closest('header');
  if(header){
   const line=document.createElement('span');line.className='sl-scroll-progress';line.setAttribute('aria-hidden','true');header.append(line);
   if(CSS.supports('animation-timeline','scroll(root block)'))line.classList.add('native-scroll-progress');
   else{
    let frame=0;const draw=()=>{frame=0;const max=document.documentElement.scrollHeight-innerHeight;line.style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,scrollY/max)):0)+')'};
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)};
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('pageshow',schedule);
    if('ResizeObserver'in window)new ResizeObserver(schedule).observe(document.body);
    draw();
   }
   const progress=document.createElement('span');progress.className='sl-page-pending';progress.setAttribute('aria-hidden','true');header.append(progress);
   let timer=0,limit=0;
   const clear=()=>{clearTimeout(timer);clearTimeout(limit);progress.classList.remove('is-loading')};
   document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest('a[href]');if(!a||a.download||a.hasAttribute('download')||a.target&&a.target!=='_self')return;
    const u=new URL(a.href,location.href);
    if(u.origin!==location.origin||!/^https?:$/.test(u.protocol)||u.pathname===location.pathname&&u.search===location.search)return;
    clear();timer=setTimeout(()=>progress.classList.add('is-loading'),180);limit=setTimeout(clear,10000);
   });
   addEventListener('pagehide',clear);addEventListener('pageshow',clear);
  }
  // Start the first-screen effects only when their element is actually in view.
  if(!reduce.matches){
   const items=all('.hero-copy,.stage,.intro h1');
   items.forEach(e=>play(e,[{opacity:.35,transform:'translate3d(0,12px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],520));
  }
  // Arm the transition only on interaction, never when restoring a saved configuration.
  const config=$('#site-config');
  if(config){
   const arm=e=>{
    const option=e.target.closest('.extra-option');
    if(option&&option.querySelector('input[type=checkbox]:not(:disabled)'))option.dataset.optionTouched='';
   };
   config.addEventListener('pointerdown',arm,{passive:true,capture:true});
   config.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')arm(e)},true);
   config.addEventListener('input',arm,true);
   config.addEventListener('change',e=>{
    const input=e.target;if(!input.matches('.extra-option input[type=checkbox]'))return;
    arm(e);
    input.classList.toggle('sl-tick',input.checked&&!input.disabled);
   });
  }
  // Pause actual moving banners until they are on screen. No background marquee.
  if('IntersectionObserver'in window){
   const observed=new WeakSet(),io=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('sl-motion-in-view',e.isIntersecting&&!document.hidden)),{threshold:0});
   const scan=()=>all('#catalog-lab .moving').forEach(e=>{if(!observed.has(e)){observed.add(e);io.observe(e)}});
   const lab=$('#catalog-lab');if(lab){scan();new MutationObserver(scan).observe(lab,{childList:true,subtree:true});document.addEventListener('visibilitychange',()=>all('#catalog-lab .moving').forEach(e=>e.classList.toggle('sl-motion-in-view',visible(e))))}
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();