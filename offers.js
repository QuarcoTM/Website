'use strict';
// Local A4 rendering keeps client details in the current browser.
window.downloadOffer=async function(x,client,total,issued,valid){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=1240;canvas.height=1754;
 const logo=new Image();logo.src='../assets/sitelab-brand.svg?v=100';await logo.decode();
 const pages=[];let y;
 function begin(){
  ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);
  ctx.drawImage(logo,86,66,300,78);
  ctx.fillStyle='#17554f';ctx.font='bold 30px Arial';ctx.fillText(x.estimate?'Ориентировъчна цена':'Оферта № '+x.id.slice(0,8).toUpperCase(),755,118);
  ctx.fillRect(86,176,1068,3);y=250;
 }
 function finish(){
  ctx.font='23px Arial';ctx.fillStyle='#445958';ctx.fillText('SiteLab   /   '+issued,86,1688);
  ctx.fillText(String(pages.length+1),1100,1688);
  pages.push(atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]));
 }
 function block(text,size=30,bold=false){
  if(!text)return;
  const font=(bold?'bold ':'')+size+'px Arial';
  function line(s){
   if(y>1590){finish();begin()}
   ctx.font=font;ctx.fillStyle=bold?'#15554f':'#213634';ctx.fillText(s,86,y);y+=size*1.45;
  }
  ctx.font=font;
  for(const p of text.split('\n')){
   let s='';
   for(const word of p.split(/\s+/)){
    if(s&&ctx.measureText(s+' '+word).width>1050){line(s);s=''}
    if(s)s+=' ';
    for(const c of word){if(ctx.measureText(s+c).width>1050){line(s);s=''}s+=c}
   }
   line(s);
  }y+=24;
 }
 begin();block(issued+(valid?'    Валидна до '+valid:''),26);block(client,32,true);
 block(x.title,42,true);block(x.body);block(x.meta.items);block((x.estimate?'Изработка   ':'Общо   ')+total,38,true);finish();
 let raw='%PDF-1.4\n';const offsets=[0];
 function obj(body){offsets.push(raw.length);raw+=(offsets.length-1)+' 0 obj\n'+body+'\nendobj\n'}
 obj('<< /Type /Catalog /Pages 2 0 R >>');
 obj('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 for(const jpeg of pages){
  const n=offsets.length,draw='q 595 0 0 842 0 0 cm /A Do Q';
  obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /A '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>');
  obj('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'+jpeg+'\nendstream');
  obj('<< /Length '+draw.length+' >>\nstream\n'+draw+'\nendstream');
 }
 const start=raw.length;
 raw+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'application/pdf'}));
 a.download='SiteLab-'+x.id.slice(0,8)+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
