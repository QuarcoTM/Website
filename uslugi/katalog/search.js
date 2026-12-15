(()=>{
 const form=document.getElementById('appliance-search');
 const items=[...document.querySelectorAll('#appliance-list li')];
 const normalize=text=>text.normalize('NFC').toLocaleLowerCase('bg').trim();
 const entries=items.map(item=>({item,keywords:normalize([item.dataset.group,item.dataset.alias,item.querySelector('span').innerText].join(' '))}));
 function update(){
  const words=normalize(form.elements.query.value).split(/\s+/);
  const group=form.elements.group.value,limit=Number(form.elements.limit.value)||Infinity;
  let count=0;
  for(const {item,keywords} of entries){
   item.hidden=!!((group&&group!==item.dataset.group)||Number(item.dataset.price)>limit||!words.every(word=>keywords.includes(word)));
   if(!item.hidden)count++;
  }
  document.getElementById('match-count').textContent=count?'Показани уреди: '+count+' от '+items.length:'Няма съвпадения.';
 }
 form.addEventListener('input',update);
 form.addEventListener('change',update);
 form.addEventListener('reset',event=>{
  event.preventDefault();
  for(const field of form.querySelectorAll('input,select'))field.value='';
  update();
 });
 form.addEventListener('submit',e=>{e.preventDefault();update()});
 window.addEventListener('pageshow',update);
 update();
})();
