// Server-only REST access, always scoped to sitelab_* objects. Access codes are random 256-bit bearer credentials.
const origin='https://quarcotm.github.io'
const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'}
const reply=(obj:unknown,status=200)=>new Response(JSON.stringify(obj),{status,headers})
const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const secret:Record<string,string>={apikey:key,'Content-Type':'application/json',Prefer:'return=representation'}
if(key&&!key.startsWith('sb_secret_'))secret.Authorization='Bearer '+key
const fields='id,owner,author,created_at,updated_at,kind,title,body,state,due,amount,minutes,meta,visible,published,archived'
const cms=['article','work','service','review','prices']
const kinds=[...cms,'project','task','ticket','note','approval','message','offer','contract','invoice','payment','expense','time','subscription','domain','hosting','stats','document','change','order','preview']
const allowed=['message','ticket','document','approval','order','note']
const privateKinds=['expense','time','prices',...cms]
const uuid=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x)
const code=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const hash=async (x:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),n=>n.toString(16).padStart(2,'0')).join('')
const txt=(x:unknown,n=180)=>typeof x==='string'?x.trim().slice(0,n):''
const random=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
async function db(path:string,body?:unknown,method='POST'){
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/'+path,{method:body===undefined?'GET':method,headers:secret,body:body===undefined?undefined:JSON.stringify(body)})
 if(!r.ok)throw Error('db')
 return await r.json()
}
const bad=()=>reply({error:'invalid'},400)
const deny=()=>reply({error:'denied'},403)
const validFile=(v:unknown)=>typeof v==='string'&&v.length<=4200000&&/^data:(image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)|application\/pdf;base64,JVBERi)/.test(v)&&/^[A-Za-z0-9+/]+=*$/.test(v.split(',')[1]||'')
async function settings(){
 const rows=await db('sitelab_options?select=key,value')
 return Object.fromEntries(rows.map((r:{key:string,value:string})=>[r.key,r.value]))
}
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return deny()
 if(req.method==='OPTIONS')return reply({ok:true})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return bad()
 if(Number(req.headers.get('content-length'))>4500000)return reply({},413)
 try{
  const reader=req.body?.getReader()
  if(!reader)return bad()
  let raw='',n=0;const decoder=new TextDecoder()
  while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>4500000){await reader.cancel();return reply({},413)}raw+=decoder.decode(value,{stream:true})}
  const p=JSON.parse(raw+decoder.decode()),act=p.action
  if(act==='content'){
   const [rows,opt]=await Promise.all([db('sitelab_items?published=eq.true&archived=eq.false&kind=in.('+cms.join(',')+')&select=id,kind,title,body,meta,updated_at&order=updated_at.desc&limit=200'),settings()])
   return reply({rows,siteKey:opt.turnstile_private&&opt.turnstile_public||''})
  }
  if(act==='status'){
   if(!code(p.token))return bad()
   const [s]=await db('sitelab_inquiries?tracking=eq.'+await hash('tracking:'+p.token)+'&select=id,status,created_at')
   return s?reply({status:s.status,reference:s.id.slice(0,12).toUpperCase(),date:s.created_at}):deny()
  }
  if(act==='submit'){
   const {id,kind,name,email,phone,package:pack,support,message,page,source,variant,service,files,extras}=p
   if(!uuid(id)||!code(p.token)||!['demo','site'].includes(kind)||p.confirm!==true||p.website!==''||!txt(name)||name.length>120||!txt(email)||email.length>150||!/^\S+@\S+\.\S+$/.test(email)||typeof phone!=='string'||phone.length>40||!['start','business','catalog','support','other'].includes(pack)||!['0','9.9','19.9'].includes(support)||!txt(message)||message.length>4500||page!=='contact')return bad()
   if(variant===null?source!==null:(!['A','B','none'].includes(variant)||!['direct','facebook','instagram','google','other'].includes(source)))return bad()
   if(!Array.isArray(extras)||extras.length>12||!extras.every((x:unknown)=>typeof x==='string'&&/^[a-z]{2,20}$/.test(x)))return bad()
   if(!Array.isArray(files)||files.length>3)return bad()
   const attachments=[]
   for(const f of files){if(!validFile(f.content)||!txt(f.name))return bad();attachments.push({content:f.content,name:(attachments.length+1)+'-'+txt(f.name,95)})}
   const opt=await settings()
   if(opt.turnstile_private&&opt.turnstile_public){
    if(!txt(p.captcha,2048))return deny()
    const result=await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:opt.turnstile_private,response:txt(p.captcha,2048)})})).json()
    if(!result.success||result.hostname!==new URL(origin).hostname||result.action!=='studio_inquiry')return deny()
   }
   const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown'
   const fingerprint=await hash(key+'|sitelab|'+Math.floor(Date.now()/600000)+'|'+ip)
   const payload={id,kind,name,email,phone,package:pack,support,message,page,source,variant,event:'send',service:txt(service,30),extras,tracking:await hash('tracking:'+p.token)}
   const outcome=await db('rpc/sitelab_submit',{payload,fingerprint,attachments})
   return outcome==='ok'?reply({ok:true,reference:id.slice(0,12).toUpperCase()}):reply({},outcome==='limit'?429:400)
  }
  if(typeof p.token!=='string')return deny()
  const token=p.token.trim()
  const cond=code(token)?'token_hash=eq.'+await hash('portal:'+token):/^[0-9a-f-]{72}$/.test(token)?'activation_code=eq.'+token:null
  if(!cond)return deny()
  const [user]=await db('sitelab_accounts?active=eq.true&select=id,label,role&'+cond)
  if(!user)return deny()
  const admin=user.role==='admin',uid=user.id
  if(act==='rotate'){
   if(!code(p.next))return bad()
   const rows=await db('sitelab_accounts?id=eq.'+uid+'&'+cond+'&select=id',{token_hash:await hash('portal:'+p.next),activation_code:null},'PATCH')
   return rows.length?reply({ok:true}):deny()
  }
  if(act==='list'){
   if(!admin){
    const rows=await db('sitelab_items?owner=eq.'+uid+'&visible=eq.true&archived=eq.false&select='+fields+'&order=updated_at.desc')
    return reply({user,rows:rows.filter((x:{kind:string})=>!privateKinds.includes(x.kind))})
   }
   const [clients,rows,inbox,files,history,daily]=await Promise.all([
    db('sitelab_accounts?role=eq.client&select=id,label,active&order=created_at.desc'),
    db('sitelab_items?select='+fields+'&order=updated_at.desc'),
    db('sitelab_inquiries?select=id,created_at,kind,service,name,email,phone,package,support,message,status,source,reason,extras,account,revenue_eur&order=created_at.desc'),
    db('sitelab_attachments?select=id,label,inquiry'),
    db('sitelab_history?select=seq,stamp,entity,action,summary,record_id&order=seq.desc&limit=200'),
    db('sitelab_daily?select=*&order=day.desc&limit=1000')])
   return reply({user,clients,rows,inbox,files,history,daily})
  }
  if(act==='file'&&uuid(p.id)){
   if(p.inbox&&admin){
    const [file]=await db('sitelab_attachments?id=eq.'+p.id+'&select=label,content')
    return file?reply(file):deny()
   }
   const [file]=await db('sitelab_items?id=eq.'+p.id+'&select=attachment,title,meta'+(admin?'':'&archived=eq.false&owner=eq.'+uid+'&visible=eq.true&kind=not.in.('+privateKinds.join(',')+')'))
   return file?.attachment?reply({content:file.attachment,label:file.meta.file||file.title}):deny()
  }
  if(act==='save'){
   const t=p.item,k=t.kind
   if(!kinds.includes(k)||!txt(t.title)||(!admin&&(!allowed.includes(k)||t.id)))return deny()
   const owner=admin?(uuid(t.owner)?t.owner:null):uid
   if(!owner&&!cms.includes(k)&&!admin)return bad()
   const meta:Record<string,unknown>={}
   for(const prop of ['link','email','file','rate','period','section','price','items','target','ref','x','y','page','device','note','category','image','base','verified','phone','client','project','currency','interval','expires']){
    const value=txt(t.meta?.[prop],prop==='items'?4000:600)
    if(value)meta[prop]=value
   }
   if(!admin){
    for(const name of Object.keys(meta))if(!['ref','project','category','x','y','file'].includes(name))delete meta[name]
    if(!t.attachment)delete meta.file
    if(k!=='approval'||!['revision','approved'].includes(t.state))t.state='new'
   }
   if(k==='prices'){
    const rates=t.meta?.rates
    if(!rates||!Object.entries(rates).every(([key,v])=>/^[a-z]{2,16}$/.test(key)&&typeof v==='number'&&Number.isFinite(v)&&v>=0.01&&v<100000))return bad()
    meta.rates=rates
   }
   if(k==='review'&&t.published&&(!meta.verified||!meta.link||!meta.project))return bad()
   const data:Record<string,unknown>={owner,author:uid,kind:k,title:txt(t.title),body:txt(t.body,10000),state:txt(t.state,50)||'new',
    due:admin&&/^\d{4}-\d\d-\d\d$/.test(t.due)?t.due:null,amount:admin&&Number.isFinite(t.amount)?t.amount:null,minutes:admin&&Number.isInteger(t.minutes)?t.minutes:null,meta,
    visible:!privateKinds.includes(k)&&(!admin||!!t.visible),published:admin&&cms.includes(k)&&!!t.published}
   if(t.attachment){if(!validFile(t.attachment))return bad();data.attachment=t.attachment}
   if(t.id&&!uuid(t.id))return bad()
   const rows=await db('sitelab_items?select=id'+(t.id?'&id=eq.'+t.id+'&kind=eq.'+k:''),data,t.id?'PATCH':'POST')
   return rows.length?reply({ok:true,id:rows[0].id}):bad()
  }
  if(!admin)return deny()
  if(act==='client'&&txt(p.label)){
   const t=random(),data={label:txt(p.label),role:'client',active:true,token_hash:await hash('portal:'+t)}
   const [client]=await db('sitelab_accounts?select=id'+(uuid(p.id)?'&role=eq.client&id=eq.'+p.id:''),data,uuid(p.id)?'PATCH':'POST')
   return client?reply({id:client.id,token:t}):bad()
  }
  if(act==='disable'&&uuid(p.id)){
   await db('sitelab_accounts?role=eq.client&id=eq.'+p.id,{active:false,token_hash:null},'PATCH');return reply({ok:true})
  }
  if(act==='lead'&&uuid(p.id)&&['new','qualified','offer','won','lost'].includes(p.status)){
   await db('sitelab_inquiries?id=eq.'+p.id+'&select=id',{status:p.status,reason:txt(p.reason,500),revenue_eur:Number.isFinite(p.amount)?p.amount:null,account:uuid(p.owner)?p.owner:null},'PATCH');return reply({ok:true})
  }
  if(act==='archive'&&uuid(p.id)){
   await db('sitelab_items?id=eq.'+p.id+'&select=id',{archived:!!p.archive},'PATCH');return reply({ok:true})
  }
  if(act==='restore'&&Number.isSafeInteger(p.seq)){
   const [log]=await db('sitelab_history?entity=eq.sitelab_items&seq=eq.'+p.seq+'&select=previous,record_id')
   if(!log?.previous)return bad()
   const {id,created_at,updated_at,...version}=log.previous
   const [file]=await db('rpc/sitelab_previous_file',{version_no:p.seq})
   if(file)version.attachment=file.content
   await db('sitelab_items?id=eq.'+log.record_id+'&select=id',version,'PATCH');return reply({ok:true})
  }
  return bad()
 }catch{return reply({error:'request'},500)}
})
