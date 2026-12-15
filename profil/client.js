(()=>{
 const code=document.getElementById('code'),reveal=document.getElementById('reveal-code');
 const hide=()=>{code.type='password';reveal.textContent='Покажи'};
 reveal.hidden=false;
 reveal.onclick=()=>{
  if(code.type==='password'){code.type='text';reveal.textContent='Скрий'}
  else hide();
 };
 document.getElementById('login').addEventListener('reset',hide);
 window.addEventListener('pagehide',hide);
 const menu=document.querySelector('.switches');
 menu.hidden=false;
 for(const button of menu.children){
  button.onclick=()=>{
   for(const tab of menu.children){
    tab.setAttribute('aria-pressed',String(tab===button));
    document.getElementById(tab.getAttribute('aria-controls')).hidden=tab!==button;
   }
  };
 }
})();
