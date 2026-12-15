// Isolated SiteLab messaging endpoint. No Nesti data or auth changes.
const origin='https://quarcotm.github.io'
const cors={'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'}
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors})
const deny=()=>reply({error:'denied'},403),bad=()=>reply({error:'invalid'},400)
const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const secret:Record<string,string>={apikey:key,'Content-Type':'application/json',Prefer:'return=representation'}
if(key&&!key.startsWith('sb_secret_'))secret.Authorization='Bearer '+key
const uuid=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x)
const code=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const hash=async (x:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),n=>n.toString(16).padStart(2,'0')).join('')
const validFile=(v:unknown)=>typeof v==='string'&&v.length<=4200000&&/^data:(image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)|application\/pdf;base64,JVBERi)/.test(v)&&/^[A-Za-z0-9+/]+=*$/.test(v.split(',')[1]||'')
const fields='id,owner,author,created_at,updated_at,title,body,meta'
const scope=(owner:string)=>'sitelab_items?owner=eq.'+owner+'&kind=eq.message&visible=eq.true&archived=eq.false'
async function db(path:string,body?:unknown,prefer='return=representation'){
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/'+path,{method:body===undefined?'GET':'POST',headers:{...secret,Prefer:prefer},body:body===undefined?undefined:JSON.stringify(body)})
 if(!r.ok)throw Error('db')
 return await r.json()
}
async function wake(owner:string){
 try{
  const topics=await db('rpc/sitelab_chat_recipients',{client:owner})
  if(!topics.length)return
  const broadcastKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||key
  const headers:Record<string,string>={apikey:broadcastKey,'Content-Type':'application/json'}
  if(broadcastKey&&!broadcastKey.startsWith('sb_secret_'))headers.Authorization='Bearer '+broadcastKey
  const response=await fetch(Deno.env.get('SUPABASE_URL')+'/realtime/v1/api/broadcast',{
   method:'POST',headers,signal:AbortSignal.timeout(2500),
   body:JSON.stringify({messages:topics.map((x:{topic:string})=>({topic:x.topic,event:'changed',payload:{},private:true}))})
  })
  if(!response.ok)console.warn('SiteLab realtime wake status',response.status)
 }catch{console.warn('SiteLab realtime wake unavailable')}
}
async function sent(row:unknown,owner:string){
 const work=wake(owner)
 const runtime=(globalThis as any).EdgeRuntime
 if(runtime?.waitUntil)runtime.waitUntil(work);else await work
 return reply({row})
}
async function guard(req:Request,scope:string,actor?:string){
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown'
 const fingerprint=await hash(key+'|sitelab-guard|'+scope+'|'+Math.floor(Date.now()/600000)+'|'+(actor||ip))
 return await db('rpc/sitelab_request_gate',{scope,fingerprint})===true
}
Deno.serve(async req=>{
 if(req.headers.get('origin')!==origin)return deny()
 if(req.method==='OPTIONS')return reply({ok:true})
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return bad()
 if(Number(req.headers.get('content-length'))>4400000)return reply({},413)
 try{
  const reader=req.body?.getReader()
  if(!reader)return bad()
  let raw='',n=0;const decoder=new TextDecoder()
  while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>4400000){await reader.cancel();return reply({},413)}raw+=decoder.decode(value,{stream:true})}
  const p=JSON.parse(raw+decoder.decode())
  if(!await guard(req,'chat'))return reply({error:'rate_limit'},429)
  if(typeof p.token!=='string')return deny()
  const t=p.token.trim()
  const cond=code(t)?'token_hash=eq.'+await hash('portal:'+t):/^[0-9a-f-]{72}$/.test(t)?'activation_code=eq.'+t:null
  if(!cond)return deny()
  const [actor]=await db('sitelab_accounts?active=eq.true&select=id,role&'+cond)
  if(!actor)return deny()
  if(p.action==='signal'){
   const [channel]=await db('sitelab_chat_channels?account=eq.'+actor.id+'&select=topic')
   const publicKey=Deno.env.get('SUPABASE_ANON_KEY')||JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default
   // Only the public API key and this account's private capability are returned.
   if(!channel?.topic||typeof publicKey!=='string'||publicKey===key)return reply({available:false})
   if(!publicKey.startsWith('sb_publishable_')){
    try{const role=JSON.parse(atob(publicKey.split('.')[1].replaceAll('-','+').replaceAll('_','/'))).role;if(role!=='anon')return reply({available:false})}catch{return reply({available:false})}
   }
   return reply({available:true,topic:channel.topic,publicKey})
  }
  if(p.action==='overview')return reply({threads:await db('rpc/sitelab_chat_overview',{actor:actor.id})})
  const owner=actor.role==='admin'?p.owner:actor.id
  if(!uuid(owner)||(actor.role!=='admin'&&p.owner&&p.owner!==actor.id))return deny()
  const [client]=await db('sitelab_accounts?role=eq.client&id=eq.'+owner+'&select=id,active')
  if(!client)return deny()
  if(p.action==='thread'){
   let filter=''
   if(p.before){
    if(!uuid(p.before))return bad()
    const [cursor]=await db(scope(owner)+'&id=eq.'+p.before+'&select=id,created_at')
    if(!cursor)return reply({error:'cursor'},409)
    const ts=encodeURIComponent(cursor.created_at)
    filter='&or=(created_at.lt.'+ts+',and(created_at.eq.'+ts+',id.lt.'+cursor.id+'))'
   }
   const rows=await db(scope(owner)+filter+'&select='+fields+'&order=created_at.desc,id.desc&limit=61')
   return reply({rows:rows.slice(0,60).reverse(),more:rows.length>60,active:client.active})
  }
  if(p.action==='read'&&uuid(p.id)){
   const ok=await db('rpc/sitelab_chat_mark',{actor:actor.id,client:owner,message_id:p.id})
   return ok?reply({ok:true}):deny()
  }
  if(p.action==='send'){
   if(!await guard(req,'chat_send',actor.id))return reply({error:'rate_limit'},429)
   if(!client.active||!uuid(p.id)||typeof p.body!=='string'||p.body.length>10000)return bad()
   const body=p.body.trim(),file=p.file
   if(!body&&!file)return bad()
   if(file&&(!validFile(file.content)||typeof file.name!=='string'||!file.name.trim()||file.name.length>180))return bad()
   const item={id:p.id,owner,author:actor.id,kind:'message',title:'Съобщение',body,state:'new',visible:true,published:false,meta:file?{file:file.name.trim()}: {},...(file?{attachment:file.content}:{})}
   const [existing]=await db(scope(owner)+'&id=eq.'+p.id+'&author=eq.'+actor.id+'&select='+fields)
   if(existing)return existing.body===body&&(existing.meta.file||'')===(item.meta.file||'')?await sent(existing,owner):reply({},409)
   const rows=await db('sitelab_items?on_conflict=id&select='+fields,item,'resolution=ignore-duplicates,return=representation')
   if(rows.length)return await sent(rows[0],owner)
   const [saved]=await db(scope(owner)+'&id=eq.'+p.id+'&author=eq.'+actor.id+'&select='+fields)
   return saved&&saved.body===body&&(saved.meta.file||'')===(item.meta.file||'')?await sent(saved,owner):reply({},409)
  }
  return bad()
 }catch{return reply({error:'request'},500)}
})
