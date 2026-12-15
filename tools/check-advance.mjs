import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const sql=new PGlite()
const read=n=>fs.readFileSync('backend/'+n,'utf8')
await sql.exec('create role anon;create role authenticated;create role service_role;'+read('sitelab.sql')+read('portal-v2.sql').split('create function public.sitelab_submit')[0]+read('advance.sql')+read('security-hardening.sql')+read('client-decisions.sql'))
const q=async(s,v=[])=>(await sql.query(s,v)).rows
const id=crypto.randomUUID(), admin=(await q("select id from sitelab_accounts where role='admin'"))[0].id
await q("insert into sitelab_inquiries(id,name,email,phone,kind,package,support,message,extras) values($1,'Тест','test@example.invalid','','site','business','9.9','Тест','[\"admin\"]')",[id])
assert.equal((await q("select has_function_privilege('anon','public.sitelab_advance(uuid,uuid,numeric,numeric,text,text,text)','execute') as allowed"))[0].allowed,false)
let handler,config={},mails=[],ok=false
globalThis.Deno={serve:f=>handler=f,env:{get:k=>k==='SUPABASE_SERVICE_ROLE_KEY'?'test':config[k]}}
await import(process.cwd()+'/backend/sitelab-portal/index.ts')
globalThis.fetch=async (url,opt)=>{
 const body=opt.body&&JSON.parse(opt.body)
 if(url.startsWith('https://api.resend.com/')){mails.push(body);assert(opt.headers['Idempotency-Key']);return Response.json(ok?{id:'m'}:{},{status:ok?200:500})}
 if(url.includes('rpc/sitelab_request_gate'))return Response.json(true)
 if(url.includes('sitelab_accounts?'))return Response.json([{id:admin,role:'admin'}])
 if(url.includes('rpc/sitelab_advance')){
  const data=await q("select public.sitelab_advance($1,$2,$3,$4,$5,$6,$7) as res",Object.values(body));return Response.json(data[0].res)
 }
 if(opt.method==='PATCH')return Response.json(await q("update sitelab_inquiries set welcome_state=$1 where id=$2 and welcome_state<>'sent' returning id",[body.welcome_state,id]))
 return Response.json(await q('select * from sitelab_inquiries where id=$1',[id]))
}
async function call(action,paid,total,status=200){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{origin:'https://quarcotm.github.io','content-type':'application/json'},body:JSON.stringify({action,id,paid,total,token:'a'.repeat(64)})}))
 assert.equal(r.status,status);return r.json()
}
await call('advance',0,200,400)
const a=await call('advance',99.5,199)
assert.equal(a.number,'SL-101000711');assert.equal(a.state,'unconfigured');assert.equal(mails.length,0)
assert.deepEqual(a,await call('advance',99.5,199))
await call('advance',80,199,409)
config={SITELAB_RESEND_API_KEY:'fake',SITELAB_MAIL_FROM:'demo@example.invalid'}
assert.equal((await call('resend')).state,'failed')
ok=true;assert.equal((await call('resend')).state,'sent')
assert.equal((await call('resend')).state,'sent');assert.equal(mails.length,2)
assert.equal(mails[0].text,a.message);assert.match(a.message,/#access=[0-9a-f]{64}/)
assert.equal((await q('select * from sitelab_items')).length,7)
assert.equal((await q("select count(*) as n from sitelab_items where kind='task' and meta->>'category'='materials'"))[0].n,4)
assert.equal((await q("select count(*) as n from sitelab_accounts where role='client'"))[0].n,1)
await q("update sitelab_accounts set active=false where role='client'")
await call('welcome',null,null,409)
console.log('Local PostgreSQL + mocked mail checks passed')
await sql.close()
