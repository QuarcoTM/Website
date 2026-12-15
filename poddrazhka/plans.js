(()=>{
 const grid=document.getElementById('plan-grid');
 grid.querySelectorAll('details').forEach((details,index)=>{
  const row=details.closest('tr');
  const more=document.createElement('tr');
  more.id='plan-description-'+index;
  more.hidden=true;
  const cell=more.insertCell();
  cell.colSpan=3;
  cell.className='description';
  cell.append(details.querySelector('p'));
  const button=document.createElement('button');
  button.type='button';
  button.textContent=details.querySelector('summary').textContent;
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-controls',more.id);
  button.onclick=()=>{
   more.hidden=!more.hidden;
   button.setAttribute('aria-expanded',String(!more.hidden));
   if(!more.hidden&&more.getBoundingClientRect().bottom>innerHeight){
    const space=button.getBoundingClientRect().top-grid.tHead.getBoundingClientRect().bottom-12;
    if(space>0)window.scrollBy(0,Math.min(space,more.getBoundingClientRect().bottom-innerHeight+18));
   }
  };
  row.after(more);
  details.replaceWith(button);
 });
})();
