// Scheduled SiteLab monthly report job. Disabled until all server secrets are configured.
const key=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const jobsKey=Deno.env.get('SITELAB_JOBS_KEY')||''
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const secret:Record<string,string>={apikey:key,'Content-Type':'application/json'}
if(key&&!key.startsWith('sb_secret_'))secret.Authorization='Bearer '+key
const same=(a:string,b:string)=>{if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
const date=(d:Date)=>d.toISOString().slice(0,10)
const monthStart=(d:Date,offset:number)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,1))
const monthEnd=(d:Date,offset:number)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset+1,0))
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const enc=new TextEncoder()
async function db(path:string,body?:unknown){
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/'+path,{method:body===undefined?'GET':'POST',headers:secret,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error('database');return r.json()
}
async function googleToken(config:{client_email:string,private_key:string}){
 const now=Math.floor(Date.now()/1000),aud='https://oauth2.googleapis.com/token'
 const header=b64(enc.encode(JSON.stringify({alg:'RS256',typ:'JWT'}))),payload=b64(enc.encode(JSON.stringify({iss:config.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',aud,iat:now,exp:now+3600})))
 const pem=config.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'')
 const signer=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign'])
 const raw=header+'.'+payload,signature=b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',signer,enc.encode(raw))))
 const r=await fetch(aud,{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:raw+'.'+signature}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('google credentials')
 const d=await r.json();if(typeof d.access_token!=='string')throw Error('google token');return d.access_token
}
const metrics=['activeUsers','sessions','screenPageViews','keyEvents']
async function ga(property:string,token:string,start:string,end:string){
 const r=await fetch('https://analyticsdata.googleapis.com/v1beta/properties/'+property+':runReport',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({dateRanges:[{startDate:start,endDate:end}],metrics:metrics.map(name=>({name}))}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('analytics')
 const d=await r.json()
 if(!d.rows?.length){if(Number(d.rowCount||0)!==0)throw Error('missing values');return {values:[0,0,0,0],empty:true}}
 const values=d.rows[0].metricValues?.map((v:{value:string})=>Number(v.value))
 if(values?.length!==4||values.some((x:number)=>!Number.isFinite(x)||x<0))throw Error('bad analytics values')
 return {values,empty:false}
}
function report(now:Date,current:{values:number[],empty:boolean},previous:{values:number[],empty:boolean}){
 const labels=['Активни потребители','Сесии','Прегледи','Ключови събития']
 const fmt=(n:number)=>n.toLocaleString('bg-BG',{maximumFractionDigits:2})
 const period=(offset:number)=>date(monthStart(now,offset))+' – '+date(monthEnd(now,offset))
 return ['Google Analytics 4','Период: '+period(-1),'Сравнение: '+period(-2),'',...labels.map((name,i)=>{
  const c=current.values[i],p=previous.values[i],delta=p?((c-p)/p*100).toFixed(1)+'%':c?'няма сравнима база':'без промяна'
  return name+': '+fmt(c)+' (предходен месец: '+fmt(p)+'; '+delta+')'
 }),...(current.empty?['','За текущия период няма върнати редове с данни.']:[]),'','Показателите са според наличните данни в GA4 и настройките на собствеността; не включват непременно всички посетители. Ключовите събития не са автоматично равни на продажби.'].join('\n')
}
Deno.serve(async req=>{
 if(req.method!=='POST')return response({error:'method'},405)
 if(jobsKey.length<32)return response({error:'unconfigured'},503)
 if(!same(req.headers.get('authorization')||'','Bearer '+jobsKey))return response({error:'denied'},403)
 const rawDay=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Sofia'}),now=new Date(rawDay+'T00:00:00Z')
 if(now.getUTCDate()!==7)return response({ok:true,skipped:'not report day'})
 const gaConfig=Deno.env.get('SITELAB_GA_SERVICE_ACCOUNT'),mailKey=Deno.env.get('SITELAB_RESEND_API_KEY'),mailFrom=Deno.env.get('SITELAB_MAIL_FROM')
 if(!gaConfig||!mailKey||!mailFrom)return response({error:'unconfigured'},503)
 try{
  const subscriptions=await db('sitelab_items?kind=eq.subscription&state=eq.active&visible=eq.true&archived=eq.false&select=id,owner,meta')
  const candidates=subscriptions.filter((s:any)=>s.owner&&s.meta?.category==='extended'&&s.meta?.report_enabled==='yes'&&/^\d{4}-\d{2}-\d{2}$/.test(s.meta?.expires||'')&&s.meta.expires>=rawDay&&/^\d{6,20}$/.test(s.meta.ga_property||'')&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s.meta.report_email||''))
  if(!candidates.length)return response({ok:true,reports:0,sent:0})
  const access=await googleToken(JSON.parse(gaConfig)),period=date(monthStart(now,-1))
  let reports=0,sent=0,failed=0
  for(const s of candidates){
   try{
    const existing=await db('sitelab_items?kind=eq.stats&meta->>category=eq.monthly-auto&meta->>ref=eq.'+s.id+'&meta->>period=eq.'+period+'&select=id&limit=1')
    if(existing.length)continue
    const [current,previous]=await Promise.all([ga(s.meta.ga_property,access,period,date(monthEnd(now,-1))),ga(s.meta.ga_property,access,date(monthStart(now,-2)),date(monthEnd(now,-2)))])
    const body=report(now,current,previous)
    const id=await db('rpc/sitelab_report_claim',{subscription_id:s.id,report_period:period,expected_property:s.meta.ga_property,expected_email:s.meta.report_email,report_body:body})
    if(!id)continue
    reports++
    let state='unknown'
    try{
     const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+mailKey,'Content-Type':'application/json','Idempotency-Key':'sitelab-monthly-'+id},body:JSON.stringify({from:mailFrom,to:[s.meta.report_email],subject:'SiteLab · Месечен отчет '+period.slice(0,7),text:body+'\n\nКлиентски панел: https://quarcotm.github.io/Website/profil/'}),signal:AbortSignal.timeout(10000),redirect:'error'})
     state=r.ok&&(await r.json()).id?'sent':'failed'
    }catch{}
    await db('rpc/sitelab_report_finish',{report_id:id,result:state});if(state==='sent')sent++;else failed++
   }catch{failed++}
  }
  return response({ok:failed===0,reports,sent,failed},failed?502:200)
 }catch{return response({error:'job failed'},500)}
});
