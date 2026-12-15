const origin='https://quarcotm.github.io'
const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'}
const reply=(status:number)=>new Response(JSON.stringify({ok:status===200}),{status,headers})
const valid=(s:unknown,n:number)=>typeof s==='string' && s.trim().length>0 && s.length<=n
Deno.serve(async(req)=>{
 if(req.headers.get('origin')!==origin)return reply(403)
 if(req.method==='OPTIONS')return reply(200)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(405)
 if(Number(req.headers.get('content-length'))>24000)return reply(413)
 try{
  const reader=req.body?.getReader()
  if(!reader)return reply(400)
  const decoder=new TextDecoder()
  let raw='',bytes=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   bytes+=value.length
   if(bytes>24000){await reader.cancel();return reply(413)}
   raw+=decoder.decode(value,{stream:true})
  }
  const p=JSON.parse(raw+decoder.decode())
  const {event,page,source,variant}=p
  if(!['view','start','main','recommend','change','form','error','draft','example','config_options','config_continue','form_submit'].includes(event))return reply(400)
  if(!['home','services','prices','cases','guide','config','contact','demo','article','sector','other'].includes(page))return reply(400)
  if(!['A','B','none'].includes(variant)||!['direct','facebook','instagram','google','other'].includes(source))return reply(400)
  const data:Record<string,unknown>={event,page,variant,source}
  const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if(!key)return reply(503)
  const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'unknown'
  const bytesHash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key+'|sitelab|'+Math.floor(Date.now()/600000)+'|'+ip))
  const fingerprint=Array.from(new Uint8Array(bytesHash),v=>v.toString(16).padStart(2,'0')).join('')
  const auth:Record<string,string>={apikey:key,'Content-Type':'application/json'}
  if(!key.startsWith('sb_secret_'))auth.Authorization='Bearer '+key
  const res=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/sitelab_receive',{method:'POST',headers:auth,body:JSON.stringify({payload:data,fingerprint})})
  if(!res.ok)return reply(503)
  const result=await res.json()
  return reply(result==='ok'?200:result==='limit'?429:400)
 }catch{return reply(400)}
})
