'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('help'),reason=el('reason'),send=el('send'),feedback=el('feedback');
 const url=new URL(location.href);
 let challenge='',pending=null,busy=false,needsCheck=false;
 function display(){
  const link=reason.value==='link';
  el('guide').textContent=link?'Въведете данните от първоначалното запитване. Екипът на SiteLab ще провери заявката ви за достъп.':'Въведете името и имейла за проекта си. Екипът на SiteLab ще провери заявката ви, преди да издаде нов код.';
  el('email-label').textContent=link?'Имейл от запитването':'Имейл за проекта';
  el('return').href=link?'../status/':'../profil/';
  el('return').textContent=link?'Към проследяване на запитване':'Към клиентския панел';
  send.textContent=link?'Поискай връзка за проследяване':'Поискай нов код';
 }
 reason.value=url.searchParams.get('type')==='link'?'link':'code';
 display();
 reason.onchange=()=>{
  url.searchParams.set('type',reason.value);history.replaceState(null,'',url);
  display();
 };
 function ready(){send.disabled=busy||(needsCheck&&!challenge)}
 function unavailable(){feedback.textContent='Не успяхме да заредим проверката. Презаредете страницата.'}
 SL.call('content').then(({siteKey})=>{
  if(!siteKey){ready();return}
  needsCheck=true;
  const js=document.createElement('script');
  js.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  js.onerror=unavailable;
  js.onload=()=>window.turnstile.render('#shield',{sitekey:siteKey,action:'studio_inquiry',size:'flexible',callback:value=>{challenge=value;ready()},'expired-callback':()=>{challenge='';ready()},'error-callback':unavailable});
  document.head.append(js);
 }).catch(unavailable);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(send.disabled||busy)return;
  const name=el('client').value.trim(),email=el('email').value.trim();
  if(!name||!/^\S+@\S+\.\S+$/.test(email)){feedback.textContent='Проверете името и имейла.';return}
  const link=reason.value==='link',signature=JSON.stringify([name,email,reason.value]);
  if(pending?.signature!==signature)pending={signature,id:crypto.randomUUID(),token:SL.token()};
  const message=link?'Помощ с достъпа — изгубена връзка за проследяване на запитване.':'Помощ с достъпа — заявка за нов личен код за клиентския панел.';
  const data={id:pending.id,token:pending.token,kind:'site',service:'support',package:'support',support:'0',page:'contact',source:null,variant:null,name,email,phone:'',message,extras:[],files:[],captcha:challenge,confirm:el('agree').checked,website:el('website').value};
  busy=true;ready();feedback.textContent='Изпращане…';
  const fields=[reason,el('client'),el('email'),el('agree')];
  fields.forEach(field=>field.disabled=true);
  try{
   const result=await SL.call('submit',data);
   if(!result.ok)throw Error();
   form.reset();form.hidden=true;pending=null;
   feedback.textContent='Получихме заявката за помощ. Екипът на SiteLab ще я провери. '+(link?'Връзката за проследяване':'Новият код')+' не се изпраща автоматично.';
  }catch(error){
   feedback.textContent=error.message==='429'?'Опитайте отново след 10 минути.':'Няма потвърждение за получена заявка. Опитайте отново.';
   fields.forEach(field=>field.disabled=false);
   busy=false;challenge='';ready();if(needsCheck)window.turnstile?.reset();
  }
  feedback.focus();
 };
})();
