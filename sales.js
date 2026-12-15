'use strict';
(()=>{const tabs=document.querySelector('.home-board-tabs');if(tabs){tabs.hidden=false;for(const b of tabs.children)b.onclick=()=>{for(const t of tabs.children){t.setAttribute('aria-pressed',String(t===b));document.getElementById(t.getAttribute('aria-controls')).hidden=t!==b}}}
 const faq=document.getElementById('request-faq');if(faq){const p=new URLSearchParams(location.search),kind=document.getElementById('request-kind');const update=()=>faq.hidden=p.get('privacy')==='1'||['demo','logo','support','redesign','shop'].includes(kind.value);update();kind.addEventListener('change',update)}
})();
