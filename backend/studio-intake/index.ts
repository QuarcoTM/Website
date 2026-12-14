// Deploy only after setting CAPTCHA secret and allowed origin.
const origin=Deno.env.get("STUDIO_ORIGIN")||"";
const respond=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"apikey, authorization, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"}});
Deno.serve(async(req)=>{
 if(!origin||req.headers.get("origin")!==origin)return respond({error:"origin"},403);
 if(req.method==="OPTIONS")return respond({});
 if(req.method!=="POST")return respond({error:"method"},405);
 try{
 const raw=await req.text();if(raw.length>15000)return respond({error:"size"},413);
 const p=JSON.parse(raw);const str=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n+1):"";
 const row={kind:str(p.kind,10),name:str(p.name,120),email:str(p.email,150),phone:str(p.phone,40),package:str(p.package,20),support:str(p.support,5),message:str(p.message,4000)};
 if(!["site","demo","audit"].includes(row.kind)||!row.name||row.name.length>120||!/^\S+@\S+\.\S+$/.test(row.email)||row.email.length>150||row.phone.length>40||!["start","business","catalog","support","other"].includes(row.package)||!["0","9.9","19.9"].includes(row.support)||!row.message||row.message.length>4000)return respond({error:"validation"},400);
 const secret=Deno.env.get("TURNSTILE_SECRET_KEY");const token=str(p.captcha,2048);if(!secret||!token||token.length>2048)return respond({error:"captcha"},400);
 const verification=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret,response:token})});const result=await verification.json();
 if(!verification.ok||!result.success||result.hostname!==new URL(origin).hostname||result.action!=="studio_inquiry")return respond({error:"captcha"},403);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return respond({error:"configuration"},503);
 const saved=await fetch(url+"/rest/v1/studio_inquiries",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(row)});if(!saved.ok)return respond({error:"storage"},503);
 return respond({ok:true});
 }catch{return respond({error:"request"},400)}
});